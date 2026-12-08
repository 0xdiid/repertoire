import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import {
  analyzeCounting,
  PIECE_VALUE,
  type CountingAnalysis,
} from "./analysis";

export type TacticKind = "fork" | "discovered" | "skewer" | "pin";

export interface TacticTarget {
  square: Square;
  piece: PieceSymbol;
  /** Material on offer at this square, in pawn units (0 for a pure pin). */
  gain: number;
  /** The attacking piece to draw the threat arrow from. */
  via: Square;
}

export interface Tactic {
  kind: TacticKind;
  /** Side that has this tactic available. */
  color: Color;
  from: Square;
  to: Square;
  san: string;
  targets: TacticTarget[];
  /**
   * Realistic net gain in pawn units: the opponent gets one reply, so a fork
   * yields its second-best prong unless the move also checks. 0 for pins.
   */
  gain: number;
}

const FILES = "abcdefgh";

const ROOK_DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const BISHOP_DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const SLIDER_DIRS: Partial<Record<PieceSymbol, [number, number][]>> = {
  r: ROOK_DIRS,
  b: BISHOP_DIRS,
  q: [...ROOK_DIRS, ...BISHOP_DIRS],
};

/**
 * Skewers the slider on `from` creates: an enemy piece it attacks with a
 * cheaper enemy piece behind it on the same ray. Only counted when the front
 * piece is actually forced to move — it is the king, or capturing it wins
 * material — since otherwise the "skewer" costs nothing to ignore.
 */
function skewerTargets(
  chess: Chess,
  from: Square,
  after: CountingAnalysis,
): TacticTarget[] {
  const piece = chess.get(from)!;
  const dirs = SLIDER_DIRS[piece.type];
  if (!dirs) return [];
  const f0 = FILES.indexOf(from[0]);
  const r0 = Number(from[1]) - 1;
  const out: TacticTarget[] = [];
  for (const [df, dr] of dirs) {
    let front: { sq: Square; type: PieceSymbol } | null = null;
    for (
      let f = f0 + df, r = r0 + dr;
      f >= 0 && f < 8 && r >= 0 && r < 8;
      f += df, r += dr
    ) {
      const sq = (FILES[f] + (r + 1)) as Square;
      const p = chess.get(sq);
      if (!p) continue;
      if (p.color === piece.color) break;
      if (!front) {
        front = { sq, type: p.type };
        continue;
      }
      if (PIECE_VALUE[front.type] > PIECE_VALUE[p.type]) {
        const forced =
          front.type === "k" || (after.counts.get(front.sq)?.see ?? 0) > 0;
        if (forced)
          out.push({
            square: sq,
            piece: p.type,
            gain: PIECE_VALUE[p.type],
            via: from,
          });
      }
      break;
    }
  }
  return out;
}

function otherColor(c: Color): Color {
  return c === "w" ? "b" : "w";
}

/**
 * One-ply threat diff for the side to move: try each legal move, re-run the
 * counting analysis, and keep moves that create a tactical shape — two or
 * more new profitable targets (fork), a threat revealed by moving off a
 * friendly slider's line (discovered), a new skewer, or a new pin. A single
 * direct threat is parryable and stays silent. Moves whose piece can be
 * profitably captured on arrival are discarded; note an *even* trade of the
 * threatening piece still defuses a threat, which this filter accepts as
 * close enough for an at-a-glance overlay.
 */
function sideTactics(chess: Chess, before: CountingAnalysis): Tactic[] {
  const mover = chess.turn();
  const enemy = otherColor(mover);
  const already = new Set(before.strong[mover]);
  const out: Tactic[] = [];

  for (const m of chess.moves({ verbose: true })) {
    // Promotions arrive once per piece; the queen covers the tactical case.
    if (m.promotion && m.promotion !== "q") continue;
    const to = m.to as Square;
    chess.move(m);
    const after = analyzeCounting(chess);
    const checks = chess.isCheck();

    const landing = after.counts.get(to);
    const hangs = landing?.see !== undefined && landing.see > 0;
    if (hangs) {
      chess.undo();
      continue;
    }

    const targets: TacticTarget[] = [];
    for (const sq of after.strong[mover]) {
      if (sq === to || already.has(sq)) continue;
      const c = after.counts.get(sq)!;
      const via = c.attackers.includes(to) ? to : c.attackers[0];
      targets.push({ square: sq, piece: c.piece, gain: c.see!, via });
    }
    const direct = targets.filter((t) => t.via === to);
    const discovered = targets.filter((t) => t.via !== to);
    const skewers = skewerTargets(chess, to, after);
    const pinned: TacticTarget[] = [];
    for (const c of after.counts.values()) {
      if (
        c.color === enemy &&
        c.pin?.by === to &&
        !before.counts.get(c.square)?.pin
      )
        pinned.push({ square: c.square, piece: c.piece, gain: 0, via: to });
    }
    chess.undo();

    // A check is a prong of its own: the reply must answer it, so the best
    // remaining target falls; otherwise the opponent saves the best one.
    const sorted = [...targets].sort((a, b) => b.gain - a.gain);
    const kept = checks || sorted.length === 1 ? sorted[0] : sorted[1];
    let tactic: Pick<Tactic, "kind" | "targets" | "gain"> | null = null;
    if (direct.length + (checks ? 1 : 0) >= 2 && direct.length >= 1) {
      tactic = { kind: "fork", targets: sorted, gain: kept.gain };
    } else if (discovered.length >= 1) {
      tactic = { kind: "discovered", targets: sorted, gain: kept.gain };
    } else if (skewers.length >= 1) {
      tactic = {
        kind: "skewer",
        targets: skewers,
        gain: Math.max(...skewers.map((t) => t.gain)),
      };
    } else if (pinned.length >= 1) {
      tactic = { kind: "pin", targets: pinned, gain: 0 };
    }
    if (tactic)
      out.push({
        ...tactic,
        color: mover,
        from: m.from as Square,
        to,
        san: m.san,
      });
  }
  return out;
}

/**
 * Tactics available to both sides in this position, best gain first. The
 * opponent's are found by flipping the side to move (skipped when the real
 * mover is in check — a null move is then illegal). `analysis` must be the
 * counting analysis of `chess`, which is turn-independent, so one analysis
 * serves both passes.
 */
export function findTactics(
  chess: Chess,
  analysis: CountingAnalysis,
): Tactic[] {
  const out = sideTactics(chess, analysis);
  if (!chess.isCheck()) {
    const parts = chess.fen().split(" ");
    parts[1] = otherColor(chess.turn());
    parts[3] = "-";
    out.push(...sideTactics(new Chess(parts.join(" ")), analysis));
  }
  return out.sort((a, b) => b.gain - a.gain);
}
