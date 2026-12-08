export type GrindCategory = "rapid" | "blitz" | "bullet";

export interface TimeControl {
  id: string;
  category: GrindCategory;
  /** Short label, e.g. "3 | 2". */
  label: string;
  initialMs: number;
  incrementMs: number;
}

export const GRIND_CATEGORIES: GrindCategory[] = ["rapid", "blitz", "bullet"];

export const CATEGORY_LABEL: Record<GrindCategory, string> = {
  rapid: "Rapid",
  blitz: "Blitz",
  bullet: "Bullet",
};

export const TIME_CONTROLS: TimeControl[] = [
  {
    id: "rapid-10",
    category: "rapid",
    label: "10 min",
    initialMs: 600_000,
    incrementMs: 0,
  },
  {
    id: "blitz-3",
    category: "blitz",
    label: "3 min",
    initialMs: 180_000,
    incrementMs: 0,
  },
  {
    id: "blitz-3-2",
    category: "blitz",
    label: "3 | 2",
    initialMs: 180_000,
    incrementMs: 2_000,
  },
  {
    id: "bullet-1",
    category: "bullet",
    label: "1 min",
    initialMs: 60_000,
    incrementMs: 0,
  },
  {
    id: "bullet-1-1",
    category: "bullet",
    label: "1 | 1",
    initialMs: 60_000,
    incrementMs: 1_000,
  },
];

export const DEFAULT_TIME_CONTROL = TIME_CONTROLS[0];

export function timeControlById(id: string | null | undefined): TimeControl {
  return TIME_CONTROLS.find((t) => t.id === id) ?? DEFAULT_TIME_CONTROL;
}

/**
 * How long the bot may burn per move at this pace, on top of a short
 * human-ish pause. Everyone — bots included — plays faster and worse
 * at bullet than at rapid.
 */
export function botMovetimeCap(category: GrindCategory): number {
  if (category === "bullet") return 150;
  if (category === "blitz") return 250;
  return Infinity;
}

/** Format a clock reading: "9:58" above a minute, "42.7" below. */
export function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped >= 60_000) {
    const totalSec = Math.floor(clamped / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }
  return (Math.floor(clamped / 100) / 10).toFixed(1);
}
