import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, Check, Copy, Eye, Gift, LockKeyhole, Send, Share2, ShieldCheck, Users, Vault, Wallet } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions } from "@/lib/club";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { useClubAccount } from "@/components/club-account";
import { AccountGate } from "@/components/account-gate";
import { WalletButton } from "@/components/wallet-button";
import { getSupporterRank, POINT_RULES } from "@/lib/points";
import { shareToTelegram, shareToX } from "@/lib/telegram";

export const Route = createFileRoute("/rewards")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Seasons & Public Reward Wallet — Putya's Club" },
      { name: "description", content: "See exact season dates, closing point snapshots and the verifiable public community reward wallet." },
      { property: "og:title", content: "Putya's Public Reward Plan" },
      { property: "og:description", content: "Points now. Seasonal $putya rewards from the public community pool at launch. No promised amounts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RewardsPage,
});

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
function formatDate(value: string | null) { return value ? dateFormat.format(new Date(value)) : "Date not set"; }
function shortHash(value: string) { return `${value.slice(0, 8)}…${value.slice(-6)}`; }

function RewardsPage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const { snapshot } = useClubAccount();
  const rank = getSupporterRank(snapshot?.account.points ?? 0, Boolean(snapshot?.account.tonAddress));
  const referralUrl = typeof window === "undefined" || !snapshot ? "" : `${window.location.origin}/?ref=${snapshot.account.referralCode}`;
  const wallet = data.rewardWallet;

  async function copy(value: string, message: string) {
    await navigator.clipboard.writeText(value);
    toast.success(message);
  }

  return <div className="space-y-10">
    <PageTitle eyebrow="Real dates · public receipts" title="The pool has receipts." description="Earn trusted points now. Every closed season gets a permanent points snapshot; the community wallet shows only recorded top-ups and balances that can actually be retrieved." />

    <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="noise-overlay relative overflow-hidden border border-acid/40 bg-acid/10 p-6 md:p-10 clip-punk">
        <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-widest text-acid"><Vault className="size-4" /> Public reward wallet</div><div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-muted-foreground"><Eye className="size-3.5" /> No fabricated balances</div></div>
        <h2 className="mt-8 font-display text-2xl font-black uppercase tracking-[-0.05em] md:text-4xl">{wallet?.label ?? "Putya Community Reward Wallet"}</h2>
        <div className="mt-7 border border-border bg-background p-5">
          <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Wallet address</div>
          {wallet?.address ? <button className="mt-3 flex w-full items-center justify-between gap-3 text-left font-mono text-xs text-primary" onClick={() => void copy(wallet.address!, "Reward wallet address copied.")}><span className="break-all">{wallet.address}</span><Copy className="size-4 shrink-0" /></button> : <div className="mt-3 flex items-center gap-3 font-display text-lg font-bold text-primary md:text-xl"><LockKeyhole className="size-5" /> Address revealed at launch</div>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4">
          <div className="border border-border bg-background p-5"><div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">$putya pool</div><div className="mt-2 font-display text-3xl font-black">{wallet?.address ? wallet.putyaBalance : "0"}</div><div className="mt-1 text-[10px] text-primary">{wallet?.address ? "Recorded pool balance" : "Pre-launch · not deployed"}</div></div>
          <div className="border border-border bg-background p-5"><div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Live TON balance</div><div className="mt-2 font-display text-3xl font-black">{wallet?.liveTonBalance ?? "–"}</div><div className="mt-1 text-[10px] text-acid">{wallet?.address ? wallet.liveTonBalance === null ? "Unavailable right now" : "Retrieved on-chain" : "Waiting for address"}</div></div>
        </div>
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">{wallet?.publicNote}</p>
        <div className="mt-4 text-[10px] font-bold uppercase tracking-wider text-gold">{wallet?.status ?? "Wallet record unavailable"}</div>
      </div>

      <div className="border border-primary/40 bg-card p-6 md:p-8 clip-punk">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Wallet className="size-4" /> Your early-supporter rank</div>
        <div className="mt-7 font-display text-4xl font-black uppercase tracking-[-0.06em]">{rank.name}</div><p className="mt-3 text-sm text-muted-foreground">{rank.next}</p>
        <div className="mt-8 grid grid-cols-2 gap-3 border-y border-border py-5"><div><div className="font-display text-2xl font-bold">{snapshot?.account.points.toLocaleString() ?? "–"}</div><div className="text-[9px] uppercase tracking-widest text-muted-foreground">Trusted points</div></div><div><div className="font-display text-2xl font-bold text-primary">{snapshot?.account.streakDays ?? "–"}</div><div className="text-[9px] uppercase tracking-widest text-muted-foreground">Day streak</div></div></div>
        <div className="mt-6">{snapshot?.account.tonAddress ? <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-acid"><Check className="size-4" /> Verified TON wallet linked</div> : <WalletButton />}</div>
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Seasonal rewards depend on closing points, linked wallets and the actual community pool—not guaranteed amounts.</p>
      </div>
    </section>

    <section>
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Gift className="size-4" /> From app income to community pool</div>
      <div className="mt-5 grid gap-5 md:grid-cols-3">{[
        { number: "01", title: "The dev buy starts it", copy: "At $putya launch, the owner's dev buy goes into the public community reward wallet. No presale allocation is sold here." },
        { number: "02", title: "The club keeps feeding it", copy: "Eligible Topblast creator fees and app income buy $putya for the same public wallet. Every recorded top-up appears below." },
        { number: "03", title: "Points set your share", copy: "Each season, the available pool is distributed to linked wallets based on closing points. Exact amounts depend on the pool." },
      ].map((step) => <article key={step.number} className="border border-border bg-card p-6 clip-punk"><div className="font-display text-4xl font-black text-primary">{step.number}</div><h3 className="mt-6 font-display text-lg font-bold uppercase">{step.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.copy}</p></article>)}</div>
    </section>

    <section className="border border-border bg-card p-6 md:p-8 clip-punk">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><ArrowUpRight className="size-4" /> Public top-up ledger</div><h2 className="mt-3 font-display text-2xl font-black uppercase">Every recorded pool top-up.</h2>
      {data.rewardTopups.length ? <div className="mt-6 divide-y divide-border border-y border-border">{data.rewardTopups.map((topup) => <a key={topup.id} href={`https://tonscan.org/tx/${encodeURIComponent(topup.txHash)}`} target="_blank" rel="noreferrer" className="grid gap-3 py-5 md:grid-cols-[1fr_auto_auto] md:items-center"><div><div className="font-bold">{topup.source}</div><div className="mt-1 text-xs text-muted-foreground">{topup.note} · {formatDate(topup.occurredAt)}</div></div><div className="font-display font-bold text-acid">+{topup.amount} {topup.asset}</div><div className="flex items-center gap-2 font-mono text-xs text-primary">{shortHash(topup.txHash)} <ArrowUpRight className="size-3.5" /></div></a>)}</div> : <div className="mt-6 border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No top-ups are recorded yet. The ledger stays empty rather than inventing deposits.</div>}
    </section>

    <section className="space-y-5">
      <div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Season calendar & closing snapshots</div><h2 className="mt-2 font-display text-2xl font-black uppercase">Points get a closing receipt.</h2></div>
      {data.seasons.map((season) => {
        const snapshots = data.seasonSnapshots.filter((snapshot) => snapshot.seasonId === season.id);
        return <article key={season.slug} className="border border-border bg-card p-6 md:p-8 clip-punk"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-start"><div><h3 className="font-display text-xl font-black uppercase">{season.name}</h3><p className="mt-2 text-sm text-muted-foreground">{season.description}</p><div className="mt-4 text-xs font-bold text-primary">{formatDate(season.startsAt)} → {formatDate(season.endsAt)}</div></div><div className="shrink-0 bg-acid px-3 py-2 font-display text-[9px] font-bold uppercase text-acid-foreground">{season.status}</div></div>{snapshots.length ? <div className="mt-6 divide-y divide-border border-t border-border">{snapshots.slice(0, 10).map((row) => <div key={`${row.seasonId}-${row.rank}`} className="grid grid-cols-[36px_1fr_auto] gap-3 py-3 text-sm"><span className="font-display font-bold text-primary">#{row.rank}</span><span>{row.displayName} <span className="text-xs text-muted-foreground">{row.handle}</span></span><span className="font-display font-bold text-acid">{row.points.toLocaleString()}</span></div>)}</div> : <p className="mt-6 border-t border-border pt-5 text-xs text-muted-foreground">No closing snapshot for this season yet. It is captured by the server after the end date.</p>}</article>;
      })}
    </section>

    {!snapshot && <AccountGate><span /></AccountGate>}
    <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <div className="border border-border bg-card p-6 md:p-8 clip-punk"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><ShieldCheck className="size-4" /> Point rules</div><h2 className="mt-4 font-display text-2xl font-black uppercase">Chaos, quantified.</h2><div className="mt-6 divide-y divide-border border-y border-border">{[["Submit a daily quest", POINT_RULES.meme], ["Cast a unique vote", POINT_RULES.vote], ["First share each day", POINT_RULES.share], ["Friend joins from your invite", POINT_RULES.invite], ["Daily streak check-in", POINT_RULES.streak]].map(([label, points]) => <div key={String(label)} className="flex items-center justify-between py-4 text-sm"><span className="text-muted-foreground">{label}</span><span className="font-display font-bold text-acid">+{points}</span></div>)}</div><p className="mt-5 text-xs leading-relaxed text-muted-foreground">Battle votes earn +25, or +30 with a gang. Shop purchases never buy leaderboard points.</p></div>
      <div className="noise-overlay bg-primary p-6 text-primary-foreground md:p-8 clip-punk"><Users className="size-7" /><h2 className="mt-5 font-display text-2xl font-black uppercase tracking-[-0.05em]">Bring your chaos crew.</h2><p className="mt-3 max-w-xl text-sm font-medium leading-relaxed">Your invite link has its own code. Earn +500 points when a friend joins through it—sharing alone doesn't fake an invite.</p><div className="mt-6 flex items-center gap-3 border border-primary-foreground/25 bg-background/15 p-4"><div className="min-w-0 flex-1 truncate font-mono text-xs">{referralUrl || "Your personal invite link"}</div><PunkButton variant="secondary" size="sm" disabled={!referralUrl} onClick={() => referralUrl && void copy(referralUrl, "Invite link copied. +500 points when a friend joins.")}><Copy className="size-3.5" /> Copy</PunkButton></div><div className="mt-4 flex flex-wrap gap-3"><PunkButton variant="secondary" disabled={!referralUrl} onClick={() => { if (referralUrl) shareToTelegram("Putya's Club is unreasonably glam. Join my chaos crew and earn your first points.", referralUrl); }}><Send className="size-4" /> Invite on Telegram</PunkButton><PunkButton variant="secondary" disabled={!referralUrl} onClick={() => { if (referralUrl) shareToX("Join my chaos crew at Putya's Club. Memes, fits and seasonal community rewards. $putya is pre-launch.", referralUrl); }}><Share2 className="size-4" /> Share to X</PunkButton></div></div>
    </section>
    <p className="mx-auto max-w-4xl text-center text-[11px] leading-relaxed text-muted-foreground">$putya is not deployed or tradable yet. Points are an in-app score, not money or a token allocation. Seasonal $putya rewards depend on points, linked wallets and the actual community pool. No profit or payout amount is promised.</p>
  </div>;
}
