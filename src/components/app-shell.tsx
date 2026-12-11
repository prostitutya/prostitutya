import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Flame, Gift, Heart, Home, ShoppingBag, Swords, Trophy, Users, Vault, WandSparkles } from "lucide-react";
import { Brand } from "./brand";
import { WalletButton } from "./wallet-button";
import { cn } from "@/lib/utils";
import { ExperienceControls } from "./experience-controls";
import { clubFeedback } from "@/lib/experience";

const navItems = [
  { to: "/", label: "Club", icon: Home },
  { to: "/forge", label: "Forge", icon: WandSparkles },
  { to: "/battle", label: "Battle", icon: Swords },
  { to: "/gangs", label: "Gangs", icon: Users },
  { to: "/shop", label: "Glam shop", icon: ShoppingBag },
  { to: "/gift-vault", label: "Gift vault", icon: Gift },
] as const;

const desktopNavItems = [
  ...navItems.slice(0, 3),
  { to: "/wanted", label: "Wanted", icon: Trophy },
  ...navItems.slice(3, 5),
  { to: "/rewards", label: "Rewards", icon: Vault },
  ...navItems.slice(5),
  { to: "/heart", label: "Heart", icon: Heart },
] as const;

const ticker = ["$PUTYA IS PRE-LAUNCH", "MAKE MEMES", "CAUSE DRAMA", "EARN POINTS", "STAY GLAM", "NO PAID ENTRIES"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="min-h-screen bg-background text-foreground" onClickCapture={(event) => { if (event.target instanceof Element && event.target.closest("button:not(:disabled), a[href]")) clubFeedback("tap"); }}>
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1500px] items-center justify-between gap-4 px-4 md:px-8">
          <Link to="/" aria-label="Putya's Club home"><Brand /></Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {desktopNavItems.map((item) => {
              const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-primary",
                    active && "bg-secondary text-primary",
                  )}
                >
                  <item.icon className="size-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden md:block"><ExperienceControls /></div>
            <div className="hidden items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-acid xl:flex">
              <span className="size-1.5 rounded-full bg-acid" /> Season 00
            </div>
            <WalletButton compact />
          </div>
        </div>
        <div className="overflow-hidden border-t border-primary/20 bg-primary py-1.5 text-primary-foreground">
          <div className="ticker-track flex">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {ticker.map((item) => (
                  <span key={`${copy}-${item}`} className="flex items-center gap-5 pr-5 font-display text-[9px] font-bold uppercase tracking-[0.16em]">
                    {item}<Flame className="size-3" aria-hidden="true" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 pb-28 pt-6 md:px-8 md:pb-16 md:pt-10 lg:pb-10"><div className="mb-4 flex justify-end md:hidden"><ExperienceControls /></div>{children}</main>

      <footer className="hidden border-t border-border py-8 md:block">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-8 text-xs text-muted-foreground">
          <Brand compact />
          <p>$putya is not live. Points are not money. Rewards come from the community pool at season close.</p>
          <a href="https://t.me/prostitutya" target="_blank" rel="noreferrer" className="font-bold uppercase tracking-wider text-primary hover:underline">@prostitutya</a>
        </div>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-border bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link key={item.to} to={item.to} className={cn("flex min-h-12 flex-col items-center justify-center gap-1 text-[8px] font-bold uppercase tracking-wider text-muted-foreground", active && "text-primary")}>
              <item.icon className={cn("size-5", active && "fill-primary/15")} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
