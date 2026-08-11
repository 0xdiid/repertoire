export interface EngineLevel {
  label: string;
  /** Bot persona shown in the player bar. */
  name: string;
  avatar: string;
  rating: string;
  skill: number;
  movetimeMs: number;
}

export const ENGINE_LEVELS: EngineLevel[] = [
  {
    label: "Beginner (~800)",
    name: "Penny",
    avatar: "🐣",
    rating: "~800",
    skill: 0,
    movetimeMs: 80,
  },
  {
    label: "Casual (~1100)",
    name: "Casey",
    avatar: "🐶",
    rating: "~1100",
    skill: 3,
    movetimeMs: 120,
  },
  {
    label: "Club (~1400)",
    name: "Cleo",
    avatar: "🦊",
    rating: "~1400",
    skill: 6,
    movetimeMs: 200,
  },
  {
    label: "Strong club (~1700)",
    name: "Sasha",
    avatar: "🦉",
    rating: "~1700",
    skill: 10,
    movetimeMs: 300,
  },
  {
    label: "Expert (~2000)",
    name: "Ezra",
    avatar: "🦈",
    rating: "~2000",
    skill: 14,
    movetimeMs: 400,
  },
  {
    label: "Master (~2300)",
    name: "Mira",
    avatar: "🐆",
    rating: "~2300",
    skill: 17,
    movetimeMs: 700,
  },
  {
    label: "Maximum",
    name: "Stockfish",
    avatar: "🐟",
    rating: "3000+",
    skill: 20,
    movetimeMs: 1200,
  },
];

/**
 * In games where the bot follows your book, % chance per bot move that it
 * leaves the line and plays an engine move instead — so prepared lines
 * sometimes break mid-way instead of always running to the end.
 */
export const BOOK_DEVIATION_PCT = 10;

/** Plies (half-moves) considered "the opening" for principles checking. */
export const OPENING_PLY_LIMIT = 24;

/** Centipawn loss beyond which an out-of-book move is flagged. */
export const INACCURACY_THRESHOLD_CP = 70;

/** Analysis depth for opening-principles checks. */
export const ANALYSIS_DEPTH = 12;

/**
 * When the engine's top moves are all within this many centipawns of each
 * other, the position is considered "settled" — the opening is over.
 */
export const QUIET_SPREAD_CP = 35;

/** Don't declare the opening settled before this many plies. */
export const QUIET_MIN_PLIES = 10;
