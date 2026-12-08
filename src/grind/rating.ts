import { GRIND_CATEGORIES, type GrindCategory } from "./time";

export type GrindResult = "win" | "loss" | "draw";

export interface GrindGameRecord {
  botId: string;
  botRating: number;
  color: "w" | "b";
  result: GrindResult;
  /** Signed rating change applied by this game. */
  delta: number;
  /** Rating after the game. */
  rating: number;
  /** Plies played when the game ended. */
  plies: number;
  /** Time control id, e.g. "blitz-3-2". */
  tc: string;
  at: string;
}

export interface CategoryState {
  rating: number;
  peak: number;
  games: GrindGameRecord[];
}

/** Ratings are tracked separately per pace, like any online site. */
export interface GrindState {
  categories: Record<GrindCategory, CategoryState>;
}

/** Everyone starts at the very bottom — it's called the grind. */
export const GRIND_START_RATING = 250;
export const RATING_FLOOR = 100;
/** A category's rating shows as provisional ("?") until this many games. */
export const PROVISIONAL_GAMES = 10;

const KEY = "repertoire-grind-v2";
const LEGACY_KEY = "repertoire-grind-v1";

export function expectedScore(player: number, opponent: number): number {
  return 1 / (1 + Math.pow(10, (opponent - player) / 400));
}

/** FIDE-style schedule: big swings while provisional, settling as games accrue. */
export function kFactor(gamesPlayed: number): number {
  if (gamesPlayed < PROVISIONAL_GAMES) return 40;
  if (gamesPlayed < 30) return 24;
  return 16;
}

export function ratingDelta(
  player: number,
  opponent: number,
  gamesPlayed: number,
  result: GrindResult,
): number {
  const score = result === "win" ? 1 : result === "draw" ? 0.5 : 0;
  return Math.round(
    kFactor(gamesPlayed) * (score - expectedScore(player, opponent)),
  );
}

function freshCategory(): CategoryState {
  return { rating: GRIND_START_RATING, peak: GRIND_START_RATING, games: [] };
}

function freshState(): GrindState {
  return {
    categories: {
      rapid: freshCategory(),
      blitz: freshCategory(),
      bullet: freshCategory(),
    },
  };
}

function sanitizeCategory(raw: unknown): CategoryState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const c = raw as CategoryState;
  if (!Number.isFinite(c.rating) || !Array.isArray(c.games)) return null;
  // An unplayed category has no earned rating — take the current start
  // (this also re-bases saved states from when the start was higher).
  if (c.games.length === 0) return freshCategory();
  return {
    rating: Math.round(c.rating),
    peak: Math.round(Number.isFinite(c.peak) ? c.peak : c.rating),
    games: c.games,
  };
}

/** Untimed v1 games predate the clock; file them under rapid. */
function migrateLegacy(): GrindState | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    const old = sanitizeCategory(JSON.parse(raw));
    if (!old) return null;
    const state = freshState();
    state.categories.rapid = {
      ...old,
      games: old.games.map((g) => ({ ...g, tc: g.tc ?? "rapid-10" })),
    };
    saveGrind(state);
    localStorage.removeItem(LEGACY_KEY);
    return state;
  } catch {
    return null;
  }
}

export function loadGrind(): GrindState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GrindState;
      const state = freshState();
      let valid = false;
      for (const cat of GRIND_CATEGORIES) {
        const c = sanitizeCategory(parsed.categories?.[cat]);
        if (c) {
          state.categories[cat] = c;
          valid = true;
        }
      }
      if (valid) return state;
    }
    return migrateLegacy() ?? freshState();
  } catch {
    return freshState();
  }
}

function saveGrind(state: GrindState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable — the grind just won't persist.
  }
}

/** Apply a finished game to the given category and return the updated state. */
export function recordGame(
  category: GrindCategory,
  game: Omit<GrindGameRecord, "delta" | "rating" | "at">,
): { state: GrindState; delta: number } {
  const state = loadGrind();
  const cat = state.categories[category];
  const delta = ratingDelta(
    cat.rating,
    game.botRating,
    cat.games.length,
    game.result,
  );
  const rating = Math.max(RATING_FLOOR, cat.rating + delta);
  const record: GrindGameRecord = {
    ...game,
    delta: rating - cat.rating,
    rating,
    at: new Date().toISOString(),
  };
  state.categories[category] = {
    rating,
    peak: Math.max(cat.peak, rating),
    games: [...cat.games, record].slice(-200),
  };
  saveGrind(state);
  return { state, delta: record.delta };
}

export function grindRecord(cat: CategoryState): {
  wins: number;
  draws: number;
  losses: number;
} {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const g of cat.games) {
    if (g.result === "win") wins++;
    else if (g.result === "draw") draws++;
    else losses++;
  }
  return { wins, draws, losses };
}
