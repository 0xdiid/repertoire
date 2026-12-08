// Benchmark two grind bots against each other and write the result as JSON.
//
//   node scripts/benchmark-bots.mjs <botIdA> <botIdB> <games> <outfile>
//
// Replicates the app's bot logic (engine options, rapid movetime, wild-move
// rolls) with the same Stockfish build the site ships. Games alternate
// colors; unfinished games are adjudicated by material after 250 plies.

import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { Chess } from "chess.js";

const require = createRequire(import.meta.url);
const initEngine = require("stockfish");

// Keep in sync with src/grind/bots.ts (engine-relevant fields only).
const BOTS = {
  beans: { rating: 150, options: { "Skill Level": 0 }, movetimeMs: 30, wildPct: 45 },
  doug: { rating: 225, options: { "Skill Level": 0 }, movetimeMs: 30, wildPct: 41 },
  mochi: { rating: 300, options: { "Skill Level": 0 }, movetimeMs: 30, wildPct: 37 },
  nib: { rating: 375, options: { "Skill Level": 0 }, movetimeMs: 35, wildPct: 33 },
  tato: { rating: 450, options: { "Skill Level": 0 }, movetimeMs: 35, wildPct: 28 },
  pip: { rating: 525, options: { "Skill Level": 0 }, movetimeMs: 40, wildPct: 24 },
  wren: { rating: 600, options: { "Skill Level": 0 }, movetimeMs: 60, wildPct: 22 },
  momo: { rating: 675, options: { "Skill Level": 0 }, movetimeMs: 75, wildPct: 18 },
  fig: { rating: 750, options: { "Skill Level": 0 }, movetimeMs: 60, wildPct: 14 },
  penny: { rating: 825, options: { "Skill Level": 0 }, movetimeMs: 70, wildPct: 12 },
  ollie: { rating: 900, options: { "Skill Level": 1 }, movetimeMs: 100, wildPct: 10 },
  ziggy: { rating: 975, options: { "Skill Level": 1 }, movetimeMs: 100, wildPct: 8 },
  juju: { rating: 1050, options: { "Skill Level": 1 }, movetimeMs: 110, wildPct: 6 },
  casey: { rating: 1125, options: { "Skill Level": 2 }, movetimeMs: 120, wildPct: 7 },
  bram: { rating: 1200, options: { "Skill Level": 2 }, movetimeMs: 130, wildPct: 5 },
  juno: { rating: 1275, options: { "Skill Level": 2 }, movetimeMs: 140, wildPct: 4 },
  cleo: { rating: 1350, options: { UCI_LimitStrength: "true", UCI_Elo: 1450 }, movetimeMs: 400 },
  basil: { rating: 1500, options: { UCI_LimitStrength: "true", UCI_Elo: 1682 }, movetimeMs: 450 },
  sasha: { rating: 1650, options: { UCI_LimitStrength: "true", UCI_Elo: 1915 }, movetimeMs: 500 },
  rook: { rating: 1800, options: { UCI_LimitStrength: "true", UCI_Elo: 2148 }, movetimeMs: 550 },
  ezra: { rating: 1950, options: { UCI_LimitStrength: "true", UCI_Elo: 2380 }, movetimeMs: 650 },
  vera: { rating: 2100, options: { UCI_LimitStrength: "true", UCI_Elo: 2612 }, movetimeMs: 700 },
  mira: { rating: 2250, options: { UCI_LimitStrength: "true", UCI_Elo: 2845 }, movetimeMs: 800 },
  odin: { rating: 2400, options: { UCI_LimitStrength: "true", UCI_Elo: 3078 }, movetimeMs: 900 },
};

const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

class Engine {
  constructor(raw) {
    this.raw = raw;
    this.pending = null;
    raw.listener = (line) => {
      if (this.pending && this.pending.done(line)) {
        const resolve = this.pending.resolve;
        this.pending = null;
        resolve(line);
      }
    };
  }

  command(cmd, done) {
    return new Promise((resolve) => {
      this.pending = { done, resolve };
      this.raw.sendCommand(cmd);
    });
  }

  async setOptions(options) {
    for (const [name, value] of Object.entries(options)) {
      this.raw.sendCommand(`setoption name ${name} value ${value}`);
    }
    await this.command("isready", (l) => l === "readyok");
  }

  async bestMove(fen, movetimeMs) {
    this.raw.sendCommand(`position fen ${fen}`);
    const line = await this.command(`go movetime ${movetimeMs}`, (l) => l.startsWith("bestmove"));
    return line.split(" ")[1];
  }

  async newGame() {
    this.raw.sendCommand("ucinewgame");
    await this.command("isready", (l) => l === "readyok");
  }
}

function materialDiff(chess, color) {
  let diff = 0;
  for (const p of chess.board().flat()) {
    if (p) diff += (p.color === color ? 1 : -1) * PIECE_VALUE[p.type];
  }
  return diff;
}

async function botMove(chess, engine, bot) {
  if (bot.wildPct && Math.random() * 100 < bot.wildPct) {
    const legal = chess.moves();
    chess.move(legal[Math.floor(Math.random() * legal.length)]);
    return;
  }
  const uci = await engine.bestMove(chess.fen(), bot.movetimeMs);
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined });
}

/** Returns A's score for one game: 1, 0.5, or 0. */
async function playGame(engineA, engineB, botA, botB, aPlaysWhite) {
  const chess = new Chess();
  await engineA.newGame();
  await engineB.newGame();
  while (!chess.isGameOver() && chess.history().length < 250) {
    const aToMove = (chess.turn() === "w") === aPlaysWhite;
    await botMove(chess, aToMove ? engineA : engineB, aToMove ? botA : botB);
  }
  if (chess.isCheckmate()) {
    const whiteWon = chess.turn() === "b";
    return whiteWon === aPlaysWhite ? 1 : 0;
  }
  if (chess.isGameOver()) return 0.5; // stalemate / draw / repetition
  // Adjudicate the 250-ply cap by material.
  const diff = materialDiff(chess, aPlaysWhite ? "w" : "b");
  return diff >= 3 ? 1 : diff <= -3 ? 0 : 0.5;
}

const [idA, idB, gamesArg, outfile] = process.argv.slice(2);
const botA = BOTS[idA];
const botB = BOTS[idB];
if (!botA || !botB || !outfile) {
  console.error("usage: node scripts/benchmark-bots.mjs <botIdA> <botIdB> <games> <outfile>");
  process.exit(1);
}
const games = Number(gamesArg) || 20;

// Same "lite" NNUE the browser build uses; Threads defaults to 1 so
// strength at a fixed movetime matches the shipped single-threaded wasm.
// The wrapper mutates the cached module, so clear the cache between inits.
const rawA = await initEngine("lite");
for (const k of Object.keys(require.cache)) if (k.includes("stockfish")) delete require.cache[k];
const rawB = await createRequire(import.meta.url)("stockfish")("lite");
const engineA = new Engine(rawA);
const engineB = new Engine(rawB);
await engineA.command("uci", (l) => l === "uciok");
await engineB.command("uci", (l) => l === "uciok");
await engineA.setOptions(botA.options);
await engineB.setOptions(botB.options);

let score = 0;
const results = [];
for (let i = 0; i < games; i++) {
  const s = await playGame(engineA, engineB, botA, botB, i % 2 === 0);
  score += s;
  results.push(s);
  console.error(`${idA} vs ${idB}: game ${i + 1}/${games} → ${s} (running ${score}/${i + 1})`);
}

const n = results.length;
// Clamped score rate so 100% doesn't blow up the logit.
const rate = Math.min(Math.max(score / n, 0.5 / n), 1 - 0.5 / n);
const eloDiff = -400 * Math.log10(1 / rate - 1);
writeFileSync(
  outfile,
  JSON.stringify({ idA, idB, games: n, scoreA: score, rate: score / n, eloDiffA: Math.round(eloDiff), results }, null, 2),
);
console.error(`DONE ${idA} vs ${idB}: ${score}/${n} → ${idA} is ${Math.round(eloDiff)} elo above ${idB}`);
process.exit(0);
