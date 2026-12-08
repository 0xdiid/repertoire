// Chain benchmark pair results into implied ratings, anchored at cleo=1350
// (the bottom of the UCI_Elo range, whose calibration we take as given).
//
//   node scripts/summarize-benchmarks.mjs <benchDir>

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LABELED = {
  beans: 150, doug: 225, mochi: 300, nib: 375, tato: 450, pip: 525, wren: 600,
  momo: 675, fig: 750, penny: 825, ollie: 900, ziggy: 975, juju: 1050,
  casey: 1125, bram: 1200, juno: 1275, cleo: 1350, sasha: 1650, ezra: 1950,
};

const dir = process.argv[2];
const pairs = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));

console.log("Pair results (A vs B, score = A's):\n");
for (const p of pairs.sort((a, b) => LABELED[a.idA] - LABELED[b.idA])) {
  const labeledDiff = LABELED[p.idA] - LABELED[p.idB];
  console.log(
    `  ${p.idA.padEnd(6)} vs ${p.idB.padEnd(6)}  ${String(p.scoreA).padStart(4)}/${p.games}  ` +
      `measured ${String(p.eloDiffA).padStart(5)}  labeled ${String(labeledDiff).padStart(5)}`,
  );
}

// Chain up from cleo through the sub-1320 ladder.
const CHAIN = ["cleo", "bram", "juju", "ollie", "fig", "wren", "tato", "mochi", "beans"];
const implied = { cleo: 1350 };
for (let i = 1; i < CHAIN.length; i++) {
  const hi = CHAIN[i - 1];
  const lo = CHAIN[i];
  const p = pairs.find((x) => x.idA === lo && x.idB === hi);
  if (!p) continue;
  implied[lo] = Math.round(implied[hi] + p.eloDiffA);
}

console.log("\nImplied ratings (anchored cleo=1350), chain bots:\n");
for (const id of [...CHAIN].reverse()) {
  if (implied[id] === undefined) continue;
  const diff = implied[id] - LABELED[id];
  console.log(
    `  ${id.padEnd(6)} labeled ${String(LABELED[id]).padStart(4)}  implied ${String(implied[id]).padStart(5)}  (${diff >= 0 ? "+" : ""}${diff})`,
  );
}

console.log("\nAnchor spacing checks (UCI_Elo self-consistency):\n");
for (const [a, b] of [["cleo", "sasha"], ["sasha", "ezra"]]) {
  const p = pairs.find((x) => x.idA === a && x.idB === b);
  if (!p) continue;
  console.log(`  ${a} vs ${b}: measured ${p.eloDiffA}, labeled ${LABELED[a] - LABELED[b]}`);
}
