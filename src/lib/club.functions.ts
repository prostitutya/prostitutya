import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { verifiedAccount } from "./identity.server";
import { getSparkPack } from "./sparks";

function createPublicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export type ClubData = {
  challenges: Array<{ slug: string; dayIndex: number; title: string; prompt: string; sponsorName: string | null; sponsorUrl: string | null }>;
  players: Array<{ id: string; displayName: string; handle: string; points: number; weeklyPoints: number; streakDays: number; rankTitle: string }>;
  seasons: Array<{ slug: string; name: string; status: string; description: string; startsAt: string | null }>;
  shopItems: Array<{ slug: string; name: string; description: string; category: string; starsPrice: number; badge: string | null; isNft: boolean }>;
  community: Array<{ id: string; displayName: string; handle: string; caption: string; rarity: "common" | "rare" | "legendary"; voteCount: number; createdAt: string }>;
  rewardWallet: { label: string; address: string | null; status: string; putyaBalance: string; publicNote: string } | null;
};

export const getClubData = createServerFn({ method: "GET" }).handler(async (): Promise<ClubData> => {
  const supabase = createPublicClient();
  const [challenges, players, seasons, shopItems, community, rewardWallet] = await Promise.all([
    supabase.from("daily_challenges").select("slug, day_index, title, prompt, sponsor_name, sponsor_url").eq("is_active", true).order("day_index"),
    supabase.from("leaderboard_players").select("id, display_name, handle, points, weekly_points, streak_days, rank_title").eq("is_preview", false).order("weekly_points", { ascending: false }).limit(100),
    supabase.from("seasons").select("slug, name, status, description, starts_at").order("starts_at", { ascending: false }),
    supabase.from("shop_items").select("slug, name, description, category, stars_price, badge, is_nft").eq("is_active", true).order("sort_order"),
    supabase.from("community_renders").select("render_id, display_name, handle, caption, rarity, vote_count, created_at").order("vote_count", { ascending: false }).limit(12),
    supabase.from("reward_wallets").select("label, wallet_address, status, putya_balance, public_note").limit(1).maybeSingle(),
  ]);
  const firstError = challenges.error ?? players.error ?? seasons.error ?? shopItems.error ?? community.error ?? rewardWallet.error;
  if (firstError) throw new Error(`Club data unavailable: ${firstError.message}`);
  return {
    challenges: (challenges.data ?? []).map((row) => ({ slug: row.slug, dayIndex: row.day_index, title: row.title, prompt: row.prompt, sponsorName: row.sponsor_name, sponsorUrl: row.sponsor_url })),
    players: (players.data ?? []).map((row) => ({ id: row.id, displayName: row.display_name, handle: row.handle, points: row.points, weeklyPoints: row.weekly_points, streakDays: row.streak_days, rankTitle: row.rank_title })),
    seasons: (seasons.data ?? []).map((row) => ({ slug: row.slug, name: row.name, status: row.status, description: row.description, startsAt: row.starts_at })),
    shopItems: (shopItems.data ?? []).map((row) => ({ slug: row.slug, name: row.name, description: row.description, category: row.category, starsPrice: row.stars_price, badge: row.badge, isNft: row.is_nft })),
    community: (community.data ?? []).map((row) => ({ id: row.render_id, displayName: row.display_name, handle: row.handle, caption: row.caption, rarity: row.rarity as "common" | "rare" | "legendary", voteCount: row.vote_count, createdAt: row.created_at })),
    rewardWallet: rewardWallet.data ? { label: rewardWallet.data.label, address: rewardWallet.data.wallet_address, status: rewardWallet.data.status, putyaBalance: String(rewardWallet.data.putya_balance ?? 0), publicNote: rewardWallet.data.public_note } : null,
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
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const telegramKey = process.env["TELEGRAM_API_KEY"];
    if (!lovableKey || !telegramKey) throw new Error("Telegram Stars checkout is not configured yet.");
    const response = await fetch("https://connector-gateway.lovable.dev/telegram/createInvoiceLink", {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": telegramKey, "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.slice(0, 32), description: description.slice(0, 255), payload: purchase.id, provider_token: "", currency: "XTR", prices: [{ label: title.slice(0, 32), amount: stars }] }),
    });
    const responseBody = await response.text();
    if (!response.ok) {
      console.error(`Telegram invoice failed [${response.status}]: ${responseBody}`);
      await supabaseAdmin.from("stars_purchases").update({ status: "failed" }).eq("id", purchase.id);
      throw new Error(`Telegram could not open checkout [${response.status}]. Please try again.`);
    }
    const result = JSON.parse(responseBody) as { ok?: boolean; result?: string; description?: string };
    if (!result.ok || !result.result) {
      console.error(`Telegram invoice rejected: ${responseBody}`);
      await supabaseAdmin.from("stars_purchases").update({ status: "failed" }).eq("id", purchase.id);
      throw new Error(result.description ?? "Telegram could not create this Stars invoice.");
    }
    return { invoiceUrl: result.result };
  });
