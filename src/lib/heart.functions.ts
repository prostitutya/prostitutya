import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { HEART_ADDRESS, HEART_RAW_ADDRESS, ZERO_ADDRESS, heartSwapInput, numericMetric, settlementState, type HeartData } from "./heart";

export const getHeartData = createServerFn({ method: "GET" }).handler(async (): Promise<HeartData> => {
  const { heartFetch } = await import("./heart.server");
  const urls = [
    `https://tokens.swap.coffee/api/v3/jettons/${HEART_RAW_ADDRESS}?refresh_price=false`,
    `https://tonapi.io/v2/jettons/${HEART_ADDRESS}`,
    `https://tonapi.io/v2/jettons/${HEART_ADDRESS}/holders?limit=100`,
    `https://tonapi.io/v2/rates/chart?token=${HEART_ADDRESS}&currency=usd&points_count=96`,
    `https://api.dexscreener.com/token-pairs/v1/ton/${HEART_ADDRESS}`,
  ];
  const results = await Promise.allSettled(urls.map((url) => heartFetch(url)));
  const object = z.record(z.string(), z.unknown());
  function row(index: number) { const r = results[index]; return r?.status === "fulfilled" ? object.safeParse(r.value).data ?? {} : {}; }
  const token = row(0), metadata = row(1), holders = row(2), chart = row(3);
  const stats = object.safeParse(token["market_stats"]).data ?? {};
  const holderRows = z.array(object).safeParse(holders["addresses"]).data ?? [];
  const zero = holderRows.find((h) => object.safeParse(h["owner"]).data?.["address"] === ZERO_ADDRESS);
  const points = z.array(z.tuple([z.number(), z.number()])).safeParse(chart["points"]).data ?? [];
  const pairResult = results[4];
  const pairs = pairResult?.status === "fulfilled" ? z.array(object).safeParse(pairResult.value).data ?? [] : [];
  return {
    fetchedAt: new Date().toISOString(), errors: results.flatMap((r, i) => r.status === "rejected" ? [`${["Market stats", "Contract metadata", "Zero-address balance", "Price chart", "Pool activity"][i]} unavailable`] : []),
    price: numericMetric(stats["price_usd"]), change24h: numericMetric(stats["price_change_24h"]), liquidity: numericMetric(stats["tvl_usd"]),
    volume: numericMetric(stats["volume_usd_24h"]), buyVolume: numericMetric(stats["volume_buy_usd_24h"]), sellVolume: numericMetric(stats["volume_sell_usd_24h"]),
    fdv: numericMetric(stats["fdmc"]), marketCap: numericMetric(stats["mcap"]), holders: numericMetric(metadata["holders_count"] ?? stats["holders_count"]),
    supply: typeof metadata["total_supply"] === "string" ? metadata["total_supply"] : null,
    zeroBalance: typeof zero?.["balance"] === "string" ? zero["balance"] : null, zeroWallet: typeof zero?.["address"] === "string" ? zero["address"] : null,
    verification: typeof token["verification"] === "string" ? token["verification"] : null,
    chart: points.map(([time, price]) => ({ time: time * 1000, price })).sort((a, b) => a.time - b.time),
    pools: pairs.flatMap((pair) => {
      if (typeof pair["pairAddress"] !== "string" || typeof pair["dexId"] !== "string") return [];
      const liquidity = object.safeParse(pair["liquidity"]).data ?? {};
      const txns = object.safeParse(object.safeParse(pair["txns"]).data?.["h24"]).data ?? {};
      return [{ address: pair["pairAddress"], dex: pair["dexId"], liquidity: numericMetric(liquidity["usd"]), buys: numericMetric(txns["buys"]), sells: numericMetric(txns["sells"]) }];
    }),
  };
});

export const quoteHeartSwap = createServerFn({ method: "POST" }).inputValidator((input) => heartSwapInput.parse(input)).handler(async ({ data }) => {
  const { buildHeartQuote } = await import("./heart.server");
  return buildHeartQuote(data);
});
const prepareInput = z.object({ initData: z.string().min(1).max(8192), address: z.string().max(100), ticket: z.string().min(1).max(100_000) });
export const prepareHeartSwap = createServerFn({ method: "POST" }).inputValidator((input) => prepareInput.parse(input)).handler(async ({ data }) => {
  const { verifiedAccount } = await import("./identity.server");
  const { canonicalAddress, readQuoteTicket, heartFetch } = await import("./heart.server");
  const account = await verifiedAccount(data.initData, process.env["TELEGRAM_BOT_TOKEN"] ?? "");
  if (!account.ton_address || canonicalAddress(account.ton_address) !== canonicalAddress(data.address)) throw new Error("Connect the TON wallet verified for your club account.");
  const packet = readQuoteTicket(data.ticket);
  const result = z.object({ route_id: z.number().int(), transactions: z.array(z.object({ address: z.string(), value: z.string().regex(/^\d+$/), cell: z.string(), stateInit: z.string().optional() })).min(1).max(4) }).parse(await heartFetch("https://backend.swap.coffee/v2/route/transactions", { sender_address: data.address, paths: packet.route.paths, slippage: packet.slippage, dynamic_slippage: false }));
  const messages = result.transactions.map((tx) => ({ address: tx.address, amount: tx.value, payload: tx.cell, ...(tx.stateInit ? { stateInit: tx.stateInit } : {}) }));
  // Every outgoing message is from the signed provider route, never client-supplied paths.
  const balance = z.object({ balance: z.number() }).parse(await heartFetch(`https://tonapi.io/v2/accounts/${encodeURIComponent(data.address)}`));
  const required = messages.reduce((total, m) => total + BigInt(m.amount), 0n);
  if (BigInt(Math.floor(balance.balance)) < required) throw new Error("Your wallet needs more native coins for this amount and transaction gas.");
  if (Date.now() >= packet.expiresAt) throw new Error("Quote expired while preparing. Refresh the quote.");
  return { routeId: result.route_id, messages, validUntil: Math.floor(packet.expiresAt / 1000), totalDebit: required.toString() };
});

export const getHeartWalletBalance = createServerFn({ method: "GET" }).inputValidator((input) => z.object({ address: z.string().max(100) }).parse(input)).handler(async ({ data }) => {
  const { canonicalAddress, heartFetch } = await import("./heart.server");
  const address = canonicalAddress(data.address);
  const result = z.object({ balance: z.number().nonnegative() }).parse(await heartFetch(`https://tonapi.io/v2/accounts/${address}`));
  return { balance: result.balance / 1e9 };
});
export const getHeartSwapResult = createServerFn({ method: "GET" }).inputValidator((input) => z.object({ routeId: z.number().int().positive() }).parse(input)).handler(async ({ data }) => {
  const { heartFetch } = await import("./heart.server");
  const result = z.object({ terminal: z.boolean(), splits: z.array(z.object({ status: z.string(), paid: z.boolean() })) }).parse(await heartFetch(`https://backend.swap.coffee/v2/route/result?route_id=${data.routeId}`));
  return { state: settlementState(result), terminal: result.terminal };
});