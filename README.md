# Repertoire

**Play it:** https://0xdiid.github.io/repertoire/

A chess opening trainer built around a simple idea: **you don't play one opening, you play a repertoire.** A Scotch Game course teaches you nothing about facing the Sicilian — so here you select the full set of systems you want to play, and train them all at once against Stockfish on a real board.

## How it works

- **Pick a color, a set of openings, and an opponent strength** (Stockfish skill levels from ~800 to maximum). The setup screen shows an estimated **coverage** — what share of opponent openings your book answers, and which gaps fall back to principles.
- **Opponent variety**: a per-game dial for how often the bot sticks to your prepared lines (drilling reps) versus playing whatever it wants (drilling the principles fallback).
- **Play a real game.** Whatever your opponent answers — 1...e5, 1...c5, 1...e6 — the trainer follows the matching system from your repertoire and tells you which line you're in.
- **In book:** if you play a move that leaves your repertoire, you're shown the book move(s) and can undo and try again, or keep your move.
- **Transpositions are first-class.** The book is keyed by *position*, not move order — reaching a prepared position by any path counts as in book. When you're out of book, the app points out moves that steer into a prepared line ("↪ Steer into your book: c3 (Alapin)"), and the in-book bot uses the same trick to guide games back into your repertoire.
- **Out of book:** when the opponent leaves your prepared lines, the trainer falls back to *opening principles* — Stockfish checks each of your moves during the opening phase (first 12 moves) and flags anything that loses ~0.7 pawns or more, again with the option to undo.
- **Celebration:** confetti when you play a prepared line all the way to its end, or when you survive out-of-book long enough that the position settles (the engine's top moves are all within ~0.35 pawns of each other — meaning there's no critical move left to find). After that: free play, no nagging.

## Endgame rush

The inverse mode, selectable from the setup screen: instead of starting games, you finish them — Russian-school style, working backwards from the simplest won positions. You get a winning position against Stockfish's best defense, and **only checkmate advances you**. Stalemate, any draw, getting mated, or letting the win slip (the engine checks your eval after every move) ends the run. No timer; best streak is saved.

The ladder: five bare-king stages (queen & rook → two rooks → queen → rook → king & pawn), then defended endings from the fifth mate on (queen vs pawn → rook vs pawn → two pawns vs one → rook & pawn vs rook → queen vs rook, then random defended stages forever). Positions are randomly generated and engine-verified as winning before being served — essential for the defended stages, where many random positions are drawn.

## Running

```sh
npm install   # also copies the Stockfish WASM build into public/
npm run dev
```

## Adding or editing openings

Repertoire data lives in `src/book/openings.ts`. Each opening is a set of lines written as plain SAN sequences from move 1:

```ts
{
  name: 'Main line (accepted)',
  moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O',
}
```

Lines include the opponent replies you're covering; sidelines are just additional lines. The philosophy: only add openings you actually want to *learn* — anything you'd rather just play soundly is already handled by the opening-principles fallback. Validate your edits with:

```sh
node scripts/validate-openings.mjs
```

## Stack

- [Vite](https://vite.dev) + React + TypeScript
- [chess.js](https://github.com/jhlywa/chess.js) for rules/legality
- [react-chessboard](https://github.com/Clariity/react-chessboard) for the board (drag or click-to-move)
- [Stockfish 18 WASM](https://github.com/nmrugg/stockfish.js) — one instance as the opponent (skill-limited), one as the full-strength analyst
