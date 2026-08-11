const BEST_KEY = "repertoire-endgame-best-v1";

export function loadBestStreak(): number {
  try {
    const n = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveBestStreak(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    // Storage unavailable — the best streak just won't stick.
  }
}
