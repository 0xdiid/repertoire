import { describe, expect, it } from "vitest";
import { formatClock, timeControlById, TIME_CONTROLS } from "./time";

describe("formatClock", () => {
  it("shows m:ss above a minute", () => {
    expect(formatClock(600_000)).toBe("10:00");
    expect(formatClock(61_500)).toBe("1:01");
  });

  it("shows tenths below a minute", () => {
    expect(formatClock(59_990)).toBe("59.9");
    expect(formatClock(9_420)).toBe("9.4");
  });

  it("never goes negative", () => {
    expect(formatClock(-50)).toBe("0.0");
  });
});

describe("timeControlById", () => {
  it("resolves every defined control", () => {
    for (const t of TIME_CONTROLS) expect(timeControlById(t.id)).toBe(t);
  });

  it("falls back to rapid for unknown ids", () => {
    expect(timeControlById("nope").id).toBe("rapid-10");
    expect(timeControlById(null).category).toBe("rapid");
  });
});
