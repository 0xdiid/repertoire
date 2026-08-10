import { Chess } from "chess.js";
import type { Opening } from "./openings";

export interface BookNode {
  /** SAN move → next node */
  children: Map<string, BookNode>;
  /** "Opening — Line" labels that pass through this node. */
  labels: string[];
}

function newNode(): BookNode {
  return { children: new Map(), labels: [] };
}

/**
 * Merge the selected openings' lines into a single move trie. Throws if any
 * line contains an illegal move, so bad data fails loudly at selection time.
 */
export function buildBook(openings: Opening[]): BookNode {
  const root = newNode();
  for (const opening of openings) {
    for (const line of opening.lines) {
      const label = `${opening.name} — ${line.name}`;
      const chess = new Chess();
      let node = root;
      for (const san of line.moves.split(/\s+/)) {
        const move = chess.move(san);
        if (!move) throw new Error(`Illegal move "${san}" in ${label}`);
        let child = node.children.get(move.san);
        if (!child) {
          child = newNode();
          node.children.set(move.san, child);
        }
        node = child;
        if (!node.labels.includes(label)) node.labels.push(label);
      }
    }
  }
  return root;
}

export interface BookState {
  /** Node for the current position, or null once play has left the book. */
  node: BookNode | null;
  /** Deepest matched line label, for display. */
  lastLabel: string | null;
  /** Ply index (0-based) of the first move that left the book, or null. */
  leftBookAtPly: number | null;
  /**
   * Set only when the game history ends exactly at the end of a prepared
   * line — i.e. the full line was just completed on the last move played.
   */
  completedLabel: string | null;
}

/**
 * Walk the trie along the game history. `brokenAtPly` marks a user-accepted
 * deviation: from that ply on we treat the game as out of book even if the
 * moves coincidentally re-enter a line.
 */
export function walkBook(
  root: BookNode,
  sanHistory: string[],
  brokenAtPly: number | null,
): BookState {
  let node: BookNode | null = root;
  let lastLabel: string | null = null;
  let leftBookAtPly: number | null = null;
  for (let i = 0; i < sanHistory.length; i++) {
    if (brokenAtPly !== null && i >= brokenAtPly) {
      node = null;
    }
    if (node) {
      const next: BookNode | undefined = node.children.get(sanHistory[i]);
      if (next) {
        node = next;
        if (next.labels.length > 0) lastLabel = next.labels[0];
        continue;
      }
      node = null;
    }
    if (leftBookAtPly === null) leftBookAtPly = i;
  }
  let completedLabel: string | null = null;
  if (node && node.children.size === 0) {
    // End of prepared theory — the whole line was played out.
    completedLabel = node.labels[0] ?? null;
    node = null;
    leftBookAtPly = leftBookAtPly ?? sanHistory.length;
  }
  return { node, lastLabel, leftBookAtPly, completedLabel };
}
