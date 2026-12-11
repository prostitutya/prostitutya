import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { buildInlinePutyaResults, filterInlinePutyas } from "@/lib/inline-share";
import { telegramCall } from "@/lib/telegram.server";

function expectedSecret(connectionKey: string) {
  return createHash("sha256").update(`telegram-webhook:${connectionKey}`).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left); const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

const updateSchema = z.object({
  inline_query: z.object({ id: z.string(), query: z.string().max(256), from: z.object({ id: z.number() }) }).optional(),
  pre_checkout_query: z.object({ id: z.string(), invoice_payload: z.string(), currency: z.string(), total_amount: z.number().int() }).optional(),
  message: z.object({ successful_payment: z.object({
    invoice_payload: z.string(), currency: z.string(), total_amount: z.number().int(),
    telegram_payment_charge_id: z.string(), provider_payment_charge_id: z.string().default(""),
  }).optional() }).optional(),
}).passthrough();

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const connectionKey = process.env["TELEGRAM_API_KEY"]!;
        const lovableKey = process.env["LOVABLE_API_KEY"]!;
        if (!connectionKey || !lovableKey) return Response.json({ error: "Checkout is not configured" }, { status: 500 });
        if (!safeEqual(request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "", expectedSecret(connectionKey))) return new Response("Unauthorized", { status: 401 });
        const update = updateSchema.parse(await request.json());
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        if (update.inline_query) {
          const { data: shared, error } = await supabaseAdmin.from("community_renders").select("render_id, account_id, display_name, caption, rarity").order("created_at", { ascending: false }).limit(30);
          if (error) return Response.json({ error: "Putya inline gallery is unavailable" }, { status: 500 });
          const filtered = filterInlinePutyas((shared ?? []).map((render) => ({ ...render, renderId: render.render_id, displayName: render.display_name })), update.inline_query.query).slice(0, 10);
          const accountIds = filtered.map((render) => render.account_id);
          const { data: owners } = accountIds.length ? await supabaseAdmin.from("club_accounts").select("id, referral_code").in("id", accountIds) : { data: [] };
          const referrals = new Map((owners ?? []).map((owner) => [owner.id, owner.referral_code]));
          const results = buildInlinePutyaResults(filtered.flatMap((render) => {
            const referralCode = referrals.get(render.account_id);
            return referralCode ? [{ renderId: render.render_id, displayName: render.display_name, caption: render.caption, rarity: render.rarity, referralCode }] : [];
          }), new URL(request.url).origin);
          await telegramCall("answerInlineQuery", { inline_query_id: update.inline_query.id, results, cache_time: 15, is_personal: true });
          return Response.json({ ok: true });
        }

        if (update.pre_checkout_query) {
          const query = update.pre_checkout_query;
          let approved = false;
          if (query.currency === "XTR" && z.string().uuid().safeParse(query.invoice_payload).success) {
            const { data: purchase } = await supabaseAdmin.from("stars_purchases").select("id").eq("id", query.invoice_payload).eq("status", "pending").eq("stars_amount", query.total_amount).single();
            approved = Boolean(purchase);
          }
          await telegramCall("answerPreCheckoutQuery", approved ? { pre_checkout_query_id: query.id, ok: true } : { pre_checkout_query_id: query.id, ok: false, error_message: "This Putya's Club invoice is no longer valid." });
          return Response.json({ ok: true });
        }

        const payment = update.message?.successful_payment;
        if (payment) {
          if (payment.currency !== "XTR" || !z.string().uuid().safeParse(payment.invoice_payload).success) return Response.json({ error: "Invalid payment" }, { status: 400 });
          const { data: fulfilled, error } = await supabaseAdmin.rpc("fulfill_stars_purchase", {
            p_purchase: payment.invoice_payload,
            p_telegram_charge: payment.telegram_payment_charge_id,
            p_provider_charge: payment.provider_payment_charge_id,
            p_amount: payment.total_amount,
          });
          if (error || !fulfilled) return Response.json({ error: "Payment could not be fulfilled" }, { status: 500 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
