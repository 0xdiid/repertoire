import type { Opening } from "./openings";
import { buildBook } from "./trie";

/**
 * Approximate popularity of opponent first choices at club level (rounded
 * lichess rapid stats). Used only for the coverage estimate on the setup
 * screen — not for play.
 */

/** Black's replies to 1.e4, as % of games. */
const REPLIES_TO_E4: { san: string; name: string; pct: number }[] = [
  { san: "e5", name: "Open game (1...e5)", pct: 31 },
  { san: "c5", name: "Sicilian", pct: 22 },
  { san: "e6", name: "French", pct: 10 },
  { san: "c6", name: "Caro-Kann", pct: 8 },
  { san: "d5", name: "Scandinavian", pct: 7 },
  { san: "d6", name: "Pirc / Philidor", pct: 4 },
  { san: "g6", name: "Modern", pct: 4 },
  { san: "Nf6", name: "Alekhine", pct: 3 },
  { san: "Nc6", name: "Nimzowitsch", pct: 2 },
];

/** White's first moves, as % of games. */
const WHITE_FIRST_MOVES: { san: string; name: string; pct: number }[] = [
  { san: "e4", name: "King pawn (1.e4)", pct: 45 },
  { san: "d4", name: "Queen pawn (1.d4)", pct: 32 },
  { san: "Nf3", name: "Réti", pct: 8 },
  { san: "c4", name: "English", pct: 7 },
];

export interface CoverageEntry {
  san: string;
  name: string;
  pct: number;
}

export interface Coverage {
  /** Approximate % of games where the opponent's first choice is in book. */
  coveredPct: number;
  covered: CoverageEntry[];
  /** Gaps, largest first (the listed openings fall back to principles). */
  uncovered: CoverageEntry[];
}

/**
 * Estimate how much of the opponent's opening choices the selected
 * repertoire covers. For White we look at which Black replies to our first
 * move are in book; for Black, which White first moves we have an answer to.
 * First-choice only — deeper gaps (e.g. an uncovered sideline at move 5)
 * aren't counted.
 */
export function computeCoverage(
  openings: Opening[],
  color: "w" | "b",
): Coverage {
  const root = buildBook(openings);
  const table = color === "w" ? REPLIES_TO_E4 : WHITE_FIRST_MOVES;

  let coveredMoves: Set<string>;
  if (color === "w") {
    // Union of covered opponent replies across all of our prepared first moves.
    coveredMoves = new Set<string>();
    for (const node of root.children.values()) {
      for (const reply of node.children.keys()) coveredMoves.add(reply);
    }
  } else {
    coveredMoves = new Set(root.children.keys());
  }

  const covered = table.filter((e) => coveredMoves.has(e.san));
  const uncovered = table
    .filter((e) => !coveredMoves.has(e.san))
    .sort((a, b) => b.pct - a.pct);
  return {
    coveredPct: covered.reduce((sum, e) => sum + e.pct, 0),
    covered,
    uncovered,
  };
}
