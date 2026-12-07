export type TelegramInvoiceStatus = "paid" | "cancelled" | "failed" | "pending";

export type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  openInvoice: (url: string, callback?: (status: TelegramInvoiceStatus) => void) => void;
  openTelegramLink: (url: string) => void;
  initData: string;
  initDataUnsafe?: {
    start_param?: string;
    user?: {
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
};

export function getTelegramWebApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
}

export function isTelegramMiniApp() {
  return Boolean(getTelegramWebApp()?.initData);
}

export function getTelegramDisplayName() {
  const user = getTelegramWebApp()?.initDataUnsafe?.user;
  return user?.first_name || user?.username || "Club Putya";
}

export function shareToTelegram(text: string, url: string) {
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const app = getTelegramWebApp();
  if (app?.initData) app.openTelegramLink(shareUrl);
  else window.open(shareUrl, "_blank", "noopener,noreferrer");
}

export function shareToX(text: string, url: string) {
  const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  window.open(shareUrl, "_blank", "noopener,noreferrer");
}
