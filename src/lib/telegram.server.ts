export class TelegramCallError extends Error {
  override name = "TelegramCallError";
  constructor(message: string, readonly providerRejected: boolean) {
    super(message);
  }
}

export async function telegramCall<T>(method: string, body: object = {}): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["TELEGRAM_API_KEY"];
  if (!lovableKey || !connectionKey) throw new TelegramCallError("Telegram is not configured.", false);
  let response: Response;
  try {
    response = await fetch(`https://connector-gateway.lovable.dev/telegram/${method}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error(`Telegram ${method} network failure`, error);
    throw new TelegramCallError(`Telegram ${method} could not be reached.`, false);
  }
  const responseBody = await response.text();
  if (!response.ok) {
    console.error(`Telegram ${method} failed [${response.status}]: ${responseBody}`);
    throw new TelegramCallError(`Telegram ${method} was rejected.`, true);
  }
  let payload: { ok?: boolean; result?: T; description?: string };
  try { payload = JSON.parse(responseBody) as typeof payload; }
  catch { throw new TelegramCallError(`Telegram ${method} returned an unreadable response.`, false); }
  if (!payload.ok) {
    console.error(`Telegram ${method} rejected: ${responseBody}`);
    throw new TelegramCallError(payload.description ?? `Telegram ${method} was rejected.`, true);
  }
  return payload.result as T;
}

export type TelegramGift = {
  id: string;
  star_count: number;
  upgrade_star_count?: number;
  remaining_count?: number;
  personal_remaining_count?: number;
  is_premium?: true;
  sticker?: { emoji?: string };
};

export async function getTelegramGiftCatalog() {
  const result = await telegramCall<{ gifts: TelegramGift[] }>("getAvailableGifts");
  return result.gifts ?? [];
}

export async function getTelegramStarsBalance() {
  const result = await telegramCall<{ amount: number; nanostar_amount?: number }>("getMyStarBalance");
  return Math.max(0, Math.floor(result.amount ?? 0));
}
