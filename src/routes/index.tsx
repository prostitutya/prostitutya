import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Bolt, Clock3, Flame, Heart, LockKeyhole, Share2, Sparkles, Trophy, WandSparkles } from "lucide-react";
import { clubQueryOptions, todaysChallenge } from "@/lib/club";
import { useClubAccount } from "@/components/club-account";
import { PutyaPortrait } from "@/components/putya-portrait";
import { Eyebrow } from "@/components/brand";
import { PunkButton, punkButtonStyles } from "@/components/ui/punk-button";
import { WalletButton } from "@/components/wallet-button";
import { StreakChest } from "@/components/streak-chest";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Putya's Club — Memes, Mayhem & Most Wanted" },
      { name: "description", content: "Enter Putya's Club: craft your character, answer daily drama with memes, connect TON and earn pre-launch points." },
      { property: "og:title", content: "Putya's Club — Too Glam to Behave" },
      { property: "og:description", content: "Utya's rebellious glam sister has a club. Make memes, cause drama and climb Most Wanted." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const { snapshot } = useClubAccount();
  const challenge = todaysChallenge(data.challenges);
  const look = { aura: "hot" as const, eyewear: "shades" as const, headpiece: "crown" as const, caption: "TOO GLAM TO BEHAVE", sticker: "MOST WANTED" };

  return (
    <div className="space-y-8 md:space-y-12">
      <section className="grid overflow-hidden border border-border bg-surface lg:min-h-[650px] lg:grid-cols-[1.08fr_0.92fr] clip-punk">
        <div className="grid-punk relative flex flex-col justify-center p-6 py-12 md:p-12 lg:p-16">
          <div className="absolute right-0 top-0 hidden size-48 border-b border-l border-primary/15 lg:block" />
          <Eyebrow>Utya's sister. Your bad influence.</Eyebrow>
          <h1 className="mt-6 font-display text-[clamp(3.2rem,5.5vw,6.5rem)] font-black uppercase leading-[0.83] tracking-[-0.09em]">
            Too glam<br /><span className="text-primary">to behave.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            Welcome to the club where memes are currency, drama is a love language and every fit has main-character energy.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/forge" className={punkButtonStyles({ size: "lg" })}>Make some chaos <ArrowRight className="size-4" /></Link>
            <WalletButton />
          </div>
          <div className="mt-10 grid max-w-xl grid-cols-3 border-y border-border py-5">
            <div><div className="font-display text-2xl font-bold md:text-3xl">{snapshot?.account.points.toLocaleString() ?? "–"}</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Your points</div></div>
            <div className="border-l border-border pl-5"><div className="font-display text-2xl font-bold text-acid md:text-3xl">{snapshot?.account.streakDays ?? "–"}</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Day streak</div></div>
            <div className="border-l border-border pl-5"><div className="font-display text-2xl font-bold text-primary md:text-3xl">00</div><div className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Season zero</div></div>
          </div>
        </div>
        <div className="relative border-t border-border lg:border-l lg:border-t-0">
          <PutyaPortrait look={look} className="h-full min-h-[520px] w-full" showCaption={false} />
          <div className="float-slow absolute bottom-10 left-6 z-30 max-w-[220px] border-2 border-primary bg-background p-4 shadow-[8px_8px_0_var(--primary)] md:left-10">
            <div className="font-display text-[10px] font-bold uppercase tracking-widest text-primary">$putya status</div>
            <div className="mt-2 font-display text-xl font-black uppercase">Not live.<br />Already loud.</div>
          </div>
          <div className="absolute bottom-0 right-0 z-20 bg-acid px-5 py-3 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-acid-foreground">Original troublemaker / 001</div>
        </div>
      </section>

      <Link to="/heart" className="flex flex-wrap items-center justify-between gap-5 border-y border-primary/40 bg-primary/10 px-5 py-7 md:px-8">
        <div className="flex items-center gap-4"><Heart className="heart-beat size-10 shrink-0 fill-primary text-primary" /><div><div className="text-[10px] font-bold uppercase text-acid">Heart Locket · live token pulse</div><h2 className="mt-2 font-display text-xl font-black uppercase md:text-2xl">Pump my heart?</h2><p className="mt-2 text-xs text-muted-foreground">Locket stats. On-chain receipts. A little chaos.</p></div></div><ArrowRight className="size-5 text-primary" />
      </Link>

      <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="noise-overlay relative overflow-hidden bg-primary p-6 text-primary-foreground md:p-10 clip-punk">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.18em]"><Flame className="size-4" /> Today's daily drama</div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider"><Clock3 className="size-3.5" /> New drop 00:00 UTC</div>
          </div>
          <h2 className="mt-8 max-w-3xl font-display text-3xl font-black uppercase leading-[0.95] tracking-[-0.06em] md:text-5xl">{challenge?.title ?? "Main character energy"}</h2>
          <p className="mt-4 max-w-2xl text-sm font-medium leading-relaxed md:text-base">{challenge?.prompt ?? "Caption Putya's entrance. Make the timeline wait."}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to="/forge" className={punkButtonStyles({ variant: "secondary", size: "lg" })}><WandSparkles className="size-4" /> Answer with a meme</Link>
            <span className="font-display text-xs font-bold uppercase">+250 pts</span>
          </div>
          <Sparkles className="absolute -bottom-12 -right-8 size-48 opacity-10" />
        </div>

        <div className="pulse-neon flex flex-col justify-between border border-primary/45 bg-surface p-6 md:p-8 clip-punk">
          <div>
            <div className="flex items-center justify-between"><Eyebrow>Launch countdown</Eyebrow><LockKeyhole className="size-5 text-primary" /></div>
            <div className="mt-8 grid grid-cols-4 gap-2 text-center">
              {["Days", "Hours", "Min", "Sec"].map((label) => <div key={label} className="border border-border bg-background py-4"><div className="font-display text-3xl font-black text-primary">–</div><div className="mt-1 text-[8px] uppercase tracking-widest text-muted-foreground">{label}</div></div>)}
            </div>
            <h3 className="mt-6 font-display text-xl font-black uppercase">Date under wraps.</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">The $GRAM launch drops when the time is right. Until then, points are your bragging rights.</p>
          </div>
          <Link to="/rewards" className="mt-7 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary hover:underline">See the reward plan <ArrowRight className="size-3.5" /></Link>
        </div>
      </section>

      <StreakChest />

      <section className="grid gap-6 md:grid-cols-3">
        {[
          { icon: WandSparkles, number: "01", title: "Forge your Putya", copy: "Mix six collectible traits, complete the daily recipe quest and save a real AI original to your gallery.", points: "+250 quest pts" },
          { icon: Trophy, number: "02", title: "Battle & win gifts", copy: "Enter the daily bracket, swipe verified votes and crown the weekly Queen. Gifts send only when funded.", points: "+25 per battle vote" },
          { icon: Share2, number: "03", title: "Share & recruit", copy: "Drop your Putya into chats, post Story and X cards, then grow your gang with your own referral link.", points: "+500 invite pts" },
        ].map((item) => (
          <article key={item.number} className="group border border-border bg-card p-6 transition-colors hover:border-primary/60 md:p-8 clip-punk">
            <div className="flex items-center justify-between"><item.icon className="size-6 text-primary" /><span className="font-display text-3xl font-black text-secondary">{item.number}</span></div>
            <h3 className="mt-8 font-display text-lg font-bold uppercase tracking-[-0.04em]">{item.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.copy}</p>
            <div className="mt-6 text-[10px] font-bold uppercase tracking-[0.16em] text-acid">{item.points}</div>
          </article>
        ))}
      </section>

      <section className="border border-border bg-surface p-6 md:p-10 clip-punk">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><Eyebrow>The names on everyone's lips</Eyebrow><h2 className="mt-3 font-display text-3xl font-black uppercase tracking-[-0.06em]">Most Wanted</h2></div>
          <Link to="/wanted" className={punkButtonStyles({ variant: "outline", size: "sm" })}>Full leaderboard <ArrowRight className="size-3.5" /></Link>
        </div>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {data.players.length === 0 && <div className="py-6 text-sm text-muted-foreground">The live board opens with the first Telegram-verified club members.</div>}
          {data.players.slice(0, 3).map((player, index) => (
            <div key={player.id} className="grid grid-cols-[44px_1fr_auto] items-center gap-4 py-4">
              <span className="font-display text-2xl font-black text-primary">0{index + 1}</span>
              <div><div className="font-bold">{player.displayName}</div><div className="text-xs text-muted-foreground">{player.handle} · {player.rankTitle}</div></div>
              <div className="text-right"><div className="font-display text-lg font-bold">{player.weeklyPoints.toLocaleString()}</div><div className="text-[9px] uppercase tracking-wider text-muted-foreground">this week</div></div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-6 border border-acid/30 bg-acid/10 p-6 md:flex-row md:items-center md:p-8 clip-punk">
        <div><div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-acid"><Bolt className="size-4" /> Follow the original chaos</div><p className="mt-2 text-sm text-muted-foreground">Hot takes, club drops and zero innocent behavior. Find Putya on Telegram.</p></div>
        <a href="https://t.me/prostitutya" target="_blank" rel="noreferrer" className={punkButtonStyles({ variant: "acid" })}>@prostitutya <ArrowRight className="size-4" /></a>
      </section>
    </div>
  );
}
