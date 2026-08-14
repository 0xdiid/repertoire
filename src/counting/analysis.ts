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
}

export interface CountingAnalysis {
  /** One entry per occupied square. */
  counts: Map<Square, SquareCount>;
  /** Occupied squares (either color, kings excluded) with zero defenders. */
  weak: Square[];
  /** strong.w = black-held squares where White out-counts the defense; strong.b mirrors. */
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
    counts.set(o.sq, {
      square: o.sq,
      piece: o.type,
      color: o.color,
      attackers: chess
        .attackers(o.sq, o.color === "w" ? "b" : "w")
        .filter(counted),
      defenders: chess.attackers(o.sq, o.color).filter(counted),
      pin: pins.get(o.sq) ?? null,
    });
  }

  const weak: Square[] = [];
  const strong = { w: [] as Square[], b: [] as Square[] };
  for (const c of counts.values()) {
    if (c.piece === "k") continue;
    if (c.defenders.length === 0) weak.push(c.square);
    if (c.attackers.length > c.defenders.length)
      strong[c.color === "b" ? "w" : "b"].push(c.square);
  }
  return { counts, weak, strong };
}
