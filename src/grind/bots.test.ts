import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { findOpponent, GRIND_BOTS } from "./bots";

describe("GRIND_BOTS", () => {
  it("has unique ids", () => {
    const ids = GRIND_BOTS.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is sorted by rating with no big gaps", () => {
    for (let i = 1; i < GRIND_BOTS.length; i++) {
      const gap = GRIND_BOTS[i].rating - GRIND_BOTS[i - 1].rating;
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThanOrEqual(150);
    }
  });

  it("respects Stockfish's UCI_Elo floor of 1320", () => {
    for (const b of GRIND_BOTS) {
      if ("UCI_Elo" in b.options) {
        expect(Number(b.options.UCI_Elo)).toBeGreaterThanOrEqual(1320);
      }
    }
  });

  it("every opening line is a legal move sequence", () => {
    for (const b of GRIND_BOTS) {
      for (const line of b.lines ?? []) {
        const chess = new Chess();
        for (const san of line) {
          expect(
            () => chess.move(san),
            `${b.id}: ${line.join(" ")} — ${san}`,
          ).not.toThrow();
        }
      }
    }
  });
});

describe("findOpponent", () => {
  it("stays within the match window at every rating", () => {
    for (let rating = 150; rating <= 2950; rating += 100) {
      for (let i = 0; i < 20; i++) {
        const bot = findOpponent(rating);
        expect(Math.abs(bot.rating - rating)).toBeLessThanOrEqual(250);
      }
    }
  });

  it("avoids an immediate rematch when possible", () => {
    for (let i = 0; i < 30; i++) {
      expect(findOpponent(1500, "basil").id).not.toBe("basil");
    }
  });
});
