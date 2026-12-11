import { describe, expect, it } from "vitest";
import { BATTLE_TARGET_VOTES, battleVotePoints, chestLevelForStreak, chooseTelegramGift, previewTelegramGift, questRecipeMatches, utcWeekStart } from "@/lib/game";
import type { TraitRecipe } from "@/lib/account";
import type { TelegramGift } from "@/lib/telegram.server";

const gifts: TelegramGift[] = [
  { id: "cheap", star_count: 25, upgrade_star_count: 50, sticker: { emoji: "🎁" } },
  { id: "rich", star_count: 100, upgrade_star_count: 100, sticker: { emoji: "👑" } },
  { id: "limited", star_count: 1, remaining_count: 0, sticker: { emoji: "💎" } },
];

const recipe = [{ slug: "velvet-villain" } as TraitRecipe];

describe("battle and progression rules", () => {
  it("settles a match after exactly three verified votes", () => expect(BATTLE_TARGET_VOTES).toBe(3));
  it("awards 25 points without a gang and 30 with one", () => {
    expect(battleVotePoints(false)).toBe(25);
    expect(battleVotePoints(true)).toBe(30);
  });
  it("grows chests from level 1 through 7 and never beyond 7", () => {
    expect(chestLevelForStreak(0)).toBe(1);
    expect(chestLevelForStreak(3)).toBe(3);
    expect(chestLevelForStreak(7)).toBe(7);
    expect(chestLevelForStreak(30)).toBe(7);
  });
  it("requires the named quest trait in the render recipe", () => {
    expect(questRecipeMatches(recipe, "velvet-villain")).toBe(true);
    expect(questRecipeMatches(recipe, "pink-moto-jacket")).toBe(false);
  });
  it("starts battle weeks on Monday in UTC", () => expect(utcWeekStart(new Date("2026-12-13T23:00:00Z"))).toBe("2026-12-07"));
});

describe("Telegram Gift affordability", () => {
  it("never selects a gift above the confirmed Stars balance", () => expect(chooseTelegramGift(gifts, 24, false, "day")).toBeNull());
  it("selects a regular affordable gift without charging an upgrade", () => expect(chooseTelegramGift(gifts, 25, false, "day")).toMatchObject({ id: "cheap", totalCost: 25, upgradeStars: 0 }));
  it("includes the prepaid upgrade in weekly cost", () => {
    expect(chooseTelegramGift(gifts, 74, true, "week")).toBeNull();
    expect(chooseTelegramGift(gifts, 75, true, "week")).toMatchObject({ id: "cheap", totalCost: 75, upgradeStars: 50 });
  });
  it("can preview a real catalog prize even while the bot is unfunded", () => expect(previewTelegramGift(gifts, false, "day")).toMatchObject({ id: "cheap", totalCost: 25 }));
  it("excludes sold-out gifts", () => expect(previewTelegramGift(gifts, false, "day")?.id).not.toBe("limited"));
});
