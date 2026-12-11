import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { TonConnectUIProvider } from "@tonconnect/ui-react";
import { Toaster } from "sonner";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ClubAccountProvider } from "@/components/club-account";
import { AppShell } from "@/components/app-shell";
import { FirstTimeIntro } from "@/components/intro";

const FALLBACK_MANIFEST = "https://project--e5443cd8-365d-4b2a-b17e-37ec00a88489-dev.lovable.app/tonconnect-manifest.json";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-20">
      <div className="max-w-lg text-center">
        <div className="font-display text-8xl font-black text-primary">404</div>
        <h1 className="mt-6 font-display text-2xl font-bold uppercase">Wrong velvet rope.</h1>
        <p className="mt-3 text-sm text-muted-foreground">This page didn't make the guest list. Head back to the club.</p>
        <Link to="/" className="mt-8 inline-flex bg-primary px-6 py-3 font-display text-xs font-bold uppercase text-primary-foreground clip-punk">Back to Putya's Club</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-20">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl font-bold uppercase">Putya caused a scene.</h1>
        <p className="mt-3 text-sm text-muted-foreground">Something didn't load. Try again or head back to the club.</p>
        <div className="mt-7 flex justify-center gap-3">
          <button onClick={() => { router.invalidate(); reset(); }} className="bg-primary px-5 py-3 font-display text-xs font-bold uppercase text-primary-foreground clip-punk">Try again</button>
          <a href="/" className="border border-border bg-secondary px-5 py-3 font-display text-xs font-bold uppercase clip-punk">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Putya's Club — Too Glam to Behave" },
      { name: "description", content: "Craft your Putya, make daily memes, climb Most Wanted and earn points toward seasonal community rewards." },
      { name: "theme-color", content: "#110c12" },
      { property: "og:title", content: "Putya's Club — Too Glam to Behave" },
      { property: "og:description", content: "The Telegram club for memes, glam and glorious bad decisions. $putya is pre-launch." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Unbounded:wght@600;700;800;900&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/putya-icon-192.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script src="https://telegram.org/js/telegram-web-app.js" />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const manifestUrl = typeof window === "undefined" ? FALLBACK_MANIFEST : `${window.location.origin}/tonconnect-manifest.json`;

  return (
    <QueryClientProvider client={queryClient}>
      <TonConnectUIProvider manifestUrl={manifestUrl}>
        <ClubAccountProvider>
          <AppShell>
            <Outlet />
          </AppShell>
          <FirstTimeIntro />
          <Toaster theme="dark" position="top-center" richColors closeButton />
        </ClubAccountProvider>
      </TonConnectUIProvider>
    </QueryClientProvider>
  );
}
