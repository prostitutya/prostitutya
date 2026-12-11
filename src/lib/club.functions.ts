import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { verifiedAccount } from "./identity.server";
import { getSparkPack } from "./sparks";
import { createPublicClient } from "./public-server";
import { telegramCall } from "./telegram.server";

export type ClubData = {
  challenges: Array<{ slug: string; dayIndex: number; title: string; prompt: string; requiredTraitSlug: string | null; bonusSparks: number; sponsorName: string | null; sponsorUrl: string | null }>;
  players: Array<{ id: string; displayName: string; handle: string; points: number; weeklyPoints: number; streakDays: number; rankTitle: string }>;
  seasons: Array<{ id: string; slug: string; name: string; status: string; description: string; startsAt: string | null; endsAt: string | null }>;
  seasonSnapshots: Array<{ seasonId: string; displayName: string; handle: string; points: number; rank: number; capturedAt: string }>;
  shopItems: Array<{ slug: string; name: string; description: string; category: string; starsPrice: number; badge: string | null; isNft: boolean }>;
  community: Array<{ id: string; displayName: string; handle: string; caption: string; rarity: "common" | "rare" | "legendary"; voteCount: number; createdAt: string }>;
  rewardWallet: { id: string; label: string; address: string | null; status: string; putyaBalance: string; liveTonBalance: string | null; publicNote: string } | null;
  rewardTopups: Array<{ id: string; txHash: string; asset: string; amount: string; source: string; note: string; occurredAt: string }>;
};

export const getClubData = createServerFn({ method: "GET" }).handler(async (): Promise<ClubData> => {
  const supabase = createPublicClient();
  const [challenges, players, seasons, snapshots, shopItems, community, rewardWallet] = await Promise.all([
    supabase.from("daily_challenges").select("slug, day_index, title, prompt, required_trait_slug, bonus_sparks, sponsor_name, sponsor_url").eq("is_active", true).order("day_index"),
    supabase.from("leaderboard_players").select("id, display_name, handle, points, weekly_points, streak_days, rank_title").eq("is_preview", false).order("weekly_points", { ascending: false }).limit(100),
    supabase.from("seasons").select("id, slug, name, status, description, starts_at, ends_at").order("starts_at", { ascending: false }),
    supabase.from("season_snapshots").select("season_id, display_name, handle, points, rank, captured_at").order("captured_at", { ascending: false }).order("rank").limit(100),
    supabase.from("shop_items").select("slug, name, description, category, stars_price, badge, is_nft").eq("is_active", true).order("sort_order"),
    supabase.from("community_renders").select("render_id, display_name, handle, caption, rarity, vote_count, created_at").order("vote_count", { ascending: false }).limit(12),
    supabase.from("reward_wallets").select("id, label, wallet_address, status, putya_balance, public_note").limit(1).maybeSingle(),
  ]);
  const firstError = challenges.error ?? players.error ?? seasons.error ?? snapshots.error ?? shopItems.error ?? community.error ?? rewardWallet.error;
  if (firstError) throw new Error(`Club data unavailable: ${firstError.message}`);
  const wallet = rewardWallet.data;
  const topups = wallet ? await supabase.from("reward_wallet_topups").select("id, tx_hash, asset, amount, source, public_note, occurred_at").eq("wallet_id", wallet.id).order("occurred_at", { ascending: false }).limit(200) : { data: [], error: null };
  if (topups.error) throw new Error("Reward wallet receipts are unavailable.");
  let liveTonBalance: string | null = null;
  if (wallet?.wallet_address) {
    try {
      const response = await fetch(`https://toncenter.com/api/v2/getAddressBalance?address=${encodeURIComponent(wallet.wallet_address)}`);
      const body = await response.json() as { ok?: boolean; result?: string };
      if (response.ok && body.ok && body.result) liveTonBalance = (Number(body.result) / 1e9).toFixed(4);
    } catch { liveTonBalance = null; }
  }
  return {
    challenges: (challenges.data ?? []).map((row) => ({ slug: row.slug, dayIndex: row.day_index, title: row.title, prompt: row.prompt, requiredTraitSlug: row.required_trait_slug, bonusSparks: row.bonus_sparks, sponsorName: row.sponsor_name, sponsorUrl: row.sponsor_url })),
    players: (players.data ?? []).map((row) => ({ id: row.id, displayName: row.display_name, handle: row.handle, points: row.points, weeklyPoints: row.weekly_points, streakDays: row.streak_days, rankTitle: row.rank_title })),
    seasons: (seasons.data ?? []).map((row) => ({ id: row.id, slug: row.slug, name: row.name, status: row.status, description: row.description, startsAt: row.starts_at, endsAt: row.ends_at })),
    seasonSnapshots: (snapshots.data ?? []).map((row) => ({ seasonId: row.season_id, displayName: row.display_name, handle: row.handle, points: row.points, rank: row.rank, capturedAt: row.captured_at })),
    shopItems: (shopItems.data ?? []).map((row) => ({ slug: row.slug, name: row.name, description: row.description, category: row.category, starsPrice: row.stars_price, badge: row.badge, isNft: row.is_nft })),
    community: (community.data ?? []).map((row) => ({ id: row.render_id, displayName: row.display_name, handle: row.handle, caption: row.caption, rarity: row.rarity as "common" | "rare" | "legendary", voteCount: row.vote_count, createdAt: row.created_at })),
    rewardWallet: wallet ? { id: wallet.id, label: wallet.label, address: wallet.wallet_address, status: wallet.status, putyaBalance: String(wallet.putya_balance ?? 0), liveTonBalance, publicNote: wallet.public_note } : null,
    rewardTopups: (topups.data ?? []).map((row) => ({ id: row.id, txHash: row.tx_hash, asset: row.asset, amount: String(row.amount), source: row.source, note: row.public_note, occurredAt: row.occurred_at })),
  };
});

const invoiceInput = z.object({
  initData: z.string().min(1).max(8192),
  itemSlug: z.string().regex(/^[a-z0-9-]+$/).max(80).optional(),
  packSlug: z.string().regex(/^[a-z0-9-]+$/).max(80).optional(),
}).refine((value) => Boolean(value.itemSlug) !== Boolean(value.packSlug), { message: "Choose one item or Spark pack." });

export const createStarsInvoice = createServerFn({ method: "POST" })
  .inputValidator((input) => invoiceInput.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    let title: string; let description: string; let stars: number; let kind: "spark_pack" | "shop_item"; let reference: string; let sparks = 0;
    if (data.packSlug) {
      const pack = getSparkPack(data.packSlug);
      if (!pack) throw new Error("This Spark pack is unavailable.");
      title = `${pack.sparks} Putya Sparks`; description = `${pack.sparks} AI forge Sparks for your verified Putya's Club account.`; stars = pack.stars; kind = "spark_pack"; reference = pack.slug; sparks = pack.sparks;
    } else {
      const supabase = createPublicClient();
      const { data: item, error } = await supabase.from("shop_items").select("slug, name, description, stars_price").eq("slug", data.itemSlug!).eq("is_active", true).single();
      if (error || !item) throw new Error("This glam item is no longer available.");
      title = item.name; description = item.description; stars = item.stars_price; kind = "shop_item"; reference = item.slug;
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: purchase, error: purchaseError } = await supabaseAdmin.from("stars_purchases").insert({ account_id: account.id, kind, reference, stars_amount: stars, spark_amount: sparks }).select("id").single();
    if (purchaseError || !purchase) throw new Error("Checkout could not be prepared. Please try again.");
    try {
      const invoiceUrl = await telegramCall<string>("createInvoiceLink", { title: title.slice(0, 32), description: description.slice(0, 255), payload: purchase.id, provider_token: "", currency: "XTR", prices: [{ label: title.slice(0, 32), amount: stars }] });
      return { invoiceUrl };
    } catch (error) {
      await supabaseAdmin.from("stars_purchases").update({ status: "failed" }).eq("id", purchase.id);
      throw error;
    }
  });
