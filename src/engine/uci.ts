import { Chess } from "chess.js";

export interface EvalLine {
  /** UCI move, e.g. "e2e4" */
  uci: string;
  san: string;
  /** Centipawns from the side-to-move's perspective. Mates mapped to ±10000. */
  scoreCp: number;
  /** Moves to mate (signed, side-to-move perspective), when it's a mate score. */
  mate?: number;
}

export interface Analysis {
  best: EvalLine;
  lines: EvalLine[];
}

const MATE_SCORE = 10000;

/**
 * Thin promise-based wrapper around a Stockfish WASM worker. All commands are
 * serialized through a queue since UCI is a stateful line protocol.
 */
export class UciEngine {
  private worker: Worker;
  private queue: Promise<unknown> = Promise.resolve();
  private listener: ((line: string) => void) | null = null;
  private ready: Promise<void>;
  private multipv = 1;

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-18-lite-single.js`);
    this.worker.onmessage = (e: MessageEvent) => {
      const line = typeof e.data === "string" ? e.data : "";
      this.listener?.(line);
    };
    this.ready = this.command("uci", (line) => line === "uciok").then(() => {});
  }

  private send(cmd: string) {
    // The worker expects one UCI command per message.
    for (const line of cmd.split("\n")) {
      this.worker.postMessage(line);
    }
  }

  /** Send a command and resolve once a line satisfies `done`. */
  private command(
    cmd: string,
    done: (line: string) => boolean,
    onLine?: (line: string) => void,
  ): Promise<string> {
    const run = () =>
      new Promise<string>((resolve) => {
        this.listener = (line) => {
          onLine?.(line);
          if (done(line)) {
            this.listener = null;
            resolve(line);
          }
        };
        this.send(cmd);
      });
    const result = this.queue.then(run);
    this.queue = result.catch(() => {});
    return result;
  }

  async setOptions(options: Record<string, string | number>) {
    await this.ready;
    for (const [name, value] of Object.entries(options)) {
      this.send(`setoption name ${name} value ${value}`);
    }
    await this.command("isready", (line) => line === "readyok");
  }

  /** Play a move at limited strength. Returns SAN. */
  async play(
    fen: string,
    movetimeMs: number,
  ): Promise<{ san: string; uci: string }> {
    await this.ready;
    const bestLine = await this.command(
      `position fen ${fen}\ngo movetime ${movetimeMs}`,
      (line) => line.startsWith("bestmove"),
    );
    const uci = bestLine.split(" ")[1];
    return { san: uciToSan(fen, uci), uci };
  }

  /** Fixed-depth MultiPV analysis at full strength. */
  async analyze(
    fen: string,
    depth: number,
    multipv: number,
  ): Promise<Analysis> {
    await this.ready;
    if (multipv !== this.multipv) {
      this.multipv = multipv;
      await this.setOptions({ MultiPV: multipv });
    }
    const lines = new Map<number, EvalLine>();
    await this.command(
      `position fen ${fen}\ngo depth ${depth}`,
      (line) => line.startsWith("bestmove"),
      (line) => {
        const info = parseInfo(line);
        if (info) {
          lines.set(info.multipv, {
            uci: info.uci,
            san: uciToSan(fen, info.uci),
            scoreCp: info.scoreCp,
            mate: info.mate,
          });
        }
      },
    );
    const sorted = [...lines.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, v]) => v);
    if (sorted.length === 0)
      throw new Error(`Analysis produced no lines for ${fen}`);
    return { best: sorted[0], lines: sorted };
  }

  async newGame() {
    await this.ready;
    this.send("ucinewgame");
    await this.command("isready", (line) => line === "readyok");
  }

  terminate() {
    this.worker.terminate();
  }
}

function parseInfo(
  line: string,
): { multipv: number; scoreCp: number; mate?: number; uci: string } | null {
  if (!line.startsWith("info") || !line.includes(" pv ")) return null;
  const multipv = /multipv (\d+)/.exec(line);
  const score = /score (cp|mate) (-?\d+)/.exec(line);
  const pv = / pv ([a-h][1-8][a-h][1-8][qrbn]?)/.exec(line);
  if (!score || !pv) return null;
  const raw = Number(score[2]);
  const isMate = score[1] === "mate";
  const scoreCp = isMate ? Math.sign(raw) * MATE_SCORE : raw;
  return {
    multipv: multipv ? Number(multipv[1]) : 1,
    scoreCp,
    mate: isMate ? raw : undefined,
    uci: pv[1],
  };
}

export function uciToSan(fen: string, uci: string): string {
  const chess = new Chess(fen);
  const move = chess.move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
  });
  return move.san;
}
