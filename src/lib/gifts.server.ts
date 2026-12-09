import { chooseTelegramGift } from "./game";
import { getTelegramGiftCatalog, getTelegramStarsBalance, telegramCall, TelegramCallError } from "./telegram.server";

export async function deliverPendingGifts() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: prizes, error } = await supabaseAdmin.from("gift_prizes").select("*").in("status", ["pending", "unfunded"]).order("created_at").limit(20);
  if (error) throw new Error("Gift delivery queue could not be read.");
  const result = { sent: 0, unfunded: 0, failed: 0 };
  for (const prize of prizes ?? []) {
    try {
      const weekly = prize.period === "weekly";
      const [gifts, balance] = await Promise.all([getTelegramGiftCatalog(), getTelegramStarsBalance()]);
      const choice = chooseTelegramGift(gifts, balance, weekly, prize.period_key);
      if (!choice) {
        await supabaseAdmin.from("gift_prizes").update({ status: "unfunded", failure_note: "The bot Stars balance does not currently cover an eligible gift." }).eq("id", prize.id).in("status", ["pending", "unfunded"]);
        result.unfunded += 1;
        continue;
      }
      const { data: claimed } = await supabaseAdmin.from("gift_prizes").update({
        status: "sending", gift_id: choice.id, gift_emoji: choice.emoji, stars_cost: choice.stars, upgrade_stars: choice.upgradeStars, pay_for_upgrade: weekly, failure_note: null,
      }).eq("id", prize.id).in("status", ["pending", "unfunded"]).select("id").maybeSingle();
      if (!claimed) continue;
      const { data: account, error: accountError } = await supabaseAdmin.from("club_accounts").select("telegram_user_id").eq("id", prize.account_id).single();
      if (accountError || !account) throw new TelegramCallError("The winner account is unavailable.", true);
      const text = weekly
        ? "Queen of the Club! Your unique gift upgrade is prepaid by Putya."
        : "Putya crowned you today. Enjoy this gift, troublemaker.";
      await telegramCall<boolean>("sendGift", { user_id: Number(account.telegram_user_id), gift_id: choice.id, pay_for_upgrade: weekly, text });
      await supabaseAdmin.from("gift_prizes").update({ status: "sent", sent_at: new Date().toISOString(), failure_note: null }).eq("id", prize.id).eq("status", "sending");
      result.sent += 1;
    } catch (error) {
      const providerRejected = error instanceof TelegramCallError && error.providerRejected;
      const status = providerRejected ? "failed" : "delivery_unknown";
      await supabaseAdmin.from("gift_prizes").update({ status, failure_note: providerRejected ? "Telegram rejected this delivery; it was not confirmed." : "Delivery could not be confirmed; automatic retry is paused to prevent a duplicate gift." }).eq("id", prize.id).eq("status", "sending");
      result.failed += 1;
    }
  }
  return result;
}
