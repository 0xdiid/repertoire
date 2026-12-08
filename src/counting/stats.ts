export interface CountingStats {
  /** Boards where all three rounds were completed. */
  boards: number;
  /** Boards where every round was answered perfectly. */
  perfect: number;
  /** Best run of consecutive perfect boards. */
  bestStreak: number;
  /** Current run of consecutive perfect boards. */
  streak: number;
}

const KEY = "repertoire-counting-stats-v1";

const FRESH: CountingStats = {
  boards: 0,
  perfect: 0,
  bestStreak: 0,
  streak: 0,
};

export function loadCountingStats(): CountingStats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...FRESH };
    const s = JSON.parse(raw) as CountingStats;
    if (![s.boards, s.perfect, s.bestStreak, s.streak].every(Number.isFinite))
      return { ...FRESH };
    return s;
  } catch {
    return { ...FRESH };
  }
}

/** Record a completed board (all three rounds graded). */
export function recordCountingBoard(wasPerfect: boolean): CountingStats {
  const s = loadCountingStats();
  s.boards += 1;
  if (wasPerfect) {
    s.perfect += 1;
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
  } else {
    s.streak = 0;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage unavailable — stats just won't persist.
  }
  return s;
}
