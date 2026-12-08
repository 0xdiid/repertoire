import { describe, expect, it } from "vitest";
import { expectedScore, kFactor, ratingDelta } from "./rating";

describe("expectedScore", () => {
  it("is 0.5 against an equal opponent", () => {
    expect(expectedScore(1500, 1500)).toBeCloseTo(0.5);
  });

  it("rises against weaker opponents and falls against stronger", () => {
    expect(expectedScore(1600, 1400)).toBeGreaterThan(0.7);
    expect(expectedScore(1400, 1600)).toBeLessThan(0.3);
    expect(expectedScore(1600, 1400) + expectedScore(1400, 1600)).toBeCloseTo(
      1,
    );
  });
});

describe("kFactor", () => {
  it("shrinks as games accrue", () => {
    expect(kFactor(0)).toBe(40);
    expect(kFactor(9)).toBe(40);
    expect(kFactor(10)).toBe(24);
    expect(kFactor(29)).toBe(24);
    expect(kFactor(30)).toBe(16);
  });
});

describe("ratingDelta", () => {
  it("awards half K for beating an equal opponent", () => {
    expect(ratingDelta(1500, 1500, 0, "win")).toBe(20);
    expect(ratingDelta(1500, 1500, 50, "win")).toBe(8);
  });

  it("is zero-ish for drawing an equal opponent", () => {
    expect(ratingDelta(1500, 1500, 0, "draw")).toBe(0);
  });

  it("punishes losing to a much weaker opponent more than a stronger one", () => {
    const vsWeak = ratingDelta(1800, 1400, 50, "loss");
    const vsStrong = ratingDelta(1800, 2000, 50, "loss");
    expect(vsWeak).toBeLessThan(vsStrong);
    expect(vsWeak).toBeLessThan(0);
    expect(vsStrong).toBeLessThan(0);
  });

  it("gives little for beating a much weaker opponent", () => {
    expect(ratingDelta(2000, 1400, 50, "win")).toBeLessThanOrEqual(2);
  });
});
