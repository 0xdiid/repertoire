import { Chess } from "chess.js";
import { OPENINGS } from "../book/openings";
import { parseLine } from "../book/parse";
import { analyzeCounting } from "./analysis";

export interface CountingPosition {
  fen: string;
  opening: string;
}

function randomInt(n: number): number {
  return Math.floor(Math.random() * n);
}

/**
 * A "reasonable" full-ish middlegame: a random prefix of a real repertoire
 * line, then a handful of random plies (capture-averse, so the board stays
 * populated) to create the loose pieces and lopsided counts the quiz needs.
 */
export function generateCountingPosition(): CountingPosition {
  let fallback: CountingPosition | null = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const opening = OPENINGS[randomInt(OPENINGS.length)];
    const line = opening.lines[randomInt(opening.lines.length)];
    const book = parseLine(line.moves);
    const chess = new Chess();
    const prefix = Math.min(book.length, 8 + randomInt(9));
    for (let i = 0; i < prefix; i++) chess.move(book[i].san);

    const scramble = 6 + randomInt(8);
    for (let i = 0; i < scramble; i++) {
      const legal = chess.moves({ verbose: true });
      if (legal.length === 0) break;
      const quiet = legal.filter((m) => !m.captured);
      const pool = quiet.length > 0 && Math.random() < 0.75 ? quiet : legal;
      chess.move(pool[randomInt(pool.length)].san);
      if (chess.isGameOver()) {
        chess.undo();
        break;
      }
    }

    if (chess.isGameOver() || chess.inCheck()) continue;
    const pieces = chess
      .fen()
      .split(" ")[0]
      .replace(/[^a-z]/gi, "").length;
    if (pieces < 24) continue;

    const candidate = { fen: chess.fen(), opening: opening.name };
    fallback = candidate;
    const a = analyzeCounting(chess);
    if (a.weak.length >= 2 && a.strong.w.length + a.strong.b.length >= 1)
      return candidate;
  }
  return fallback ?? { fen: new Chess().fen(), opening: "Starting position" };
}
