import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { analyzeCounting } from "./analysis";
import { findTactics, type Tactic } from "./tactics";

function tacticsFor(fen: string): Tactic[] {
  const chess = new Chess(fen);
  return findTactics(chess, analyzeCounting(chess));
}

describe("findTactics", () => {
  it("finds a knight fork on two undefended-enough pieces", () => {
    // White Nf3; black Qc6 and Rd7 are both hit from e5.
    const tactics = tacticsFor("k7/3r4/2q5/8/8/5N2/8/K7 w - - 0 1");
    const fork = tactics.find((t) => t.color === "w" && t.san === "Ne5");
    expect(fork).toBeDefined();
    expect(fork!.kind).toBe("fork");
    expect(fork!.targets.map((t) => t.square).sort()).toEqual(["c6", "d7"]);
    // Black saves the queen, the rook trade nets 5 - 3.
    expect(fork!.gain).toBe(2);
  });

  it("drops a fork whose landing square hangs", () => {
    // Same fork, but a black pawn on d6 guards e5.
    const tactics = tacticsFor("k7/3r4/2qp4/8/8/5N2/8/K7 w - - 0 1");
    expect(
      tactics.find((t) => t.color === "w" && t.to === "e5"),
    ).toBeUndefined();
  });

  it("finds a pin-creating move", () => {
    // Bc1-g5 pins Nf6 against Qd8.
    const tactics = tacticsFor("3qk3/8/5n2/8/8/8/8/2B1K3 w - - 0 1");
    const pin = tactics.find((t) => t.color === "w" && t.san === "Bg5");
    expect(pin).toBeDefined();
    expect(pin!.kind).toBe("pin");
    expect(pin!.targets.map((t) => t.square)).toEqual(["f6"]);
  });

  it("finds an absolute skewer through the king", () => {
    // Rh1-a1+ skewers Ka4 against Qa8.
    const tactics = tacticsFor("q7/8/8/8/k7/8/7K/7R w - - 0 1");
    const skewer = tactics.find((t) => t.color === "w" && t.san === "Ra1+");
    expect(skewer).toBeDefined();
    expect(skewer!.kind).toBe("skewer");
    expect(skewer!.targets.map((t) => t.square)).toEqual(["a8"]);
    expect(skewer!.gain).toBe(9);
  });

  it("finds a discovered attack when the blocker steps aside", () => {
    // Nd4 sits on the Bb2–Qh8 diagonal; any safe knight move reveals it.
    const tactics = tacticsFor("7q/8/8/8/3N4/8/1B6/K6k w - - 0 1");
    const disc = tactics.filter(
      (t) => t.color === "w" && t.kind === "discovered",
    );
    expect(disc.length).toBeGreaterThan(0);
    for (const t of disc) {
      expect(t.targets.map((x) => x.square)).toContain("h8");
      // Threat arrow originates from the bishop, not the moved knight.
      expect(t.targets.find((x) => x.square === "h8")!.via).toBe("b2");
    }
  });

  it("reports the opponent's available tactics too", () => {
    // White to move, but Black's Nf3-e5 forks Qc6 and Rd7.
    const tactics = tacticsFor("K7/3R4/2Q5/8/8/5n2/8/k7 w - - 0 1");
    const fork = tactics.find((t) => t.color === "b" && t.san === "Ne5");
    expect(fork).toBeDefined();
    expect(fork!.kind).toBe("fork");
  });

  it("stays quiet in the starting position", () => {
    expect(tacticsFor(new Chess().fen())).toEqual([]);
  });
});
