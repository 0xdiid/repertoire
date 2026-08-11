import { Chess, type Square } from "chess.js";

export interface EndgameStage {
  name: string;
  /** What the defense has, for display: "Queen vs rook". */
  foe: string;
  /** One-line technique reminder shown in the side panel. */
  tip: string;
  /** White's material besides the king, as FEN letters. */
  pieces: string[];
  /** Black's material besides the king, as FEN letters. */
  blackPieces?: string[];
}

export function stageLabel(stage: EndgameStage): string {
  return `${stage.name} vs ${stage.foe}`;
}

/**
 * Ordered easiest → hardest, Russian-school style: mastered backwards from the
 * bare king. Defended endings start at DEFENDED_START; past the end of the
 * ladder the run keeps serving random defended stages.
 */
export const STAGES: EndgameStage[] = [
  {
    name: "Queen & rook",
    foe: "king",
    pieces: ["Q", "R"],
    tip: "Ladder mate: one piece cuts off a rank, the other checks on the next. Keep both out of the king’s reach.",
  },
  {
    name: "Two rooks",
    foe: "king",
    pieces: ["R", "R"],
    tip: "Ladder mate with alternating rooks. If the king attacks one, swing it to the far side of the board.",
  },
  {
    name: "Queen",
    foe: "king",
    pieces: ["Q"],
    tip: "Box the king to the edge, keeping the queen a knight’s move away. Bring your king up to deliver mate — and beware stalemate.",
  },
  {
    name: "Rook",
    foe: "king",
    pieces: ["R"],
    tip: "Cut the king off with the rook, walk your king up, and shrink the box. Check only when it pushes the king toward the edge.",
  },
  {
    name: "King & pawn",
    foe: "king",
    pieces: ["P"],
    tip: "Get your king in front of the pawn and take the opposition. Promote, then mate with the queen.",
  },
  {
    name: "Queen",
    foe: "pawn",
    pieces: ["Q"],
    blackPieces: ["p"],
    tip: "Round the pawn up — or if it’s about to promote, check until the king must block its own pawn; each block buys your king a step closer.",
  },
  {
    name: "Rook",
    foe: "pawn",
    pieces: ["R"],
    blackPieces: ["p"],
    tip: "Cut the king off from the pawn, or get the rook behind the pawn and race your own king back.",
  },
  {
    name: "Two pawns",
    foe: "one",
    pieces: ["P", "P"],
    blackPieces: ["p"],
    tip: "Count tempi: win the enemy pawn with your king, or simply outrun it with your passer.",
  },
  {
    name: "Rook & pawn",
    foe: "rook",
    pieces: ["R", "P"],
    blackPieces: ["r"],
    tip: "March your king toward the promotion square and keep your rook active. If it comes to a Lucena, build the bridge.",
  },
  {
    name: "Queen",
    foe: "rook",
    pieces: ["Q"],
    blackPieces: ["r"],
    tip: "Use zugzwang to force the rook away from its king, then win it with a fork. The hardest lone-piece ending there is.",
  },
];

/** Index of the first stage where the defense has material. */
export const DEFENDED_START = 5;

export function stageForStreak(streak: number): EndgameStage {
  if (streak < STAGES.length) return STAGES[streak];
  // Past the ramp: keep drilling defended endings at random.
  return STAGES[
    DEFENDED_START +
      Math.floor(Math.random() * (STAGES.length - DEFENDED_START))
  ];
}

const FILES = "abcdefgh";

function squareName(file: number, rank: number): string {
  return FILES[file] + (rank + 1);
}

/**
 * Random legal position for a stage, white to move. Whether it's actually
 * *winning* (essential for pawn endings and defended stages, where many random
 * positions are drawn) is verified by the engine in the game component.
 */
export function generatePosition(stage: EndgameStage): string {
  for (;;) {
    const fen = candidate(stage);
    if (fen) return fen;
  }
}

function candidate(stage: EndgameStage): string | null {
  const rnd = (n: number) => Math.floor(Math.random() * n);
  const board: (string | null)[][] = Array.from({ length: 8 }, () =>
    Array(8).fill(null),
  );

  const bkF = rnd(8);
  const bkR = rnd(8);
  let wkF: number;
  let wkR: number;
  do {
    wkF = rnd(8);
    wkR = rnd(8);
  } while (Math.abs(wkF - bkF) <= 1 && Math.abs(wkR - bkR) <= 1);
  board[bkR][bkF] = "k";
  board[wkR][wkF] = "K";

  const blackSquares: string[] = [];
  for (const piece of [...stage.pieces, ...(stage.blackPieces ?? [])]) {
    let f: number;
    let r: number;
    do {
      f = rnd(8);
      r = piece.toLowerCase() === "p" ? 1 + rnd(6) : rnd(8);
    } while (board[r][f]);
    board[r][f] = piece;
    if (piece === piece.toLowerCase()) blackSquares.push(squareName(f, r));
  }

  const rows: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let row = "";
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p) {
        empty++;
        continue;
      }
      if (empty) {
        row += empty;
        empty = 0;
      }
      row += p;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  const fen = `${rows.join("/")} w - - 0 1`;

  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return null;
  }
  // With White to move, Black must not already be in check.
  if (chess.isAttacked(squareName(bkF, bkR) as Square, "w")) return null;
  // Don't start White in check, and never serve a finished position.
  if (chess.isCheck() || chess.isGameOver()) return null;
  // A black piece hanging to White on move one degenerates the stage into a
  // bare-king exercise — require the defense's material to start defended.
  for (const sq of blackSquares) {
    if (
      chess.isAttacked(sq as Square, "w") &&
      !chess.isAttacked(sq as Square, "b")
    )
      return null;
  }
  return fen;
}
