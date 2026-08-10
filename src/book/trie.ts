import { Chess } from "chess.js";
import type { Opening } from "./openings";
import { parseLine } from "./parse";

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
      for (const { san } of parseLine(line.moves)) {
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
