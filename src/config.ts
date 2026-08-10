export interface EngineLevel {
  label: string;
  skill: number;
  movetimeMs: number;
}

export const ENGINE_LEVELS: EngineLevel[] = [
  { label: "Beginner (~800)", skill: 0, movetimeMs: 80 },
  { label: "Casual (~1100)", skill: 3, movetimeMs: 120 },
  { label: "Club (~1400)", skill: 6, movetimeMs: 200 },
  { label: "Strong club (~1700)", skill: 10, movetimeMs: 300 },
  { label: "Expert (~2000)", skill: 14, movetimeMs: 400 },
  { label: "Master (~2300)", skill: 17, movetimeMs: 700 },
  { label: "Maximum", skill: 20, movetimeMs: 1200 },
];

/** Plies (half-moves) considered "the opening" for principles checking. */
export const OPENING_PLY_LIMIT = 24;

/** Centipawn loss beyond which an out-of-book move is flagged. */
export const INACCURACY_THRESHOLD_CP = 70;

/** Analysis depth for opening-principles checks. */
export const ANALYSIS_DEPTH = 12;
