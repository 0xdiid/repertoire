import type { Chess, Color, PieceSymbol, Square } from "chess.js";

export const PIECE_VALUE: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: Infinity,
};

const FILES = "abcdefgh";

function coord(sq: Square): [number, number] {
  return [FILES.indexOf(sq[0]), Number(sq[1]) - 1];
}

function square(f: number, r: number): Square {
  return (FILES[f] + (r + 1)) as Square;
}

export interface Pin {
  /** The enemy slider creating the pin. */
  by: Square;
  /** The higher-value friendly piece the pin shields. */
  shields: Square;
  /** Axis of the pin line (either orientation). */
  dir: [number, number];
}

export interface SquareCount {
  square: Square;
  piece: PieceSymbol;
  color: Color;
  /** Enemy pieces attacking this square, pin-discounted. */
  attackers: Square[];
  /** Friendly pieces defending this square, pin-discounted. */
  defenders: Square[];
  pin: Pin | null;
  /**
   * Static exchange evaluation: net material (pawn units) for the enemy if
   * it starts capturing here and both sides trade optimally. Negative means
   * the capture loses material; undefined when nothing attacks the piece.
   */
  see?: number;
}

export interface CountingAnalysis {
  /** One entry per occupied square. */
  counts: Map<Square, SquareCount>;
  /** Occupied squares (either color, kings excluded) with zero defenders. */
  weak: Square[];
  /** strong.w = black-held squares where White wins material by capturing (SEE > 0); strong.b mirrors. */
  strong: { w: Square[]; b: Square[] };
}

interface Found {
  sq: Square;
  type: PieceSymbol;
  color: Color;
}

/** First piece scanning from (f, r) in direction d, or null at the board edge. */
function scan(
  chess: Chess,
  f: number,
  r: number,
  d: [number, number],
): Found | null {
  for (
    let i = f + d[0], j = r + d[1];
    i >= 0 && i < 8 && j >= 0 && j < 8;
    i += d[0], j += d[1]
  ) {
    const p = chess.get(square(i, j));
    if (p) return { sq: square(i, j), type: p.type, color: p.color };
  }
  return null;
}

const AXES: { d: [number, number]; sliders: PieceSymbol[] }[] = [
  { d: [1, 0], sliders: ["r", "q"] },
  { d: [0, 1], sliders: ["r", "q"] },
  { d: [1, 1], sliders: ["b", "q"] },
  { d: [1, -1], sliders: ["b", "q"] },
];

/**
 * A piece is pinned when an enemy slider lines up through it against a
 * friendly piece worth more than the pinned piece itself — the king counts
 * as infinitely valuable, so absolute pins always qualify, but so does a
 * knight shielding a rook or queen.
 */
function findPin(chess: Chess, sq: Square): Pin | null {
  const piece = chess.get(sq)!;
  if (piece.type === "k") return null;
  const [f, r] = coord(sq);
  for (const { d, sliders } of AXES) {
    const fwd = scan(chess, f, r, d);
    const back = scan(chess, f, r, [-d[0], -d[1]]);
    if (!fwd || !back) continue;
    for (const [pinner, shield] of [
      [fwd, back],
      [back, fwd],
    ] as const) {
      if (
        pinner.color !== piece.color &&
        sliders.includes(pinner.type) &&
        shield.color === piece.color &&
        PIECE_VALUE[shield.type] > PIECE_VALUE[piece.type]
      ) {
        return { by: pinner.sq, shields: shield.sq, dir: d };
      }
    }
  }
  return null;
}

/** A pinned piece still attacks/defends along the pin line, nowhere else. */
function alongPin(pin: Pin, from: Square, to: Square): boolean {
  const [ff, fr] = coord(from);
  const [tf, tr] = coord(to);
  return (tf - ff) * pin.dir[1] === (tr - fr) * pin.dir[0];
}

/** Finite king value for exchange arithmetic; the legality rule below keeps it out of any real sum. */
const SEE_KING_VALUE = 200;

function pieceValue(type: PieceSymbol): number {
  return type === "k" ? SEE_KING_VALUE : PIECE_VALUE[type];
}

interface Capturer {
  sq: Square;
  type: PieceSymbol;
}

/**
 * Static exchange evaluation for capturing the piece on `target`.
 * Simulates both sides trading with their least valuable piece first,
 * revealing x-ray attackers (batteries) as front pieces vacate, and never
 * letting a king recapture while the other side still has attackers.
 * Returns net material for the capturing side; negative = losing capture.
 */
function seeCapture(
  chess: Chess,
  pins: Map<Square, Pin>,
  target: Square,
  available: { w: Capturer[]; b: Capturer[] },
): number | undefined {
  const victim = chess.get(target)!;
  const side: Color = victim.color === "w" ? "b" : "w";
  if (available[side].length === 0) return undefined;

  const lists = { w: [...available.w], b: [...available.b] };
  const removed = new Set<Square>();

  // After the piece on `vacated` leaves the line to `target`, the first
  // piece now seeing the target along that ray may join the exchange.
  const reveal = (vacated: Square) => {
    const [tf, tr] = coord(target);
    const [vf, vr] = coord(vacated);
    const df = Math.sign(vf - tf);
    const dr = Math.sign(vr - tr);
    const straight = tf === vf || tr === vr;
    const diagonal = Math.abs(vf - tf) === Math.abs(vr - tr);
    if ((df === 0 && dr === 0) || (!straight && !diagonal)) return;
    for (
      let f = tf + df, r = tr + dr;
      f >= 0 && f < 8 && r >= 0 && r < 8;
      f += df, r += dr
    ) {
      const sq = square(f, r);
      if (removed.has(sq)) continue;
      const p = chess.get(sq);
      if (!p || sq === target) continue;
      const sliders: PieceSymbol[] = straight ? ["r", "q"] : ["b", "q"];
      if (
        sliders.includes(p.type) &&
        !lists[p.color].some((c) => c.sq === sq)
      ) {
        const pin = pins.get(sq);
        if (!pin || alongPin(pin, sq, target))
          lists[p.color].push({ sq, type: p.type });
      }
      return; // first piece on the ray blocks anything behind it
    }
  };

  // gains[i] = value standing on the target when capture i lands.
  const gains: number[] = [];
  let onSquare = pieceValue(victim.type);
  let turn = side;
  for (;;) {
    const list = lists[turn];
    if (list.length === 0) break;
    list.sort((a, b) => pieceValue(a.type) - pieceValue(b.type));
    const next = list[0];
    const other = turn === "w" ? "b" : "w";
    if (next.type === "k" && lists[other].length > 0) break;
    gains.push(onSquare);
    list.shift();
    removed.add(next.sq);
    reveal(next.sq);
    onSquare = pieceValue(next.type);
    turn = other;
  }

  // Each side may stop recapturing: fold from the back with that option,
  // but the initial capture itself is not clamped — a bad first capture
  // should read as negative, not zero.
  let running = 0;
  for (let i = gains.length - 1; i >= 1; i--)
    running = Math.max(0, gains[i] - running);
  return gains[0] - running;
}

export function analyzeCounting(chess: Chess): CountingAnalysis {
  const occupied: Found[] = [];
  for (let f = 0; f < 8; f++) {
    for (let r = 0; r < 8; r++) {
      const p = chess.get(square(f, r));
      if (p) occupied.push({ sq: square(f, r), type: p.type, color: p.color });
    }
  }

  const pins = new Map<Square, Pin>();
  for (const o of occupied) {
    const pin = findPin(chess, o.sq);
    if (pin) pins.set(o.sq, pin);
  }

  const counts = new Map<Square, SquareCount>();
  for (const o of occupied) {
    const counted = (from: Square) => {
      const pin = pins.get(from);
      return !pin || alongPin(pin, from, o.sq);
    };
    const attackers = chess
      .attackers(o.sq, o.color === "w" ? "b" : "w")
      .filter(counted);
    const defenders = chess.attackers(o.sq, o.color).filter(counted);
    const toCapturers = (squares: Square[]): Capturer[] =>
      squares.map((sq) => ({ sq, type: chess.get(sq)!.type }));
    const see =
      o.type === "k"
        ? undefined
        : seeCapture(chess, pins, o.sq, {
            w: toCapturers(o.color === "w" ? defenders : attackers),
            b: toCapturers(o.color === "b" ? defenders : attackers),
          });
    counts.set(o.sq, {
      square: o.sq,
      piece: o.type,
      color: o.color,
      attackers,
      defenders,
      pin: pins.get(o.sq) ?? null,
      see,
    });
  }

  const weak: Square[] = [];
  const strong = { w: [] as Square[], b: [] as Square[] };
  for (const c of counts.values()) {
    if (c.piece === "k") continue;
    if (c.defenders.length === 0) weak.push(c.square);
    if (c.see !== undefined && c.see > 0)
      strong[c.color === "b" ? "w" : "b"].push(c.square);
  }
  return { counts, weak, strong };
}
