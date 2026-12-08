import { describe, expect, it } from "vitest";
import { HEART_ADDRESS, QUOTE_LIFETIME_MS, classifyHeartReceipt, heartSwapInput, minimumReceived, numericMetric, quoteExpired, settlementState } from "@/lib/heart";
import { readQuoteTicket, routeSchema, verifyPinnedRoute } from "@/lib/heart.server";

describe("Pump My Heart rules", () => {
  it("pins swaps to the supplied Heart Locket contract", () => {
    expect(HEART_ADDRESS).toBe("EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq");
    const token = (address: string) => ({ address: { blockchain: "ton", address }, metadata: { symbol: "test" } });
    const route = routeSchema.parse({ input_token: token("native"), output_token: token(HEART_ADDRESS), input_amount: 1, output_amount: 100, recommended_gas: 0.2, price_impact: 0.01, input_usd: 1, output_usd: 1, paths: [{ blockchain: "ton", dex: "stonfi", pool_address: "pool" }] });
    expect(() => verifyPinnedRoute(route, 1)).not.toThrow();
    route.output_token.address.address = "0:" + "0".repeat(64);
    expect(() => verifyPinnedRoute(route, 1)).toThrow("does not match");
  });
  it("rejects zero, negative and non-finite swap amounts", () => {
    for (const amount of [0, -1, Infinity, NaN]) expect(heartSwapInput.safeParse({ amount, slippage: 0.01 }).success).toBe(false);
    expect(heartSwapInput.safeParse({ amount: 1, slippage: 0.01 }).success).toBe(true);
  });
  it("limits slippage to 0.1–5 percent", () => {
    expect(heartSwapInput.safeParse({ amount: 1, slippage: 0 }).success).toBe(false);
    expect(heartSwapInput.safeParse({ amount: 1, slippage: 0.051 }).success).toBe(false);
    expect(heartSwapInput.safeParse({ amount: 1, slippage: 0.05 }).success).toBe(true);
  });
  it("a 1 percent tolerance sets a concrete minimum received", () => { expect(minimumReceived(1000, 0.01)).toBe(990); });
  it("expires quotes at the 45-second boundary", () => {
    expect(QUOTE_LIFETIME_MS).toBe(45_000);
    expect(quoteExpired(45_000, 44_999)).toBe(false); expect(quoteExpired(45_000, 45_000)).toBe(true);
  });
  it("does not turn missing statistics into zeros", () => { expect(numericMetric(undefined)).toBeNull(); expect(numericMetric(NaN)).toBeNull(); expect(numericMetric(0)).toBe(0); });
  it("does not classify zero-address holdings as supply burns", () => { expect(classifyHeartReceipt("zero-address-transfer", false)).toBe("zero-address-holding"); expect(classifyHeartReceipt("jetton_burn", false)).toBe("supply-burn"); });
  it("requires a verified distributor before counting rewards", () => { expect(classifyHeartReceipt("payout", false)).toBe("unverified"); expect(classifyHeartReceipt("payout", true)).toBe("verified-reward"); });
  it("requires terminal paid success before confirming settlement", () => {
    expect(settlementState({ terminal: false, splits: [{ status: "succeeded", paid: true }] })).toBe("pending");
    expect(settlementState({ terminal: true, splits: [] })).toBe("pending");
    expect(settlementState({ terminal: true, splits: [{ status: "succeeded", paid: true }] })).toBe("confirmed");
    expect(settlementState({ terminal: true, splits: [{ status: "partially_complete", paid: true }] })).toBe("partial");
    expect(settlementState({ terminal: true, splits: [{ status: "failed", paid: false }] })).toBe("failed");
  });
  it("rejects forged quote tickets", () => { expect(() => readQuoteTicket("tampered.bad.extra")).toThrow("Invalid Heart quote"); });
});