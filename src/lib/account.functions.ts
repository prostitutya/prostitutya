import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
import putyaArt from "@/assets/putya-original.jpg.asset.json";
import { verifyTelegramInitData, verifiedAccount } from "./identity.server";
import { getAccountSnapshot } from "./account.server";
import { captionSafetyError } from "./forge-rules";
import { verifyTonProof } from "./ton-proof";
import type { TraitRecipe } from "./account";

const telegramInput = z.string().min(1).max(8192);
const identityInput = z.object({ initData: telegramInput });

export const identifyClubAccount = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.extend({ referralCode: z.string().max(40).nullable() }).parse(input))
  .handler(async ({ data }) => {
    const identity = verifyTelegramInitData(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("sync_telegram_account", {
      p_telegram_user_id: identity.id,
      p_display_name: identity.displayName,
      p_handle: identity.username,
      ...(data.referralCode ? { p_referral_code: data.referralCode } : {}),
    });
    if (error) throw new Error("Your club account could not be opened. Please try again.");
    const payload = result as { account?: Tables<"club_accounts">; streakDrop?: unknown };
    if (!payload.account) throw new Error("Your club account could not be opened.");
    await supabaseAdmin.rpc("ensure_daily_quest", { p_account: payload.account.id });
    return { snapshot: await getAccountSnapshot(payload.account.id), streakDrop: payload.streakDrop ?? null };
  });

export const getMyClubAccount = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("ensure_daily_quest", { p_account: account.id });
    return getAccountSnapshot(account.id);
  });

export const completeDailyDrama = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: dropped, error } = await supabaseAdmin.rpc("complete_daily_drama", { p_account: account.id });
    if (error) throw new Error("Daily drama could not be submitted.");
    return { snapshot: await getAccountSnapshot(account.id), awarded: Boolean(dropped), droppedTrait: dropped };
  });

export const recordDailyShare = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: awarded, error } = await supabaseAdmin.rpc("record_daily_share", { p_account: account.id });
    if (error) throw new Error("Your share could not be recorded.");
    return { snapshot: await getAccountSnapshot(account.id), awarded };
  });

export const fusePutyaTrait = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.extend({ traitId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: fused, error } = await supabaseAdmin.rpc("fuse_account_trait", { p_account: account.id, p_trait: data.traitId });
    if (error) throw new Error(error.message.includes("Three duplicate") ? "Collect three copies before fusing this part." : "This part cannot be fused right now.");
    return { snapshot: await getAccountSnapshot(account.id), fusedTrait: fused };
  });

export const voteForPutya = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.extend({ renderId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: awarded, error } = await supabaseAdmin.rpc("vote_for_putya", { p_account: account.id, p_render: data.renderId });
    if (error) throw new Error("Your vote could not be counted.");
    return { snapshot: await getAccountSnapshot(account.id), awarded };
  });

export const setPutyaVisibility = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.extend({ renderId: z.string().uuid(), isPublic: z.boolean() }).parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("set_putya_visibility", { p_account: account.id, p_render: data.renderId, p_public: data.isPublic });
    if (error) throw new Error("This render's club visibility could not be changed.");
    return getAccountSnapshot(account.id);
  });

export const generatePutya = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.extend({
    requestId: z.string().uuid(),
    traitIds: z.array(z.string().uuid()).max(6),
    chaos: z.boolean(),
    caption: z.string().max(42),
  }).refine((value) => value.chaos || value.traitIds.length === 6, { message: "Choose one owned part in every category." }).parse(input))
  .handler(async ({ data }) => {
    const safetyError = captionSafetyError(data.caption);
    if (safetyError) throw new Error(safetyError);
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: begun, error: beginError } = await supabaseAdmin.rpc("begin_putya_forge", {
      p_account: account.id,
      p_request: data.requestId,
      p_trait_ids: data.traitIds,
      p_chaos: data.chaos,
      p_caption: data.caption,
    });
    if (beginError) throw new Error(beginError.message.includes("Not enough") ? "You need 1 Spark. Come back tomorrow or refill with Stars." : beginError.message);
    const render = begun as unknown as Tables<"crafted_putyas">;
    if (render.status === "complete") return { snapshot: await getAccountSnapshot(account.id), renderId: render.id };

    try {
      const referenceResponse = await fetch(new URL(putyaArt.url, getRequest().url), { redirect: "manual" });
      if (!referenceResponse.ok) throw new Error("Original Putya artwork is unavailable.");
      const { generatePutyaPortrait } = await import("./ai-forge.server");
      const result = await generatePutyaPortrait(await referenceResponse.blob(), render.recipe as unknown as TraitRecipe[], render.caption, account.id);
      const imagePath = `${account.id}/${render.request_id}.png`;
      const { error: uploadError } = await supabaseAdmin.storage.from("putya-renders").upload(imagePath, result.image, { contentType: "image/png", upsert: false });
      if (uploadError) throw new Error("The finished portrait could not be saved.");
      const { error: finishError } = await supabaseAdmin.from("crafted_putyas").update({
        status: "complete", image_path: imagePath, prompt: result.prompt, completed_at: new Date().toISOString(), refusal_reason: null,
      }).eq("id", render.id).eq("account_id", account.id).eq("status", "generating");
      if (finishError) throw new Error("The finished portrait could not be added to your gallery.");
      return { snapshot: await getAccountSnapshot(account.id), renderId: render.id };
    } catch (error) {
      const refused = error instanceof Error && error.name === "ForgeRefusalError";
      const safeMessage = refused
        ? error.message
        : "The AI forge missed its cue. Your Spark was returned—please try again.";
      console.error("Putya AI forge failed", error);
      await supabaseAdmin.rpc("fail_putya_forge", { p_account: account.id, p_request: data.requestId, p_reason: safeMessage, p_refused: refused });
      throw new Error(safeMessage);
    }
  });

export const requestWalletChallenge = createServerFn({ method: "POST" })
  .inputValidator((input) => identityInput.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = randomBytes(24).toString("base64url");
    const { error } = await supabaseAdmin.from("wallet_challenges").insert({ payload, account_id: account.id, expires_at: new Date(Date.now() + 600_000).toISOString() });
    if (error) throw new Error("Wallet verification is unavailable right now.");
    return { payload };
  });

const walletInput = identityInput.extend({
  address: z.string().min(10).max(100),
  chain: z.literal("-239"),
  publicKey: z.string().regex(/^[a-f0-9]{64}$/i),
  walletStateInit: z.string().min(10).max(12_000),
  proof: z.object({
    timestamp: z.number().int().positive(),
    domain: z.object({ lengthBytes: z.number().int().nonnegative().max(255), value: z.string().min(1).max(255) }),
    payload: z.string().min(10).max(100),
    signature: z.string().min(10).max(200),
  }),
});

export const linkTonWallet = createServerFn({ method: "POST" })
  .inputValidator((input) => walletInput.parse(input))
  .handler(async ({ data }) => {
    const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: challenge, error: challengeError } = await supabaseAdmin.from("wallet_challenges").select("*")
      .eq("payload", data.proof.payload).eq("account_id", account.id).is("used_at", null).gt("expires_at", new Date().toISOString()).single();
    if (challengeError || !challenge) throw new Error("Wallet challenge expired. Connect again.");
    const host = getRequest().headers.get("host") ?? "";
    const address = await verifyTonProof(data, host);
    const { error: consumeError } = await supabaseAdmin.from("wallet_challenges").update({ used_at: new Date().toISOString() }).eq("payload", challenge.payload).is("used_at", null);
    if (consumeError) throw new Error("Wallet challenge could not be completed.");
    const { error } = await supabaseAdmin.from("club_accounts").update({ ton_address: address, ton_chain: data.chain, updated_at: new Date().toISOString() }).eq("id", account.id);
    if (error) throw new Error("This TON wallet is already linked to another club account.");
    return getAccountSnapshot(account.id);
  });
