import { describe, expect, it } from "vitest";
import { canFusion, rarityRank, recipeRarity, type TraitRarity, type TraitRecipe } from "@/lib/account";

const trait = (rarity: TraitRarity): TraitRecipe => ({ id: rarity, slug: rarity, name: rarity, category: "hair", prompt: rarity, rarity });
import { DAILY_FREE_SPARKS, SPARK_PACKS, SPARKS_PER_RENDER, getSparkPack } from "@/lib/sparks";

describe("server-owned collectible rules", () => {
  it("uses the highest selected rarity for the render", () => {
    expect(recipeRarity([trait("common"), trait("legendary"), trait("rare")])).toBe("legendary");
  });

  it("keeps rarity ordering common, rare, legendary", () => {
    expect(rarityRank("common")).toBeLessThan(rarityRank("rare"));
    expect(rarityRank("rare")).toBeLessThan(rarityRank("legendary"));
  });

  it("allows fusion only at three copies below legendary", () => {
    expect(canFusion({ ...trait("common"), copies: 3 })).toBe(true);
    expect(canFusion({ ...trait("common"), copies: 2 })).toBe(false);
    expect(canFusion({ ...trait("legendary"), copies: 3 })).toBe(false);
  });
});

describe("Spark economy", () => {
  it("grants three free Sparks per UTC day and charges one per render", () => {
    expect(DAILY_FREE_SPARKS).toBe(3);
    expect(SPARKS_PER_RENDER).toBe(1);
  });

  it.each([
    ["sparks-10", 10, 25],
    ["sparks-25", 25, 50],
    ["sparks-60", 60, 100],
  ])("keeps balanced pack %s at %i Sparks for %i Stars", (slug, sparks, stars) => {
    expect(getSparkPack(slug)).toMatchObject({ sparks, stars });
  });

  it("contains only the three approved balanced packs", () => {
    expect(SPARK_PACKS).toHaveLength(3);
  });
});
