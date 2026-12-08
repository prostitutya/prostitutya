import { z } from "zod";

export const HEART_ADDRESS = "EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq";
export const HEART_RAW_ADDRESS = "0:5282afbd8ba68984ed472942ba05caefb9722ce62e20378fc4dabba4438d6042";
export const ZERO_ADDRESS = `0:${"0".repeat(64)}`;
export const QUOTE_LIFETIME_MS = 45_000;
export const heartSwapInput = z.object({
  amount: z.number().finite().positive().refine((n) => Number.isSafeInteger(Math.round(n * 1e9)), "Amount is too large."),
  slippage: z.number().finite().min(0.001).max(0.05),
});

export function quoteExpired(expiresAt: number, now = Date.now()) { return now >= expiresAt; }
export function minimumReceived(output: number, slippage: number) { return output * (1 - slippage); }
export function numericMetric(value: unknown): number | null { return typeof value === "number" && Number.isFinite(value) ? value : null; }
export function classifyHeartReceipt(type: string, verifiedDistributor: boolean) {
  if (type === "jetton_burn") return "supply-burn";
  if (type === "zero-address-transfer") return "zero-address-holding";
  if (type === "payout" && verifiedDistributor) return "verified-reward";
  return "unverified";
}
export type SettlementState = "pending" | "confirmed" | "partial" | "failed";
export function settlementState(result: { terminal: boolean; splits: Array<{ status: string; paid: boolean }> }): SettlementState {
  if (!result.terminal || result.splits.length === 0) return "pending";
  if (result.splits.every((s) => s.status === "succeeded" && s.paid)) return "confirmed";
  if (result.splits.some((s) => s.status === "succeeded" || s.status === "partially_complete")) return "partial";
  return "failed";
}
export type HeartQuote = {
  amount: number; slippage: number; output: number; minimum: number; gas: number;
  priceImpact: number; nativeSymbol: string; route: string[]; expiresAt: number; ticket: string;
  inputUsd: number; outputUsd: number; providerFees: number;
};
export type HeartData = {
  fetchedAt: string; errors: string[]; price: number | null; change24h: number | null;
  liquidity: number | null; volume: number | null; buyVolume: number | null; sellVolume: number | null;
  holders: number | null; supply: string | null; fdv: number | null; marketCap: number | null;
  zeroBalance: string | null; zeroWallet: string | null; verification: string | null;
  chart: Array<{ time: number; price: number }>; pools: Array<{ address: string; dex: string; liquidity: number | null; buys: number | null; sells: number | null }>;
};