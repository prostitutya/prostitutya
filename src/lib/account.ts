export const TRAIT_CATEGORIES = ["hair", "outfit", "makeup", "accessory", "background", "vibe"] as const;
export type TraitCategory = (typeof TRAIT_CATEGORIES)[number];
export type TraitRarity = "common" | "rare" | "legendary";

export type TraitRecipe = {
  id: string;
  slug: string;
  name: string;
  category: TraitCategory;
  prompt: string;
  rarity: TraitRarity;
};

export type OwnedTrait = TraitRecipe & { copies: number };

export type PutyaRender = {
  id: string;
  requestId: string;
  recipe: TraitRecipe[];
  rarity: TraitRarity;
  caption: string;
  imageUrl: string | null;
  status: "generating" | "complete" | "failed" | "refused";
  isPublic: boolean;
  voteCount: number;
  refusalReason: string | null;
  createdAt: string;
};

export type ClubAccount = {
  id: string;
  displayName: string;
  handle: string;
  points: number;
  weeklyPoints: number;
  streakDays: number;
  sparks: number;
  referralCode: string;
  tonAddress: string | null;
};

export type DailyQuestState = {
  day: string;
  requiredTrait: TraitRecipe;
  completedRenderId: string | null;
  claimedAt: string | null;
};

export type AccountSnapshot = {
  account: ClubAccount;
  traits: OwnedTrait[];
  renders: PutyaRender[];
  ownedItems: string[];
  pointEvents: Array<{ action: string; reference: string }>;
  dailyQuest: DailyQuestState | null;
  chestOpenedToday: boolean;
};

export function rarityRank(rarity: TraitRarity) {
  return rarity === "legendary" ? 3 : rarity === "rare" ? 2 : 1;
}

export function recipeRarity(recipe: TraitRecipe[]): TraitRarity {
  return recipe.some((trait) => trait.rarity === "legendary")
    ? "legendary"
    : recipe.some((trait) => trait.rarity === "rare")
      ? "rare"
      : "common";
}

export function canFusion(trait: OwnedTrait) {
  return trait.copies >= 3 && trait.rarity !== "legendary";
}
