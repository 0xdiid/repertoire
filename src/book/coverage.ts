import type { Opening } from "./openings";
import { buildBook } from "./trie";

/**
 * Approximate popularity of opponent first choices at club level (rounded
 * lichess rapid stats). Used only for the coverage estimate on the setup
 * screen — not for play. Rows don't sum to 100; the remainder is the long
 * tail of rare moves.
 */

export interface CoverageEntry {
  san: string;
  name: string;
  pct: number;
}

/** Black's replies, keyed by our (White's) first move. */
const REPLY_TABLES: Record<string, CoverageEntry[]> = {
  e4: [
    { san: "e5", name: "Open game (1...e5)", pct: 31 },
    { san: "c5", name: "Sicilian", pct: 22 },
    { san: "e6", name: "French", pct: 10 },
    { san: "c6", name: "Caro-Kann", pct: 8 },
    { san: "d5", name: "Scandinavian", pct: 7 },
    { san: "d6", name: "Pirc / Philidor", pct: 4 },
    { san: "g6", name: "Modern", pct: 4 },
    { san: "Nf6", name: "Alekhine", pct: 3 },
    { san: "Nc6", name: "Nimzowitsch", pct: 2 },
  ],
  d4: [
    { san: "Nf6", name: "Indian setups (1...Nf6)", pct: 42 },
    { san: "d5", name: "Queen pawn (1...d5)", pct: 35 },
    { san: "e6", name: "1...e6 systems", pct: 6 },
    { san: "g6", name: "Modern", pct: 4 },
    { san: "c5", name: "Benoni", pct: 4 },
    { san: "f5", name: "Dutch", pct: 4 },
    { san: "d6", name: "1...d6 systems", pct: 3 },
  ],
  c4: [
    { san: "e5", name: "Reversed Sicilian (1...e5)", pct: 32 },
    { san: "Nf6", name: "1...Nf6 setups", pct: 28 },
    { san: "c5", name: "Symmetric (1...c5)", pct: 18 },
    { san: "e6", name: "1...e6 systems", pct: 12 },
    { san: "c6", name: "1...c6 systems", pct: 5 },
  ],
};

/** White's first moves, for Black repertoires. */
const WHITE_FIRST_MOVES: CoverageEntry[] = [
  { san: "e4", name: "King pawn (1.e4)", pct: 45 },
  { san: "d4", name: "Queen pawn (1.d4)", pct: 32 },
  { san: "Nf3", name: "Réti", pct: 8 },
  { san: "c4", name: "English", pct: 7 },
];

export interface CoverageGroup {
  key: string;
  label: string;
  coveredPct: number;
  uncovered: CoverageEntry[];
}

/**
 * Estimate how much of the opponent's opening choices the selected
 * repertoire covers. For White, one group per prepared first move (replies
 * to 1.e4 and 1.d4 have different distributions); for Black, one group over
 * White's first moves. First-choice only — deeper gaps (e.g. an uncovered
 * sideline at move 5) aren't counted.
 */
export function computeCoverage(
  openings: Opening[],
  color: "w" | "b",
): CoverageGroup[] {
  const root = buildBook(openings);

  if (color === "b") {
    const covered = new Set(root.children.keys());
    if (covered.size === 0) return [];
    const table = WHITE_FIRST_MOVES;
    return [
      {
        key: "black",
        label: "vs White's first moves",
        coveredPct: table
          .filter((e) => covered.has(e.san))
          .reduce((s, e) => s + e.pct, 0),
        uncovered: table
          .filter((e) => !covered.has(e.san))
          .sort((a, b) => b.pct - a.pct),
      },
    ];
  }

  const groups: CoverageGroup[] = [];
  for (const first of Object.keys(REPLY_TABLES)) {
    const node = root.children.get(first);
    if (!node) continue;
    const table = REPLY_TABLES[first];
    const covered = new Set(node.children.keys());
    groups.push({
      key: first,
      label: `After 1.${first}`,
      coveredPct: table
        .filter((e) => covered.has(e.san))
        .reduce((s, e) => s + e.pct, 0),
      uncovered: table
        .filter((e) => !covered.has(e.san))
        .sort((a, b) => b.pct - a.pct),
    });
  }
  return groups;
}
