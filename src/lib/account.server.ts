import type { AccountSnapshot, OwnedTrait, PutyaRender, TraitRecipe } from "./account";
import { utcDayKey } from "./points";

export async function getAccountSnapshot(accountId: string): Promise<AccountSnapshot> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const today = utcDayKey();
  const [accountResult, ownedResult, catalogResult, rendersResult, itemsResult, eventsResult, questResult, chestResult] = await Promise.all([
    supabaseAdmin.from("club_accounts").select("*").eq("id", accountId).single(),
    supabaseAdmin.from("account_traits").select("trait_id, copies").eq("account_id", accountId),
    supabaseAdmin.from("club_traits").select("*").order("sort_order"),
    supabaseAdmin.from("crafted_putyas").select("*").eq("account_id", accountId).order("created_at", { ascending: false }).limit(30),
    supabaseAdmin.from("account_shop_items").select("item_slug").eq("account_id", accountId),
    supabaseAdmin.from("point_events").select("action, reference").eq("account_id", accountId).order("created_at", { ascending: false }).limit(300),
    supabaseAdmin.from("daily_quest_states").select("day, required_trait_id, completed_render_id, claimed_at").eq("account_id", accountId).eq("day", today).maybeSingle(),
    supabaseAdmin.from("streak_chest_opens").select("day").eq("account_id", accountId).eq("day", today).maybeSingle(),
  ]);
  const firstError = accountResult.error ?? ownedResult.error ?? catalogResult.error ?? rendersResult.error ?? itemsResult.error ?? eventsResult.error ?? questResult.error ?? chestResult.error;
  if (firstError || !accountResult.data) throw new Error("Your club collection could not be loaded.");

  const catalog = new Map((catalogResult.data ?? []).map((trait) => [trait.id, trait]));
  const traits: OwnedTrait[] = (ownedResult.data ?? []).flatMap((owned) => {
    const trait = catalog.get(owned.trait_id);
    return trait ? [{ ...trait, category: trait.category as OwnedTrait["category"], rarity: trait.rarity as OwnedTrait["rarity"], copies: owned.copies }] : [];
  });
  traits.sort((left, right) => left.category.localeCompare(right.category) || left.name.localeCompare(right.name));

  const completeRows = (rendersResult.data ?? []).filter((render) => render.status === "complete" && render.image_path);
  const signedResults = await Promise.all(completeRows.map((render) => supabaseAdmin.storage.from("putya-renders").createSignedUrl(render.image_path!, 3600)));
  const signedUrls = new Map(completeRows.map((render, index) => [render.id, signedResults[index]?.data?.signedUrl ?? null]));
  const renders: PutyaRender[] = (rendersResult.data ?? []).map((render) => ({
    id: render.id,
    requestId: render.request_id,
    recipe: render.recipe as unknown as TraitRecipe[],
    rarity: render.rarity as PutyaRender["rarity"],
    caption: render.caption,
    imageUrl: signedUrls.get(render.id) ?? null,
    status: render.status as PutyaRender["status"],
    isPublic: render.is_public,
    voteCount: render.vote_count,
    refusalReason: render.refusal_reason,
    createdAt: render.created_at,
  }));
  const requiredTrait = questResult.data ? catalog.get(questResult.data.required_trait_id) : undefined;

  return {
    account: {
      id: accountResult.data.id,
      displayName: accountResult.data.display_name,
      handle: accountResult.data.handle,
      points: accountResult.data.points,
      weeklyPoints: accountResult.data.weekly_points,
      streakDays: accountResult.data.streak_days,
      sparks: accountResult.data.sparks,
      referralCode: accountResult.data.referral_code,
      tonAddress: accountResult.data.ton_address,
    },
    traits,
    renders,
    ownedItems: (itemsResult.data ?? []).map((item) => item.item_slug),
    pointEvents: eventsResult.data ?? [],
    dailyQuest: questResult.data && requiredTrait ? {
      day: questResult.data.day,
      requiredTrait: { id: requiredTrait.id, slug: requiredTrait.slug, name: requiredTrait.name, category: requiredTrait.category as TraitRecipe["category"], prompt: requiredTrait.prompt, rarity: requiredTrait.rarity as TraitRecipe["rarity"] },
      completedRenderId: questResult.data.completed_render_id,
      claimedAt: questResult.data.claimed_at,
    } : null,
    chestOpenedToday: Boolean(chestResult.data),
  };
}
