import { createHmac, timingSafeEqual } from "node:crypto";
import { Address } from "@ton/core";
import { z } from "zod";
import { HEART_ADDRESS, HEART_RAW_ADDRESS, QUOTE_LIFETIME_MS, heartSwapInput, minimumReceived, quoteExpired, type HeartQuote } from "./heart";

export async function heartFetch(url: string, body?: unknown): Promise<unknown> {
  const response = await fetch(url, {
    ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`Heart data provider failed [${response.status}]: ${text}`);
    throw new Error(`Heart data provider failed [${response.status}]: ${text.slice(0, 500)}`);
  }
  return response.json();
}

export function canonicalAddress(value: string) { return Address.parse(value).toRawString(); }
const tokenSchema = z.object({ address: z.object({ blockchain: z.literal("ton"), address: z.string() }), metadata: z.object({ symbol: z.string() }).passthrough() }).passthrough();
export const routeSchema = z.object({
  input_token: tokenSchema, output_token: tokenSchema,
  input_amount: z.number().positive(), output_amount: z.number().positive(),
  recommended_gas: z.number().nonnegative(), price_impact: z.number().finite(),
  input_usd: z.number().nonnegative(), output_usd: z.number().nonnegative(),
  partner_commission_ton: z.number().nonnegative().optional(), mev_protection_fee: z.number().nonnegative().optional(),
  paths: z.array(z.object({ blockchain: z.literal("ton"), dex: z.string(), pool_address: z.string() }).passthrough()).min(1).max(20),
}).passthrough();
export function verifyPinnedRoute(route: z.infer<typeof routeSchema>, amount: number) {
  if (route.input_token.address.address !== "native" || canonicalAddress(route.output_token.address.address) !== HEART_RAW_ADDRESS || Math.abs(route.input_amount - amount) > 1e-9) throw new Error("The quote does not match the requested Heart swap.");
}
function signingKey() {
  const key = process.env["TELEGRAM_API_KEY"];
  if (!key) throw new Error("Heart swap signing is unavailable.");
  return key;
}
function signature(payload: string) { return createHmac("sha256", signingKey()).update(`heart-quote-v1:${payload}`).digest(); }
export async function buildHeartQuote(input: z.infer<typeof heartSwapInput>): Promise<HeartQuote> {
  const data = heartSwapInput.parse(input);
  const route = routeSchema.parse(await heartFetch("https://backend.swap.coffee/v1/route", {
    input_token: { blockchain: "ton", address: "native" }, output_token: { blockchain: "ton", address: HEART_ADDRESS }, input_amount: data.amount, max_splits: 4,
  }));
  verifyPinnedRoute(route, data.amount);
  const expiresAt = Date.now() + QUOTE_LIFETIME_MS;
  const payload = Buffer.from(JSON.stringify({ route, amount: data.amount, slippage: data.slippage, expiresAt })).toString("base64url");
  return {
    amount: data.amount, slippage: data.slippage, output: route.output_amount, minimum: minimumReceived(route.output_amount, data.slippage),
    gas: route.recommended_gas, priceImpact: Math.abs(route.price_impact), nativeSymbol: route.input_token.metadata.symbol,
    inputUsd: route.input_usd, outputUsd: route.output_usd, providerFees: (route.partner_commission_ton ?? 0) + (route.mev_protection_fee ?? 0),
    route: [...new Set(route.paths.map((p) => p.dex))], expiresAt, ticket: `${payload}.${signature(payload).toString("base64url")}`,
  };
}
export function readQuoteTicket(ticket: string) {
  const [payload, hash, extra] = ticket.split(".");
  if (!payload || !hash || extra) throw new Error("Invalid Heart quote.");
  const received = Buffer.from(hash, "base64url");
  const expected = signature(payload);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) throw new Error("Heart quote could not be verified.");
  const packet = z.object({ route: routeSchema, amount: heartSwapInput.shape.amount, slippage: heartSwapInput.shape.slippage, expiresAt: z.number().finite() }).parse(JSON.parse(Buffer.from(payload, "base64url").toString()));
  if (quoteExpired(packet.expiresAt)) throw new Error("Quote expired. Get a fresh quote before swapping.");
  verifyPinnedRoute(packet.route, packet.amount);
  return packet;
}