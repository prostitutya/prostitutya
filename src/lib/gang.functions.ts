import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createPublicClient } from "./public-server";
import { verifiedAccount } from "./identity.server";

const optionalIdentity = z.object({ initData: z.string().max(8192).nullable() });
const identity = z.object({ initData: z.string().min(1).max(8192) });

export const getPutyaGangs = createServerFn({ method: "POST" })
  .inputValidator((input) => optionalIdentity.parse(input))
  .handler(async ({ data }) => {
    const supabase = createPublicClient();
    const [gangsResult, membersResult, playersResult] = await Promise.all([
      supabase.from("gangs").select("*").order("points", { ascending: false }).limit(100),
      supabase.from("gang_members").select("*").order("joined_at").limit(2000),
      supabase.from("leaderboard_players").select("id, display_name, handle").eq("is_preview", false).limit(1000),
    ]);
    const firstError = gangsResult.error ?? membersResult.error ?? playersResult.error;
    if (firstError) throw new Error("Putya Gangs could not be loaded.");
    const players = new Map((playersResult.data ?? []).map((player) => [player.id, player]));
    let accountId: string | null = null;
    if (data.initData) accountId = (await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "")).id;
    return {
      accountId,
      gangs: (gangsResult.data ?? []).map((gang) => ({
        id: gang.id, name: gang.name, tag: gang.tag, motto: gang.motto, inviteCode: gang.invite_code,
        ownerAccountId: gang.owner_account_id, points: gang.points, memberCount: gang.member_count,
        members: (membersResult.data ?? []).filter((member) => member.gang_id === gang.id).map((member) => ({
          accountId: member.account_id,
          displayName: players.get(member.account_id)?.display_name ?? "Club Putya",
          handle: players.get(member.account_id)?.handle ?? "CLUB MEMBER",
        })),
      })),
      myGangId: (membersResult.data ?? []).find((member) => member.account_id === accountId)?.gang_id ?? null,
    };
  });

export const createPutyaGang = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.extend({ name: z.string().trim().min(2).max(24), tag: z.string().trim().regex(/^[a-zA-Z0-9]{2,5}$/), motto: z.string().trim().max(80) }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: gang, error } = await supabaseAdmin.rpc("create_putya_gang", { p_account: account.id, p_name: data.name, p_tag: data.tag, p_motto: data.motto });
    if (error) throw new Error(error.message.includes("duplicate") ? "That gang name or tag is already taken." : error.message);
    return gang;
  });

export const joinPutyaGang = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.extend({ inviteCode: z.string().trim().min(5).max(30) }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: gang, error } = await supabaseAdmin.rpc("join_putya_gang", { p_account: account.id, p_invite_code: data.inviteCode });
    if (error) throw new Error(error.message);
    return gang;
  });

export const leavePutyaGang = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("leave_putya_gang", { p_account: account.id });
    if (error) throw new Error("You could not leave this gang right now.");
    return { left: true };
  });
