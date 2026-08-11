const FIGURINES: Record<string, string> = {
  K: "♚",
  Q: "♛",
  R: "♜",
  B: "♝",
  N: "♞",
};

/**
 * Render SAN in figurine notation (Nf3 → ♞f3), the convention of printed
 * chess books. Only piece letters are uppercase in SAN, so a bare replace
 * is safe — but only ever call this on a SAN token, never on prose.
 */
export function figurine(san: string): string {
  return san.replace(/[KQRBN]/g, (c) => FIGURINES[c]);
}
