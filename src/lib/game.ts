import type { TraitRecipe } from "./account";
import type { TelegramGift } from "./telegram.server";

export const BATTLE_VOTE_POINTS = 25;
export const GANG_BATTLE_BONUS = 5;
export const BATTLE_TARGET_VOTES = 3;
export const DAILY_QUEST_SPARKS = 2;
export const MAX_GANG_MEMBERS = 20;

export function battleVotePoints(inGang: boolean) {
  return BATTLE_VOTE_POINTS + (inGang ? GANG_BATTLE_BONUS : 0);
}

export function chestLevelForStreak(streakDays: number) {
  return Math.min(7, Math.max(1, Math.floor(streakDays)));
}

export function questRecipeMatches(recipe: TraitRecipe[], requiredSlug: string) {
  return recipe.some((trait) => trait.slug === requiredSlug);
}

export function utcWeekStart(date = new Date()) {
  const day = date.toISOString().slice(0, 10);
  const weekday = date.getUTCDay() || 7;
  return new Date(Date.parse(`${day}T00:00:00.000Z`) - (weekday - 1) * 86_400_000).toISOString().slice(0, 10);
}

export type GiftChoice = {
  id: string;
  emoji: string;
  stars: number;
  upgradeStars: number;
  totalCost: number;
};

export function previewTelegramGift(gifts: TelegramGift[], weekly: boolean, seedText: string): GiftChoice | null {
  return chooseTelegramGift(gifts, Number.MAX_SAFE_INTEGER, weekly, seedText);
}

export function chooseTelegramGift(gifts: TelegramGift[], balance: number, weekly: boolean, seedText: string): GiftChoice | null {
  const eligible = gifts.flatMap((gift) => {
    const upgradeStars = weekly ? gift.upgrade_star_count ?? 0 : 0;
    if (gift.is_premium || gift.remaining_count === 0 || gift.personal_remaining_count === 0) return [];
    if (weekly && upgradeStars <= 0) return [];
    const totalCost = gift.star_count + upgradeStars;
    if (totalCost > balance) return [];
    return [{ id: gift.id, emoji: gift.sticker?.emoji ?? "🎁", stars: gift.star_count, upgradeStars, totalCost }];
  }).sort((a, b) => a.totalCost - b.totalCost || a.id.localeCompare(b.id));
  if (!eligible.length) return null;
  let hash = 0;
  for (const character of seedText) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  const cheapest = eligible[0]!;
  const affordableBand = eligible.filter((gift) => gift.totalCost === cheapest.totalCost);
  return affordableBand[hash % affordableBand.length] ?? cheapest;
}
