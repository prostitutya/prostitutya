export type TelegramInvoiceStatus = "paid" | "cancelled" | "failed" | "pending";

export type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  openInvoice: (url: string, callback?: (status: TelegramInvoiceStatus) => void) => void;
  openTelegramLink: (url: string) => void;
  requestFullscreen?: () => void;
  addToHomeScreen?: () => void;
  shareToStory?: (mediaUrl: string, params?: { text?: string; widget?: { name: string; url: string } }) => void;
  switchInlineQuery?: (query: string, chatTypes?: string[]) => void;
  isVersionAtLeast?: (version: string) => boolean;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    notificationOccurred: (type: "error" | "success" | "warning" ) => void;
    selectionChanged: () => void;
  };
  initData: string;
  initDataUnsafe?: {
    start_param?: string;
    user?: { first_name?: string; last_name?: string; username?: string };
  };
};

export function getTelegramWebApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
}

export function isTelegramMiniApp() { return Boolean(getTelegramWebApp()?.initData); }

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

export function sharePutyaInline(referralUrl: string, query = "") {
  const app = getTelegramWebApp();
  if (!app?.switchInlineQuery) {
    shareToTelegram("Forge your Putya, battle the club and crown the chaos.", referralUrl);
    return false;
  }
  app.switchInlineQuery(query, ["users", "groups", "channels"]);
  return true;
}

export function sharePutyaStory(renderId: string, referralUrl: string) {
  const app = getTelegramWebApp();
  if (!app?.shareToStory) return false;
  app.shareToStory(`${window.location.origin}/api/public/render/${renderId}`, { text: "Crown this Putya. Forge yours!", widget: { name: "Forge yours", url: referralUrl } });
  return true;
}

export async function requestPutyaFullscreen() {
  const app = getTelegramWebApp();
  if (app?.requestFullscreen) { app.requestFullscreen(); return true; }
  if (!document.documentElement.requestFullscreen) return false;
  await document.documentElement.requestFullscreen();
  return true;
}

export function addPutyaToHomeScreen() {
  const app = getTelegramWebApp();
  if (!app?.addToHomeScreen) return false;
  app.addToHomeScreen();
  return true;
}
