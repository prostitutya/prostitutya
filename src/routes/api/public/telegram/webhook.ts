import { createFileRoute } from "@tanstack/react-router";
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

function expectedSecret(connectionKey: string) {
  return createHash("sha256").update(`telegram-webhook:${connectionKey}`).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left); const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

const updateSchema = z.object({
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

        async function telegramCall(method: string, body: object) {
          const response = await fetch(`https://connector-gateway.lovable.dev/telegram/${method}`, {
            method: "POST",
            headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          const responseBody = await response.text();
          if (!response.ok) {
            console.error(`Telegram ${method} failed [${response.status}]: ${responseBody}`);
            throw new Error("Telegram checkout confirmation failed.");
          }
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
