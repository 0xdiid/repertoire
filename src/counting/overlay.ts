import type { CSSProperties } from "react";
import type { CountingAnalysis } from "./analysis";

/* Explore/analysis color coding — bright spectrum over the board colors. */
export const HANGING_STYLE: CSSProperties = {
  backgroundColor: "rgba(255, 45, 85, 0.62)",
};
export const OUTNUMBERED_STYLE: CSSProperties = {
  backgroundColor: "rgba(255, 149, 0, 0.62)",
};
export const LOOSE_STYLE: CSSProperties = {
  backgroundColor: "rgba(255, 214, 10, 0.55)",
};
export const PIN_RING = "inset 0 0 0 4px #c65df5";

/**
 * Square styles for the counting overlay: red = hanging (attacked, no
 * defenders), orange = winnable (the full capture sequence nets material
 * for the attacker, by static exchange evaluation), yellow = loose (no
 * defenders, unattacked), violet ring = pinned.
 */
export function overlayStyles(
  analysis: CountingAnalysis,
): Record<string, CSSProperties> {
  const styles: Record<string, CSSProperties> = {};
  for (const c of analysis.counts.values()) {
    const s: CSSProperties = {};
    if (c.piece !== "k") {
      const a = c.attackers.length;
      const d = c.defenders.length;
      if (d === 0 && a > 0) Object.assign(s, HANGING_STYLE);
      else if (c.see !== undefined && c.see > 0)
        Object.assign(s, OUTNUMBERED_STYLE);
      else if (d === 0) Object.assign(s, LOOSE_STYLE);
    }
    if (c.pin) s.boxShadow = PIN_RING;
    if (Object.keys(s).length > 0) styles[c.square] = s;
  }
  return styles;
}
