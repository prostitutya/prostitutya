import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

function createPublicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export type ClubData = {
  challenges: Array<{
    slug: string;
    dayIndex: number;
    title: string;
    prompt: string;
    sponsorName: string | null;
    sponsorUrl: string | null;
  }>;
  players: Array<{
    id: string;
    displayName: string;
    handle: string;
    points: number;
    weeklyPoints: number;
    streakDays: number;
    rankTitle: string;
  }>;
  seasons: Array<{
    slug: string;
    name: string;
    status: string;
    description: string;
    startsAt: string | null;
  }>;
  shopItems: Array<{
    slug: string;
    name: string;
    description: string;
    category: string;
    starsPrice: number;
    badge: string | null;
    isNft: boolean;
  }>;
  rewardWallet: {
    label: string;
    address: string | null;
    status: string;
    putyaBalance: string;
    publicNote: string;
  } | null;
};

export const getClubData = createServerFn({ method: "GET" }).handler(async (): Promise<ClubData> => {
  const supabase = createPublicClient();
  const [challenges, players, seasons, shopItems, rewardWallet] = await Promise.all([
    supabase.from("daily_challenges").select("slug, day_index, title, prompt, sponsor_name, sponsor_url").eq("is_active", true).order("day_index"),
    supabase.from("leaderboard_players").select("id, display_name, handle, points, weekly_points, streak_days, rank_title").order("weekly_points", { ascending: false }),
    supabase.from("seasons").select("slug, name, status, description, starts_at").order("starts_at", { ascending: false }),
    supabase.from("shop_items").select("slug, name, description, category, stars_price, badge, is_nft").eq("is_active", true).order("sort_order"),
    supabase.from("reward_wallets").select("label, wallet_address, status, putya_balance, public_note").limit(1).maybeSingle(),
  ]);

  const firstError = challenges.error ?? players.error ?? seasons.error ?? shopItems.error ?? rewardWallet.error;
  if (firstError) throw new Error(`Club data unavailable: ${firstError.message}`);

  return {
    challenges: (challenges.data ?? []).map((row) => ({
      slug: row.slug,
      dayIndex: row.day_index,
      title: row.title,
      prompt: row.prompt,
      sponsorName: row.sponsor_name,
      sponsorUrl: row.sponsor_url,
    })),
    players: (players.data ?? []).map((row) => ({
      id: row.id,
      displayName: row.display_name,
      handle: row.handle,
      points: row.points,
      weeklyPoints: row.weekly_points,
      streakDays: row.streak_days,
      rankTitle: row.rank_title,
    })),
    seasons: (seasons.data ?? []).map((row) => ({
      slug: row.slug,
      name: row.name,
      status: row.status,
      description: row.description,
      startsAt: row.starts_at,
    })),
    shopItems: (shopItems.data ?? []).map((row) => ({
      slug: row.slug,
      name: row.name,
      description: row.description,
      category: row.category,
      starsPrice: row.stars_price,
      badge: row.badge,
      isNft: row.is_nft,
    })),
    rewardWallet: rewardWallet.data
      ? {
          label: rewardWallet.data.label,
          address: rewardWallet.data.wallet_address,
          status: rewardWallet.data.status,
          putyaBalance: String(rewardWallet.data.putya_balance ?? 0),
          publicNote: rewardWallet.data.public_note,
        }
      : null,
  };
});

export const createStarsInvoice = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ itemSlug: z.string().regex(/^[a-z0-9-]+$/).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const { data: item, error } = await supabase
      .from("shop_items")
      .select("slug, name, description, stars_price")
      .eq("slug", data.itemSlug)
      .eq("is_active", true)
      .single();

    if (error || !item) throw new Error("This glam item is no longer available.");

    const lovableKey = process.env["LOVABLE_API_KEY"];
    const telegramKey = process.env["TELEGRAM_API_KEY"];
    if (!lovableKey || !telegramKey) throw new Error("Telegram Stars checkout is not configured yet.");

    const response = await fetch("https://connector-gateway.lovable.dev/telegram/createInvoiceLink", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": telegramKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: item.name.slice(0, 32),
        description: item.description.slice(0, 255),
        payload: JSON.stringify({ item: item.slug, created: Date.now() }).slice(0, 128),
        provider_token: "",
        currency: "XTR",
        prices: [{ label: item.name.slice(0, 32), amount: item.stars_price }],
      }),
    });

    const responseBody = await response.text();
    if (!response.ok) {
      console.error(`Telegram invoice failed [${response.status}]: ${responseBody}`);
      throw new Error(`Telegram could not open checkout [${response.status}]. Please try again.`);
    }

    const result = JSON.parse(responseBody) as { ok?: boolean; result?: string; description?: string };
    if (!result.ok || !result.result) {
      console.error(`Telegram invoice rejected: ${responseBody}`);
      throw new Error(result.description ?? "Telegram could not create this Stars invoice.");
    }

    return { invoiceUrl: result.result };
  });
