export interface ParsedMove {
  san: string;
  /** Move-by-move teaching note, from a PGN-style {comment} after the move. */
  note?: string;
}

/** Parse "e4 e5 Nf3 {develops, attacks e5} Nc6" into moves with notes. */
export function parseLine(moves: string): ParsedMove[] {
  const out: ParsedMove[] = [];
  const re = /\{([^}]*)\}|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(moves))) {
    if (m[1] !== undefined) {
      if (out.length > 0) out[out.length - 1].note = m[1].trim();
    } else {
      out.push({ san: m[2] });
    }
  }
  return out;
}
