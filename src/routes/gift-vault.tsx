import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, Crown, Gift, LoaderCircle, LockKeyhole, RefreshCw, ShieldAlert, Sparkles, Vault } from "lucide-react";
import { getGiftVault } from "@/lib/gifts.functions";
import { PageTitle } from "@/components/brand";
import { PunkButton, punkButtonStyles } from "@/components/ui/punk-button";

export const Route = createFileRoute("/gift-vault")({
  head: () => ({ meta: [
    { title: "Telegram Gift Vault — Putya's Club" },
    { name: "description", content: "See upcoming Telegram Gift battle prizes, the bot's live Stars funding status and confirmed past winners." },
    { property: "og:title", content: "Putya's Public Gift Vault" },
    { property: "og:description", content: "Real Telegram Gifts. Live funding checks. Confirmed winners only." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: GiftVaultPage,
});

function GiftVaultPage() {
  const vaultFn = useServerFn(getGiftVault);
  const vault = useQuery({ queryKey: ["gift-vault"], queryFn: () => vaultFn(), refetchInterval: 60_000 });
  const data = vault.data;
  return <div className="space-y-10">
    <PageTitle eyebrow="Real Telegram Gifts · public receipts" title="The Gift Vault." description="Daily winners receive a regular gift with a Putya message. The weekly Queen's unique upgrade is prepaid. Telegram's catalog and the bot's Stars balance decide what can actually send." action={<PunkButton variant="outline" aria-label="Refresh Gift Vault" onClick={() => void vault.refetch()} disabled={vault.isFetching}><RefreshCw className={vault.isFetching ? "size-4 animate-spin" : "size-4"} /> Refresh</PunkButton>} />

    <section className="border border-primary/40 bg-primary/10 p-5 md:p-7 clip-punk"><div className="flex flex-wrap items-center justify-between gap-4"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Vault className="size-4" /> Bot Stars available for gifts</div><div className="mt-3 font-display text-4xl font-black">{data?.balance ?? "–"}</div></div><div className={data?.balance && data.balance > 0 ? "text-xs font-bold uppercase text-acid" : "text-xs font-bold uppercase text-gold"}>{data ? data.balance === 0 ? "Unfunded · nothing sends yet" : "Live balance confirmed" : "Checking Telegram"}</div></div>{data?.balance === 0 && <p className="mt-4 max-w-3xl text-sm text-gold">The bot has 0 Stars right now. Winners and rare traits still settle, but gifts remain marked unfunded until the real balance covers them.</p>}{data?.catalogError && <p className="mt-4 text-sm text-gold">{data.catalogError}</p>}</section>

    <section className="grid gap-6 md:grid-cols-2">
      <article className="noise-overlay relative overflow-hidden border border-border bg-card p-6 md:p-8 clip-punk"><Gift className="size-8 text-primary" /><div className="mt-6 text-[10px] font-bold uppercase tracking-widest text-primary">Daily battle prize</div><div className="mt-4 flex items-end gap-4"><div className="text-6xl">{data?.daily?.emoji ?? "🎁"}</div><div><h2 className="font-display text-xl font-black uppercase">Surprise regular gift</h2><p className="mt-2 text-xs text-muted-foreground">Selected from Telegram's live catalog after the daily close.</p></div></div><div className="mt-6 border-t border-border pt-4 text-xs"><span className="text-muted-foreground">Current lowest bot cost: </span><span className="font-bold text-acid">{data?.daily ? `${data.daily.totalCost} Stars${data.dailyAffordable ? " · covered" : " · unfunded"}` : "Catalog unavailable"}</span></div></article>
      <article className="noise-overlay relative overflow-hidden border border-gold/40 bg-gold/5 p-6 md:p-8 clip-punk"><Crown className="size-8 text-gold" /><div className="mt-6 text-[10px] font-bold uppercase tracking-widest text-gold">Weekly Queen prize</div><div className="mt-4 flex items-end gap-4"><div className="text-6xl">{data?.weekly?.emoji ?? "👑"}</div><div><h2 className="font-display text-xl font-black uppercase">Unique upgrade prepaid</h2><p className="mt-2 text-xs text-muted-foreground">Sent with pay_for_upgrade only when gift plus upgrade are covered.</p></div></div><div className="mt-6 border-t border-border pt-4 text-xs"><span className="text-muted-foreground">Current lowest total bot cost: </span><span className="font-bold text-gold">{data?.weekly ? `${data.weekly.totalCost} Stars${data.weeklyAffordable ? " · covered" : " · unfunded"}` : "Catalog unavailable"}</span></div></article>
    </section>
    <p className="text-xs leading-relaxed text-muted-foreground">Star amounts are the bot's catalog cost, not a promised gift value or cash equivalent. Limited availability is checked again immediately before delivery.</p>

    <section className="border border-border bg-card p-5 md:p-8 clip-punk"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Sparkles className="size-4" /> Winners & delivery receipts</div><h2 className="mt-3 font-display text-2xl font-black uppercase">No sent label without Telegram.</h2>
      {vault.isLoading ? <div className="flex min-h-40 items-center justify-center"><LoaderCircle className="size-7 animate-spin text-primary" /></div> : data?.prizes.length ? <div className="mt-6 divide-y divide-border">{data.prizes.map((prize) => <article key={prize.id} className="grid gap-4 py-5 md:grid-cols-[1fr_auto_auto] md:items-center"><div><div className="text-[9px] font-bold uppercase tracking-widest text-primary">{prize.period} · {prize.periodKey}</div><h3 className="mt-1 font-bold">{prize.displayName} <span className="text-xs font-normal text-muted-foreground">{prize.handle}</span></h3>{prize.failureNote && <p className="mt-2 text-xs text-gold">{prize.failureNote}</p>}</div><div className="text-xs text-muted-foreground">{prize.emoji ?? "🎁"} {prize.starsCost === null ? "Gift selected at delivery" : `${prize.starsCost} Stars${prize.payForUpgrade ? ` + ${prize.upgradeStars} upgrade` : ""}`}</div><div className={prize.status === "sent" ? "flex items-center gap-2 text-xs font-bold uppercase text-acid" : "flex items-center gap-2 text-xs font-bold uppercase text-gold"}>{prize.status === "sent" ? <Check className="size-4" /> : <LockKeyhole className="size-4" />}{prize.status.replaceAll("_"," ")}</div></article>)}</div> : <div className="mt-6 border border-dashed border-border p-8 text-center text-sm text-muted-foreground">The first daily winner appears after the first UTC close. No fabricated winners or gifts.</div>}
    </section>
    <section className="flex flex-col justify-between gap-5 border border-acid/30 bg-acid/10 p-6 md:flex-row md:items-center clip-punk"><div><ShieldAlert className="size-6 text-acid" /><h2 className="mt-3 font-display text-lg font-black uppercase">Win the bracket, not a promise.</h2><p className="mt-2 text-sm text-muted-foreground">No paid entries, no guaranteed gift value and no delivery claim until Telegram confirms it.</p></div><Link to="/battle" className={punkButtonStyles({ variant: "acid" })}>Enter the arena <ArrowRight className="size-4" /></Link></section>
  </div>;
}
