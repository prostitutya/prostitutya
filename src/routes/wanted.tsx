import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Crown, Flame, Heart, Trophy } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions } from "@/lib/club";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { PutyaPortrait } from "@/components/putya-portrait";
import { usePlayer, type MemeLook } from "@/components/player";

export const Route = createFileRoute("/wanted")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Most Wanted Leaderboard — Putya's Club" },
      { name: "description", content: "See Putya's Most Wanted preview standings, vote for memes and earn points for the weekly leaderboard." },
      { property: "og:title", content: "Putya's Most Wanted" },
      { property: "og:description", content: "Points got them here. Pure chaos keeps them here." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WantedPage,
});

const memeEntries: Array<{ id: string; author: string; caption: string; votes: number; look: MemeLook }> = [
  { id: "seen", author: "@sashaslay", caption: "LEFT ON SEEN. BOOKED AND BUSY.", votes: 482, look: { aura: "hot", eyewear: "shades", headpiece: "crown", sticker: "NO COMMENT", caption: "" } },
  { id: "delulu", author: "@pixelvixen", caption: "DELULU BUT MAKE IT COUTURE", votes: 391, look: { aura: "ice", eyewear: "hearts", headpiece: "halo", sticker: "INNOCENT-ish", caption: "" } },
  { id: "court", author: "@tonkaprincess", caption: "THE GROUP CHAT FINDS YOU GUILTY", votes: 317, look: { aura: "acid", eyewear: "visor", headpiece: "bolt", sticker: "CASE CLOSED", caption: "" } },
];

function WantedPage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const player = usePlayer();
  const [tab, setTab] = useState<"week" | "total">("week");
  const rows = [
    ...data.players,
    { id: "you", displayName: player.displayName, handle: "YOU", points: player.points, weeklyPoints: player.points, streakDays: player.streak, rankTitle: "Fresh Meat" },
  ].sort((a, b) => tab === "week" ? b.weeklyPoints - a.weeklyPoints : b.points - a.points);
  const leaders = rows.slice(0, 3);

  return (
    <div className="space-y-10">
      <PageTitle eyebrow="Weekly points. Zero innocent behavior." title="Most Wanted." description="Make memes, vote, share, invite your chaos crew and keep the streak alive. The timeline remembers everything." action={<div className="border border-primary/40 bg-primary/10 px-5 py-4"><div className="text-[9px] font-bold uppercase tracking-widest text-primary">Your score</div><div className="mt-1 font-display text-3xl font-black">{player.points.toLocaleString()}</div></div>} />

      <section className="grid items-end gap-4 md:grid-cols-3">
        {leaders.map((leader, index) => (
          <article key={leader.id} className={index === 0 ? "relative border border-gold/50 bg-gold/10 p-6 md:order-2 md:p-8 clip-punk" : index === 1 ? "border border-border bg-card p-6 md:order-1 clip-punk" : "border border-border bg-card p-6 md:order-3 clip-punk"}>
            {index === 0 && <Crown className="absolute right-5 top-5 size-8 fill-gold text-gold" />}
            <div className="font-display text-5xl font-black text-primary">0{index + 1}</div>
            <h2 className="mt-6 font-display text-xl font-black uppercase tracking-[-0.04em]">{leader.displayName}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{leader.handle} · {leader.rankTitle}</p>
            <div className="mt-6 flex items-end justify-between border-t border-border pt-4"><span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{tab === "week" ? "This week" : "All time"}</span><span className="font-display text-2xl font-bold text-acid">{(tab === "week" ? leader.weeklyPoints : leader.points).toLocaleString()}</span></div>
          </article>
        ))}
      </section>

      <section className="border border-border bg-card p-5 md:p-8 clip-punk">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Season zero preview standings</div><p className="mt-1 text-xs text-muted-foreground">Your points appear on this device. Weekly winners crown at season close.</p></div>
          <div className="flex bg-background p-1"><PunkButton size="sm" variant={tab === "week" ? "primary" : "ghost"} onClick={() => setTab("week")}>This week</PunkButton><PunkButton size="sm" variant={tab === "total" ? "primary" : "ghost"} onClick={() => setTab("total")}>All time</PunkButton></div>
        </div>
        <div className="mt-6 overflow-x-auto">
          <div className="min-w-[620px]">
            <div className="grid grid-cols-[56px_1fr_110px_120px] border-b border-border py-3 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground"><span>Rank</span><span>Troublemaker</span><span>Streak</span><span className="text-right">Points</span></div>
            {rows.map((row, index) => (
              <div key={row.id} className={row.id === "you" ? "grid grid-cols-[56px_1fr_110px_120px] items-center border-b border-primary/40 bg-primary/10 py-4" : "grid grid-cols-[56px_1fr_110px_120px] items-center border-b border-border py-4"}>
                <span className="font-display text-lg font-black text-primary">{String(index + 1).padStart(2, "0")}</span>
                <div><div className="text-sm font-bold">{row.displayName}{row.id === "you" && <span className="ml-2 bg-primary px-2 py-1 text-[8px] uppercase text-primary-foreground">You</span>}</div><div className="text-xs text-muted-foreground">{row.handle} · {row.rankTitle}</div></div>
                <span className="flex items-center gap-1 text-xs text-muted-foreground"><Flame className="size-3.5 text-primary" />{row.streakDays} days</span>
                <span className="text-right font-display text-base font-bold">{(tab === "week" ? row.weeklyPoints : row.points).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Community favorites</div><h2 className="mt-2 font-display text-3xl font-black uppercase tracking-[-0.05em]">Vote for the drama.</h2></div><div className="hidden text-[10px] font-bold uppercase tracking-wider text-acid md:block">+25 pts per unique vote</div></div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {memeEntries.map((meme) => {
            const voted = player.votedMemes.includes(meme.id);
            const look = { ...meme.look, caption: meme.caption };
            return <article key={meme.id} className="border border-border bg-card clip-punk"><PutyaPortrait look={look} className="aspect-[4/5]" /><div className="flex items-center justify-between gap-3 p-4"><div><div className="text-xs font-bold">{meme.author}</div><div className="mt-1 text-[10px] text-muted-foreground">{meme.votes + (voted ? 1 : 0)} votes</div></div><PunkButton size="sm" variant={voted ? "secondary" : "outline"} disabled={voted} onClick={() => { if (player.castVote(meme.id)) toast.success("Vote counted. +25 points for your taste in chaos."); }}>{voted ? <Check className="size-3.5" /> : <Heart className="size-3.5" />}{voted ? "Voted" : "Vote"}</PunkButton></div></article>;
          })}
        </div>
      </section>

      <section className="flex flex-col items-start justify-between gap-4 border border-gold/30 bg-gold/10 p-6 md:flex-row md:items-center clip-punk"><div><Trophy className="size-6 text-gold" /><h2 className="mt-4 font-display text-lg font-bold uppercase">The first crown is still unclaimed.</h2><p className="mt-2 text-sm text-muted-foreground">Weekly winners are named from points at each weekly close. No paid entries. No buying the board.</p></div><div className="font-display text-xs font-bold uppercase tracking-wider text-gold">Next crowning / Monday 00:00 UTC</div></section>
    </div>
  );
}
