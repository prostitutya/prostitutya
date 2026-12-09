import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { verifiedAccount } from "./identity.server";
import { getAccountSnapshot } from "./account.server";

const identity = z.object({ initData: z.string().min(1).max(8192) });

export const claimDailyQuest = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.extend({ renderId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("claim_daily_quest", { p_account: account.id, p_render: data.renderId });
    if (error) throw new Error(error.message.includes("required quest part") ? error.message : "Today's quest could not be claimed. Use a new render with the highlighted part.");
    return { snapshot: await getAccountSnapshot(account.id), result };
  });

export const openStreakChest = createServerFn({ method: "POST" })
  .inputValidator((input) => identity.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("open_streak_chest", { p_account: account.id });
    if (error) throw new Error("Your streak chest cannot open yet. Check in today and try again.");
    return { snapshot: await getAccountSnapshot(account.id), result };
  });
