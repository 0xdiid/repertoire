import { OPENINGS } from "../book/openings";
import { ENGINE_LEVELS } from "../config";

export const STORAGE_KEY = "repertoire-setup-v1";

export interface SavedSetup {
  color: "w" | "b";
  levelIdx: number;
  adherence: number;
  selectedByColor: { w: string[]; b: string[] };
}

function allIds(color: "w" | "b"): string[] {
  return OPENINGS.filter((o) => o.color === color).map((o) => o.id);
}

export function loadSetup(): SavedSetup {
  const fallback: SavedSetup = {
    color: "w",
    levelIdx: 2,
    adherence: 75,
    selectedByColor: { w: allIds("w"), b: allIds("b") },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<SavedSetup>;
    const valid = new Set(OPENINGS.map((o) => o.id));
    return {
      color: saved.color === "b" ? "b" : "w",
      levelIdx: Math.min(
        Math.max(saved.levelIdx ?? 2, 0),
        ENGINE_LEVELS.length - 1,
      ),
      adherence: Math.min(Math.max(saved.adherence ?? 75, 0), 100),
      selectedByColor: {
        w: (saved.selectedByColor?.w ?? allIds("w")).filter((id) =>
          valid.has(id),
        ),
        b: (saved.selectedByColor?.b ?? allIds("b")).filter((id) =>
          valid.has(id),
        ),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveSetup(setup: SavedSetup) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(setup));
  } catch {
    // Storage unavailable (private mode etc.) — selections just won't stick.
  }
}
