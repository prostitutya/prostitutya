import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyTelegramInitData } from "@/lib/identity.server";

const botToken = "test-only-bot-token";
const now = new Date("2026-12-07T20:00:00Z");

function signedInitData(authDate = Math.floor(now.getTime() / 1000), displayName = "Putya Tester") {
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: "AA-test-query",
    user: JSON.stringify({ id: 424242, first_name: displayName, username: "putya_test" }),
  });
  const dataCheck = [...params.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const hash = createHmac("sha256", secret).update(dataCheck).digest("hex");
  params.set("hash", hash);
  return params.toString();
}

describe("Telegram Mini App identity", () => {
  it("accepts a correctly signed current Telegram user", () => {
    expect(verifyTelegramInitData(signedInitData(), botToken, now)).toEqual({
      id: "424242",
      displayName: "Putya Tester",
      username: "putya_test",
    });
  });

  it("rejects altered user data", () => {
    const params = new URLSearchParams(signedInitData());
    const user = JSON.parse(params.get("user")!) as { first_name: string };
    user.first_name = "Mallory";
    params.set("user", JSON.stringify(user));
    expect(() => verifyTelegramInitData(params.toString(), botToken, now)).toThrow("could not be verified");
  });

  it("rejects authentication older than 24 hours", () => {
    const stale = Math.floor(now.getTime() / 1000) - 86_401;
    expect(() => verifyTelegramInitData(signedInitData(stale), botToken, now)).toThrow("expired");
  });

  it("rejects a missing hash", () => {
    expect(() => verifyTelegramInitData("auth_date=1&user=%7B%7D", botToken, now)).toThrow("could not be verified");
  });
});
