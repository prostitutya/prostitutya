import { createHmac, timingSafeEqual } from "node:crypto";
import type { Tables } from "@/integrations/supabase/types";

export type TelegramIdentity = {
  id: string;
  displayName: string;
  username: string;
};

export function verifyTelegramInitData(initData: string, botToken: string, now = new Date()): TelegramIdentity {
  if (!initData || initData.length > 8192 || !botToken) throw new Error("Open Putya's Club from its Telegram bot to sign in securely.");
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") ?? "";
  if (!/^[a-f0-9]{64}$/i.test(receivedHash)) throw new Error("Telegram sign-in could not be verified. Reopen the mini app.");

  const authDate = Number(params.get("auth_date"));
  if (!Number.isInteger(authDate) || Math.abs(now.getTime() / 1000 - authDate) > 86_400) {
    throw new Error("Your Telegram session expired. Reopen the mini app.");
  }

  const entries = [...params.entries()]
    .filter(([key]) => key !== "hash" && key !== "signature")
    .sort(([left], [right]) => left.localeCompare(right));
  const checkString = entries.map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHash = createHmac("sha256", secret).update(checkString).digest();
  const actual = Buffer.from(receivedHash, "hex");
  if (actual.length !== expectedHash.length || !timingSafeEqual(actual, expectedHash)) {
    throw new Error("Telegram sign-in could not be verified. Reopen the mini app.");
  }

  const rawUser = params.get("user");
  if (!rawUser) throw new Error("Telegram did not include a player profile.");
  const user = JSON.parse(rawUser) as { id?: number; first_name?: string; last_name?: string; username?: string };
  if (!Number.isSafeInteger(user.id) || Number(user.id) <= 0) throw new Error("Telegram did not include a valid player ID.");
  return {
    id: String(user.id),
    displayName: [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 40) || "Club Putya",
    username: (user.username ?? "").replace(/^@/, "").slice(0, 32),
  };
}

export async function verifiedAccount(initData: string, botToken: string): Promise<Tables<"club_accounts">> {
  const identity = verifyTelegramInitData(initData, botToken);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("club_accounts").select("*").eq("telegram_user_id", identity.id).single();
  if (error || !data) throw new Error("Your club account is not ready. Reopen the mini app.");
  return data;
}
