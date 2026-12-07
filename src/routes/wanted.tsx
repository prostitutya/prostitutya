import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Crown, Flame, Heart, Trophy } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions } from "@/lib/club";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { useClubAccount } from "@/components/club-account";
import { voteForPutya } from "@/lib/account.functions";
import { rarityFrame } from "@/components/render-card";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/wanted")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Live Most Wanted Leaderboard — Putya's Club" },
      { name: "description", content: "See trusted live Putya points, weekly standings and AI renders shared by the club." },
      { property: "og:title", content: "Putya's Live Most Wanted" },
      { property: "og:description", content: "Verified points. Shared AI Putyas. Pure chaos keeps the crown warm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WantedPage,
});

function WantedPage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const { snapshot, initData, updateSnapshot } = useClubAccount();
  const vote = useServerFn(voteForPutya);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"week" | "total">("week");
  const [pending, setPending] = useState<string | null>(null);
  const rows = [...data.players].sort((a, b) => tab === "week" ? b.weeklyPoints - a.weeklyPoints : b.points - a.points);
  const leaders = rows.slice(0, 3);

  async function castVote(renderId: string) {
    if (!snapshot) { toast.error("Open the club from Telegram to cast a verified vote."); return; }
    setPending(renderId);
    try {
      const result = await vote({ data: { initData, renderId } });
      updateSnapshot(result.snapshot);
      if (result.awarded) toast.success("Vote counted. +25 trusted points.");
      else toast("You already voted for this Putya—or it's your own render.");
      await queryClient.invalidateQueries({ queryKey: clubQueryOptions.queryKey });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Vote failed."); }
    finally { setPending(null); }
  }

  return (
    <div className="space-y-10">
      <PageTitle eyebrow="Verified points. Zero innocent behavior." title="Most Wanted." description="One shared live board. Daily drama, votes, shares, invites and streaks are recorded on the server—never invented by your browser." action={<div className="border border-primary/40 bg-primary/10 px-5 py-4"><div className="text-[9px] font-bold uppercase tracking-widest text-primary">Your trusted score</div><div className="mt-1 font-display text-3xl font-black">{snapshot ? snapshot.account.points.toLocaleString() : "–"}</div></div>} />

      {leaders.length ? <section className="grid items-end gap-4 md:grid-cols-3">{leaders.map((leader, index) => <article key={leader.id} className={index === 0 ? "relative border border-gold/50 bg-gold/10 p-6 md:order-2 md:p-8 clip-punk" : index === 1 ? "border border-border bg-card p-6 md:order-1 clip-punk" : "border border-border bg-card p-6 md:order-3 clip-punk"}>
        {index === 0 && <Crown className="absolute right-5 top-5 size-8 fill-gold text-gold" />}<div className="font-display text-5xl font-black text-primary">0{index + 1}</div>
        <h2 className="mt-6 font-display text-xl font-black uppercase tracking-[-0.04em]">{leader.displayName}</h2><p className="mt-1 text-xs text-muted-foreground">{leader.handle} · {leader.rankTitle}</p>
        <div className="mt-6 flex items-end justify-between border-t border-border pt-4"><span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{tab === "week" ? "This week" : "All time"}</span><span className="font-display text-2xl font-bold text-acid">{(tab === "week" ? leader.weeklyPoints : leader.points).toLocaleString()}</span></div>
      </article>)}</section> : <section className="border border-dashed border-primary/40 bg-primary/5 p-8 text-center clip-punk"><Crown className="mx-auto size-8 text-primary" /><h2 className="mt-4 font-display text-xl font-black uppercase">The first verified crown is unclaimed.</h2><p className="mt-2 text-sm text-muted-foreground">Preview names are gone. The first Telegram-verified players start this board.</p></section>}

      <section className="border border-border bg-card p-5 md:p-8 clip-punk">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Live season zero standings</div><p className="mt-1 text-xs text-muted-foreground">Server-recorded points only. Shop purchases and Sparks never buy the board.</p></div><div className="flex bg-background p-1"><PunkButton size="sm" variant={tab === "week" ? "primary" : "ghost"} onClick={() => setTab("week")}>This week</PunkButton><PunkButton size="sm" variant={tab === "total" ? "primary" : "ghost"} onClick={() => setTab("total")}>All time</PunkButton></div></div>
        {rows.length > 0 && <div className="mt-6 overflow-x-auto"><div className="min-w-[620px]"><div className="grid grid-cols-[56px_1fr_110px_120px] border-b border-border py-3 text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground"><span>Rank</span><span>Troublemaker</span><span>Streak</span><span className="text-right">Points</span></div>{rows.map((row, index) => <div key={row.id} className={row.id === snapshot?.account.id ? "grid grid-cols-[56px_1fr_110px_120px] items-center border-b border-primary/40 bg-primary/10 py-4" : "grid grid-cols-[56px_1fr_110px_120px] items-center border-b border-border py-4"}>
          <span className="font-display text-lg font-black text-primary">{String(index + 1).padStart(2, "0")}</span><div><div className="text-sm font-bold">{row.displayName}{row.id === snapshot?.account.id && <span className="ml-2 bg-primary px-2 py-1 text-[8px] uppercase text-primary-foreground">You</span>}</div><div className="text-xs text-muted-foreground">{row.handle} · {row.rankTitle}</div></div><span className="flex items-center gap-1 text-xs text-muted-foreground"><Flame className="size-3.5 text-primary" />{row.streakDays} days</span><span className="text-right font-display text-base font-bold">{(tab === "week" ? row.weeklyPoints : row.points).toLocaleString()}</span>
        </div>)}</div></div>}
      </section>

      <section>
        <div className="flex items-end justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Club-shared AI renders</div><h2 className="mt-2 font-display text-3xl font-black uppercase tracking-[-0.05em]">Vote for the drama.</h2></div><div className="hidden text-[10px] font-bold uppercase tracking-wider text-acid md:block">+25 pts per unique vote</div></div>
        {data.community.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.community.map((render) => {
          const voted = Boolean(snapshot?.pointEvents.some((event) => event.action === "vote" && event.reference === render.id));
          return <article key={render.id} className={cn("overflow-hidden border bg-card clip-punk", rarityFrame(render.rarity))}><div className="relative aspect-[2/3]"><img src={`/api/public/render/${render.id}`} alt={`${render.rarity} Putya shared by ${render.displayName}`} className="h-full w-full object-cover" loading="lazy" />{render.caption && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/70 to-transparent p-4 pt-12 font-display text-lg font-black uppercase">{render.caption}</div>}</div><div className="flex items-center justify-between gap-3 p-4"><div><div className="text-xs font-bold">{render.displayName}</div><div className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">{render.rarity} · {render.voteCount} votes</div></div><PunkButton size="sm" variant={voted ? "secondary" : "outline"} disabled={voted || pending === render.id} onClick={() => void castVote(render.id)}>{voted ? <Check className="size-3.5" /> : <Heart className="size-3.5" />}{voted ? "Voted" : pending === render.id ? "Voting" : "Vote"}</PunkButton></div></article>;
        })}</div> : <div className="mt-6 border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No shared renders yet. Craft one in the Forge and choose “Share to club” to start the vote.</div>}
      </section>

      <section className="flex flex-col items-start justify-between gap-4 border border-gold/30 bg-gold/10 p-6 md:flex-row md:items-center clip-punk"><div><Trophy className="size-6 text-gold" /><h2 className="mt-4 font-display text-lg font-bold uppercase">Weekly winners, server-sealed.</h2><p className="mt-2 text-sm text-muted-foreground">Winners are named from trusted points at each weekly close. No paid entries. No buying the board.</p></div><div className="font-display text-xs font-bold uppercase tracking-wider text-gold">Next crowning / Monday 00:00 UTC</div></section>
    </div>
  );
}
