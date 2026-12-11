import { createServerFn } from "@tanstack/react-start";
import { createPublicClient } from "./public-server";
import { chooseTelegramGift, previewTelegramGift, utcWeekStart } from "./game";
import { getTelegramGiftCatalog, getTelegramStarsBalance } from "./telegram.server";
import { utcDayKey } from "./points";

export const getGiftVault = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = createPublicClient();
  const { data: prizes, error } = await supabase.from("gift_prizes").select("id, period, period_key, display_name, handle, render_id, gift_emoji, stars_cost, upgrade_stars, pay_for_upgrade, status, failure_note, created_at, sent_at").order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error("The Gift Vault is temporarily unavailable.");
  let balance: number | null = null;
  let daily: ReturnType<typeof chooseTelegramGift> = null;
  let weekly: ReturnType<typeof chooseTelegramGift> = null;
  let catalogError: string | null = null;
  try {
    const [gifts, stars] = await Promise.all([getTelegramGiftCatalog(), getTelegramStarsBalance()]);
    balance = stars;
    daily = chooseTelegramGift(gifts, stars, false, utcDayKey()) ?? previewTelegramGift(gifts, false, utcDayKey());
    weekly = chooseTelegramGift(gifts, stars, true, utcWeekStart()) ?? previewTelegramGift(gifts, true, utcWeekStart());
  } catch (error) {
    console.error("Gift catalog unavailable", error);
    catalogError = "Telegram's live gift catalog is temporarily unavailable.";
  }
  return {
    balance,
    daily,
    weekly,
    dailyAffordable: Boolean(daily && balance !== null && daily.totalCost <= balance),
    weeklyAffordable: Boolean(weekly && balance !== null && weekly.totalCost <= balance),
    catalogError,
    prizes: (prizes ?? []).map((prize) => ({
      id: prize.id, period: prize.period as "daily" | "weekly", periodKey: prize.period_key,
      displayName: prize.display_name, handle: prize.handle, renderId: prize.render_id,
      emoji: prize.gift_emoji, starsCost: prize.stars_cost, upgradeStars: prize.upgrade_stars,
      payForUpgrade: prize.pay_for_upgrade, status: prize.status, failureNote: prize.failure_note,
      createdAt: prize.created_at, sentAt: prize.sent_at,
    })),
  };
});
