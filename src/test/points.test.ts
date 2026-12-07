import { describe, expect, it } from "vitest";
import { getSupporterRank, isPreviousUtcDay, pointsFor } from "@/lib/points";

 describe("Putya point rules", () => {
  it("awards 250 points for a submitted daily meme", () => {
    expect(pointsFor("meme")).toBe(250);
  });

  it("awards 25 points for a unique vote", () => {
    expect(pointsFor("vote")).toBe(25);
  });

  it("awards 100 points for the first daily share", () => {
    expect(pointsFor("share")).toBe(100);
  });

  it("awards 500 points only when an invited friend joins", () => {
    expect(pointsFor("invite")).toBe(500);
  });

  it("awards 50 points for a daily streak check-in", () => {
    expect(pointsFor("streak")).toBe(50);
  });

  it("requires a linked TON wallet before assigning an early-supporter rank", () => {
    expect(getSupporterRank(20_000, false).name).toBe("Unlinked");
    expect(getSupporterRank(0, true).name).toBe("First Flirt");
  });

  it("recognizes consecutive UTC days for streaks", () => {
    expect(isPreviousUtcDay("2026-12-06", new Date("2026-12-07T23:59:00Z"))).toBe(true);
    expect(isPreviousUtcDay("2026-12-05", new Date("2026-12-07T23:59:00Z"))).toBe(false);
  });
});
