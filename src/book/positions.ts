import { Chess } from "chess.js";
import type { Opening } from "./openings";

/**
 * Position-keyed opening book. Keying by position (not move sequence) makes
 * the book transposition-aware: any move order that reaches a prepared
 * position counts as "in book", and from out-of-book positions we can search
 * for moves that steer back in.
 */

export interface PositionEntry {
  /** Book continuations from this position: SAN → label of a line using it. */
  moves: Map<string, string>;
  /** Line labels passing through this position. */
  labels: string[];
  /** Labels of lines whose final position is exactly here. */
  endOfLine: string[];
}

export type PositionBook = Map<string, PositionEntry>;

/**
 * Position key: piece placement, side to move, castling rights. The
 * en-passant field is dropped so move orders differing only in a (nearly
 * always irrelevant) ep possibility still match.
 */
export function posKey(fen: string): string {
  return fen.split(" ").slice(0, 3).join(" ");
}

function entryAt(book: PositionBook, key: string): PositionEntry {
  let entry = book.get(key);
  if (!entry) {
    entry = { moves: new Map(), labels: [], endOfLine: [] };
    book.set(key, entry);
  }
  return entry;
}

/** Throws on illegal SAN so bad data fails loudly at selection time. */
export function buildPositionBook(openings: Opening[]): PositionBook {
  const book: PositionBook = new Map();
  for (const opening of openings) {
    for (const line of opening.lines) {
      const label = `${opening.name} — ${line.name}`;
      const chess = new Chess();
      for (const san of line.moves.split(/\s+/)) {
        const entry = entryAt(book, posKey(chess.fen()));
        if (!entry.labels.includes(label)) entry.labels.push(label);
        const move = chess.move(san);
        if (!entry.moves.has(move.san)) entry.moves.set(move.san, label);
      }
      const last = entryAt(book, posKey(chess.fen()));
      if (!last.labels.includes(label)) last.labels.push(label);
      last.endOfLine.push(label);
    }
  }
  return book;
}

export interface BookPosState {
  /** Entry for the current position, or null when out of book. */
  entry: PositionEntry | null;
  /** In book with continuations to follow. */
  inBook: boolean;
  /** In book, but an earlier position this game was not — we transposed in. */
  transposed: boolean;
  /** Deepest book label seen this game, for display. */
  lastLabel: string | null;
  /** Set when the current position is the final position of a line. */
  completedLabel: string | null;
}

export function computeBookState(
  book: PositionBook,
  sanHistory: string[],
): BookPosState {
  const chess = new Chess();
  let outSeenBefore = false;
  let lastLabel: string | null = null;

  let entry = book.get(posKey(chess.fen())) ?? null;
  for (const san of sanHistory) {
    if (!entry) outSeenBefore = true;
    else lastLabel = labelFor(entry) ?? lastLabel;
    chess.move(san);
    entry = book.get(posKey(chess.fen())) ?? null;
  }
  if (entry) lastLabel = labelFor(entry) ?? lastLabel;

  const inBook = entry !== null && entry.moves.size > 0;
  const completedLabel =
    entry && entry.moves.size === 0 && entry.endOfLine.length > 0
      ? entry.endOfLine[0]
      : null;
  return {
    entry,
    inBook,
    transposed: inBook && outSeenBefore,
    lastLabel,
    completedLabel,
  };
}

/**
 * A display label only as specific as the position warrants: the exact line
 * when one line passes through, the opening name when several lines of one
 * opening do, and nothing when the position is shared across openings.
 */
export function labelFor(entry: PositionEntry): string | null {
  if (entry.labels.length === 0) return null;
  if (entry.labels.length === 1) return entry.labels[0];
  const openings = new Set(entry.labels.map((l) => l.split(" — ")[0]));
  return openings.size === 1 ? [...openings][0] : null;
}

export interface Transposition {
  san: string;
  label: string;
}

/** Legal moves from `fen` that land in a book position with continuations. */
export function findTranspositions(
  book: PositionBook,
  fen: string,
): Transposition[] {
  const chess = new Chess(fen);
  const results: Transposition[] = [];
  for (const move of chess.moves({ verbose: true })) {
    chess.move(move.san);
    const entry = book.get(posKey(chess.fen()));
    chess.undo();
    if (entry && (entry.moves.size > 0 || entry.endOfLine.length > 0)) {
      results.push({ san: move.san, label: labelFor(entry) ?? "your book" });
    }
  }
  return results;
}
