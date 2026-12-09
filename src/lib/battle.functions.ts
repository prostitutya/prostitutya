import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createPublicClient } from "./public-server";
import { verifiedAccount } from "./identity.server";
import { getAccountSnapshot } from "./account.server";
import { utcDayKey } from "./points";

const optionalIdentity = z.object({ initData: z.string().max(8192).nullable() });
const identity = z.object({ initData: z.string().min(1).max(8192) });

type EntryRow = { id: string; day: string; account_id: string; render_id: string; seed: number; wins: number; votes_received: number; eliminated: boolean; created_at: string };
type CommunityRow = { render_id: string; display_name: string; handle: string; caption: string; rarity: string };

function entryView(entry: EntryRow, community: Map<string, CommunityRow>) {
  const render = community.get(entry.render_id);
  return {
    id: entry.id, day: entry.day, accountId: entry.account_id, renderId: entry.render_id,
    displayName: render?.display_name ?? "Club Putya", handle: render?.handle ?? "",
    caption: render?.caption ?? "", rarity: (render?.rarity ?? "common") as "common" | "rare" | "legendary",
    imageUrl: `/api/public/render/${entry.render_id}`, wins: entry.wins, votesReceived: entry.votes_received, eliminated: entry.eliminated,
  };
}

export const getBattleArena = createServerFn({ method: "POST" })
  .inputValidator((input) => optionalIdentity.parse(input))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const today = utcDayKey();
    const { data: entries, error: entriesError } = await supabase.from("battle_entries").select("*").eq("day", today).order("wins", { ascending: false }).order("votes_received", { ascending: false }).limit(100);
    if (entriesError) throw new Error("The battle bracket could not be loaded.");
    const renderIds = (entries ?? []).map((entry) => entry.render_id);
    const { data: shared } = renderIds.length ? await supabase.from("community_renders").select("render_id, display_name, handle, caption, rarity").in("render_id", renderIds) : { data: [] };
    const community = new Map((shared ?? []).map((render) => [render.render_id, render]));
    let accountId: string | null = null;
    let matchId: string | null = null;
    if (data.initData) {
      const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
      accountId = account.id;
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: nextMatch, error: matchError } = await supabaseAdmin.rpc("get_next_battle_match", { p_account: account.id });
      if (matchError) throw new Error("Your next battle could not be prepared.");
      matchId = nextMatch;
    }
    const { data: matches, error: matchesError } = await supabase.from("battle_matches").select("*").eq("day", today).order("round", { ascending: false }).order("position").limit(100);
    if (matchesError) throw new Error("The live bracket could not be loaded.");
    const views = (entries ?? []).map((entry) => entryView(entry, community));
    const viewById = new Map(views.map((entry) => [entry.id, entry]));
    const matchRow = matches?.find((match) => match.id === matchId);
    const match = matchRow ? {
      id: matchRow.id, round: matchRow.round, voteCount: matchRow.vote_count, targetVotes: matchRow.target_votes,
      left: viewById.get(matchRow.left_entry_id) ?? null,
      right: matchRow.right_entry_id ? viewById.get(matchRow.right_entry_id) ?? null : null,
    } : null;
    return {
      day: today,
      entries: views,
      ownEntryId: views.find((entry) => entry.accountId === accountId)?.id ?? null,
      match,
      rounds: [...new Set((matches ?? []).map((row) => row.round))].sort((a, b) => b - a),
      completedMatches: (matches ?? []).filter((row) => row.status === "complete").length,
    };
  });

export const enterDailyBattle = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.extend({ renderId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: entryId, error } = await supabaseAdmin.rpc("enter_daily_battle", { p_account: account.id, p_render: data.renderId });
    if (error) throw new Error("Choose a completed Putya that is shared with the club.");
    return { entryId, snapshot: await getAccountSnapshot(account.id) };
  });

export const castBattleVote = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.extend({ matchId: z.string().uuid(), choiceEntryId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("cast_battle_vote", { p_account: account.id, p_match: data.matchId, p_choice: data.choiceEntryId });
    if (error) throw new Error(error.message.includes("own match") ? "You cannot vote in your own match." : error.message.includes("already voted") ? "Your vote is already counted in this match." : "This battle match is no longer open.");
    return { result, snapshot: await getAccountSnapshot(account.id) };
  });
