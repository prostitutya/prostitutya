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
      { name: "description", content: "See how Putya points, seasonal community rewards and the public $putya reward wallet work before launch." },
      { property: "og:title", content: "Putya's Public Reward Plan" },
      { property: "og:description", content: "Points now. Seasonal $putya rewards from the public community pool at launch. No promised amounts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RewardsPage,
});

function RewardsPage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const { snapshot } = useClubAccount();
  const rank = getSupporterRank(snapshot?.account.points ?? 0, Boolean(snapshot?.account.tonAddress));
  const referralUrl = typeof window === "undefined" || !snapshot ? "" : `${window.location.origin}/?ref=${snapshot.account.referralCode}`;
  const rewardWallet = data.rewardWallet;

  async function copyReferral() {
    if (!referralUrl) return;
    await navigator.clipboard.writeText(referralUrl);
    toast.success("Invite link copied. +500 points when a friend joins.");
  }

  return (
    <div className="space-y-10">
      <PageTitle eyebrow="Season zero · community pool" title="The pool has receipts." description="Earn points now. At launch, the community reward wallet becomes public so everyone can watch the $putya pool and seasonal distributions." />

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="noise-overlay relative overflow-hidden border border-acid/40 bg-acid/10 p-6 md:p-10 clip-punk">
          <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-widest text-acid"><Vault className="size-4" /> Public reward wallet</div><div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-muted-foreground"><Eye className="size-3.5" /> Verifiable at launch</div></div>
          <h2 className="mt-8 font-display text-2xl font-black uppercase tracking-[-0.05em] md:text-4xl">{rewardWallet?.label ?? "Putya Community Reward Wallet"}</h2>
          <div className="mt-7 border border-border bg-background p-5">
            <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Wallet address</div>
            <div className="mt-3 flex items-center gap-3 font-display text-lg font-bold text-primary md:text-xl"><LockKeyhole className="size-5" /> Address revealed at launch</div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="border border-border bg-background p-5"><div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">$putya pool</div><div className="mt-2 font-display text-3xl font-black">0</div><div className="mt-1 text-[10px] text-primary">Pre-launch</div></div>
            <div className="border border-border bg-background p-5"><div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">Current season</div><div className="mt-2 font-display text-3xl font-black">00</div><div className="mt-1 text-[10px] text-acid">Earning points</div></div>
          </div>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">{rewardWallet?.publicNote}</p>
          <PunkButton variant="secondary" className="mt-6" disabled><Copy className="size-4" /> Address not public yet</PunkButton>
        </div>

        <div className="border border-primary/40 bg-card p-6 md:p-8 clip-punk">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Wallet className="size-4" /> Your early-supporter rank</div>
          <div className="mt-7 font-display text-4xl font-black uppercase tracking-[-0.06em]">{rank.name}</div>
          <p className="mt-3 text-sm text-muted-foreground">{rank.next}</p>
          <div className="mt-8 grid grid-cols-2 gap-3 border-y border-border py-5"><div><div className="font-display text-2xl font-bold">{snapshot?.account.points.toLocaleString() ?? "–"}</div><div className="text-[9px] uppercase tracking-widest text-muted-foreground">Season points</div></div><div><div className="font-display text-2xl font-bold text-primary">{snapshot?.account.streakDays ?? "–"}</div><div className="text-[9px] uppercase tracking-widest text-muted-foreground">Day streak</div></div></div>
          <div className="mt-6">{snapshot?.account.tonAddress ? <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-acid"><Check className="size-4" /> Verified TON wallet linked</div> : <WalletButton />}</div>
          <p className="mt-5 text-xs leading-relaxed text-muted-foreground">Linking a wallet attaches your early-supporter rank to your TON address. Seasonal rewards are based on points and the available community pool—not guaranteed amounts.</p>
        </div>
      </section>

      <section>
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Gift className="size-4" /> From app income to community pool</div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {[
            { number: "01", title: "The dev buy starts it", copy: "At $putya launch, the owner's dev buy goes into the public community reward wallet. No presale allocation is sold here." },
            { number: "02", title: "The club keeps feeding it", copy: "Eligible Topblast creator fees and app income buy $putya for the same public wallet. The address lets anyone verify activity." },
            { number: "03", title: "Points set your share", copy: "Each season, the available pool is distributed to linked wallets based on season points. Exact amounts depend on the pool." },
          ].map((step) => <article key={step.number} className="border border-border bg-card p-6 clip-punk"><div className="font-display text-4xl font-black text-primary">{step.number}</div><h3 className="mt-6 font-display text-lg font-bold uppercase">{step.title}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.copy}</p></article>)}
        </div>
      </section>

      {!snapshot && <AccountGate><span /></AccountGate>}
      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="border border-border bg-card p-6 md:p-8 clip-punk"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><ShieldCheck className="size-4" /> Point rules</div><h2 className="mt-4 font-display text-2xl font-black uppercase">Chaos, quantified.</h2><div className="mt-6 divide-y divide-border border-y border-border">{[
          ["Submit a daily meme", POINT_RULES.meme], ["Cast a unique vote", POINT_RULES.vote], ["First share each day", POINT_RULES.share], ["Friend joins from your invite", POINT_RULES.invite], ["Daily streak check-in", POINT_RULES.streak],
        ].map(([label, points]) => <div key={String(label)} className="flex items-center justify-between py-4 text-sm"><span className="text-muted-foreground">{label}</span><span className="font-display font-bold text-acid">+{points}</span></div>)}</div><p className="mt-5 text-xs leading-relaxed text-muted-foreground">No paid contest entries. Shop purchases and boosts never buy leaderboard points.</p></div>

        <div className="noise-overlay bg-primary p-6 text-primary-foreground md:p-8 clip-punk"><Users className="size-7" /><h2 className="mt-5 font-display text-2xl font-black uppercase tracking-[-0.05em]">Bring your chaos crew.</h2><p className="mt-3 max-w-xl text-sm font-medium leading-relaxed">Your invite link has its own code. Earn +500 points when a friend joins through it—sharing alone doesn't fake an invite.</p><div className="mt-6 flex items-center gap-3 border border-primary-foreground/25 bg-background/15 p-4"><div className="min-w-0 flex-1 truncate font-mono text-xs">{referralUrl || "Your personal invite link"}</div><PunkButton variant="secondary" size="sm" disabled={!referralUrl} onClick={() => void copyReferral()}><Copy className="size-3.5" /> Copy</PunkButton></div><div className="mt-4 flex flex-wrap gap-3"><PunkButton variant="secondary" disabled={!referralUrl} onClick={() => { if (referralUrl) shareToTelegram("Putya's Club is unreasonably glam. Join my chaos crew and earn your first points.", referralUrl); }}><Send className="size-4" /> Invite on Telegram</PunkButton><PunkButton variant="secondary" disabled={!referralUrl} onClick={() => { if (referralUrl) shareToX("Join my chaos crew at Putya's Club. Memes, fits and seasonal community rewards. $putya is pre-launch.", referralUrl); }}><Share2 className="size-4" /> Share to X</PunkButton></div></div>
      </section>

      <section className="border border-border bg-card p-6 md:p-8 clip-punk"><div className="flex items-center justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Season calendar</div><h2 className="mt-2 font-display text-2xl font-black uppercase">The soft launch.</h2></div><div className="bg-acid px-3 py-2 font-display text-[9px] font-bold uppercase text-acid-foreground">Earning now</div></div>{data.seasons.map((season) => <div key={season.slug} className="mt-6 flex flex-col justify-between gap-4 border-t border-border pt-5 md:flex-row md:items-center"><div><h3 className="font-bold">{season.name}</h3><p className="mt-1 text-sm text-muted-foreground">{season.description}</p></div><div className="shrink-0 font-display text-[10px] font-bold uppercase tracking-wider text-primary">{season.status}</div></div>)}</section>

      <p className="mx-auto max-w-4xl text-center text-[11px] leading-relaxed text-muted-foreground">$putya is not deployed or tradable yet. Points are an in-app score, not money or a token allocation. Seasonal $putya rewards depend on points, linked wallets and the actual community pool. No profit or payout amount is promised.</p>
    </div>
  );
}
