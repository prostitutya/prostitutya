import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Crown, Download, Gift, LoaderCircle, Send, Share2, ShieldCheck, Sparkles, Swords, Trophy, Users, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/brand";
import { AccountGate } from "@/components/account-gate";
import { PunkButton, punkButtonStyles } from "@/components/ui/punk-button";
import { useClubAccount } from "@/components/club-account";
import { castBattleVote, enterDailyBattle, getBattleArena } from "@/lib/battle.functions";
import { recordDailyShare, setPutyaVisibility } from "@/lib/account.functions";
import { clubFeedback } from "@/lib/experience";
import { rarityFrame } from "@/components/render-card";
import { cn } from "@/lib/utils";
import { downloadBattleShareCard } from "@/lib/share-card";
import { sharePutyaInline, sharePutyaStory, shareToTelegram, shareToX } from "@/lib/telegram";

export const Route = createFileRoute("/battle")({
  head: () => ({ meta: [
    { title: "Putya Battles — Daily Brackets & Weekly Queen" },
    { name: "description", content: "Enter your AI Putya, swipe verified votes, win rare traits and real Telegram Gifts, and crown the weekly Queen of the Club." },
    { property: "og:title", content: "Putya Battles — Crown the Chaos" },
    { property: "og:description", content: "Forge. Battle. Win gifts. Climb. Share and recruit." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: BattlePage,
});

type ArenaEntry = NonNullable<Awaited<ReturnType<typeof getBattleArena>>["match"]>["left"];

function BattleSide({ entry, side, disabled, onChoose }: { entry: NonNullable<ArenaEntry>; side: "left" | "right"; disabled: boolean; onChoose: () => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const swiped = useRef(false);
  return <button
    className={cn("group relative touch-pan-y overflow-hidden border bg-card text-left clip-punk", start === null && "transition-transform duration-200", rarityFrame(entry.rarity))}
    style={{ transform: `translateX(${offset}px) rotate(${offset / 24}deg)` }}
    disabled={disabled}
    onPointerDown={(event) => { setStart(event.clientX); event.currentTarget.setPointerCapture(event.pointerId); }}
    onPointerMove={(event) => { if (start !== null) setOffset(Math.max(-100, Math.min(100, event.clientX - start))); }}
    onPointerUp={() => { if (Math.abs(offset) >= 55) { swiped.current = true; onChoose(); } setStart(null); setOffset(0); }}
    onPointerCancel={() => { swiped.current = false; setStart(null); setOffset(0); }}
    onClick={() => { if (swiped.current) { swiped.current = false; return; } if (start === null && offset === 0) onChoose(); }}
    aria-label={`Vote for ${entry.displayName}'s ${entry.rarity} Putya`}
  >
    <div className="relative aspect-[3/4]"><img src={entry.imageUrl} alt={`${entry.rarity} Putya by ${entry.displayName}`} className="h-full w-full object-cover" draggable={false} /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/80 to-transparent p-4 pt-16"><div className="font-display text-xl font-black uppercase">{entry.caption || "Too glam to behave"}</div><div className="mt-2 text-xs text-muted-foreground">{entry.displayName} · {entry.rarity}</div></div></div>
    <div className="flex items-center justify-between p-4 font-display text-[10px] font-bold uppercase tracking-wider"><span className="text-primary">{side === "left" ? "Swipe or tap to crown" : "Crown this troublemaker"}</span><Crown className="size-4 text-gold" /></div>
  </button>;
}

function BattlePage() {
  const { snapshot, status, initData, updateSnapshot } = useClubAccount();
  const arenaFn = useServerFn(getBattleArena), enterFn = useServerFn(enterDailyBattle), voteFn = useServerFn(castBattleVote), visibilityFn = useServerFn(setPutyaVisibility), recordShare = useServerFn(recordDailyShare);
  const queryClient = useQueryClient();
  const arena = useQuery({ queryKey: ["battle-arena", Boolean(snapshot)], queryFn: () => arenaFn({ data: { initData: initData || null } }), enabled: status !== "loading", refetchOnWindowFocus: true });
  const [selectedRender, setSelectedRender] = useState("");
  const [busy, setBusy] = useState(false);
  const data = arena.data;
  const renders = snapshot?.renders.filter((render) => render.status === "complete" && render.imageUrl) ?? [];
  const chosenRender = renders.find((render) => render.id === selectedRender) ?? renders.find((render) => render.isPublic) ?? renders[0];
  const referralUrl = typeof window === "undefined" || !snapshot ? "" : `${window.location.origin}/?ref=${snapshot.account.referralCode}`;
  const shareEntry = data?.entries.find((entry) => entry.id === data.ownEntryId) ?? data?.match?.left ?? data?.entries[0];

  async function refreshArena() { await queryClient.invalidateQueries({ queryKey: ["battle-arena"] }); }
  async function enter() {
    if (!chosenRender || !snapshot) return;
    setBusy(true);
    try {
      if (!chosenRender.isPublic) updateSnapshot(await visibilityFn({ data: { initData, renderId: chosenRender.id, isPublic: true } }));
      const result = await enterFn({ data: { initData, renderId: chosenRender.id } });
      updateSnapshot(result.snapshot);
      toast.success("Your Putya entered today's server-seeded bracket.");
      await refreshArena();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Battle entry failed."); }
    finally { setBusy(false); }
  }
  async function vote(choiceEntryId: string) {
    if (!data?.match || busy) return;
    setBusy(true);
    try {
      const result = await voteFn({ data: { initData, matchId: data.match.id, choiceEntryId } });
      updateSnapshot(result.snapshot);
      clubFeedback("success");
      const payload = result.result as { points?: number; gangBoost?: number } | null;
      toast.success(`Vote counted: +${payload?.points ?? 25} points${payload?.gangBoost ? " including gang boost" : ""}.`);
      await refreshArena();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Vote failed."); await refreshArena(); }
    finally { setBusy(false); }
  }
  async function card(format: "story" | "x") {
    if (!shareEntry || !referralUrl) return;
    try {
      await downloadBattleShareCard({ imageUrl: shareEntry.imageUrl, playerName: shareEntry.displayName, caption: shareEntry.caption, referralUrl, format, headline: "CROWN THIS BAD INFLUENCE" });
      toast.success(`${format === "story" ? "Story" : "X"} card downloaded with your referral link.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Card export failed."); }
  }
  async function share(network: "telegram" | "x" | "inline" | "story") {
    if (!shareEntry || !referralUrl) return;
    const text = `Battle my ${shareEntry.rarity} Putya, crown the chaos and forge yours. Real club points; $putya is pre-launch.`;
    if (network === "telegram") shareToTelegram(text, referralUrl);
    if (network === "x") shareToX(text, referralUrl);
    if (network === "inline" && !sharePutyaInline(referralUrl)) toast("Inline mode is unavailable here, so normal Telegram sharing opened instead.");
    if (network === "story" && !sharePutyaStory(shareEntry.renderId, referralUrl)) {
      shareToTelegram(text, referralUrl);
      toast("Stories are unavailable here, so normal Telegram sharing opened instead. Download the Story card to post it yourself.");
    }
    try {
      const result = await recordShare({ data: { initData } });
      updateSnapshot(result.snapshot);
      if (result.awarded) toast.success("+100 trusted points for today's first share.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Share points could not be recorded."); }
  }

  return <div className="space-y-10">
    <PageTitle eyebrow="Forge → battle → gifts → glory" title="Crown the chaos." description="Enter a club-shared AI Putya. Three verified votes settle each match; daily winners earn a rare trait and the weekly Queen earns a legendary trait plus an upgraded Telegram Gift when funded." action={<Link to="/gift-vault" className={punkButtonStyles({ variant: "acid" })}><Gift className="size-4" /> Gift Vault</Link>} />

    <section className="grid gap-4 md:grid-cols-3">
      {[{ icon: Swords, label: "Daily bracket", value: `${data?.entries.length ?? 0} entered` }, { icon: ShieldCheck, label: "Match rule", value: "3 verified votes" }, { icon: Trophy, label: "Weekly Queen", value: "Wins → votes → seed" }].map((item) => <div key={item.label} className="border border-border bg-card p-5 clip-punk"><item.icon className="size-5 text-primary" /><div className="mt-4 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">{item.label}</div><div className="mt-2 font-display text-lg font-black uppercase">{item.value}</div></div>)}
    </section>

    <AccountGate>
      <section className="border border-primary/35 bg-primary/5 p-5 md:p-7 clip-punk">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Today's contender</div><h2 className="mt-2 font-display text-2xl font-black uppercase">One Putya per player.</h2><p className="mt-2 text-xs text-muted-foreground">Private renders become club-shared when entered and stay public until the daily close.</p></div><div className="flex flex-col gap-3 sm:flex-row"><select aria-label="Choose battle render" className="min-h-12 border border-input bg-background px-4 text-xs" value={chosenRender?.id ?? ""} onChange={(event) => setSelectedRender(event.target.value)}>{renders.map((render) => <option key={render.id} value={render.id}>{render.caption || render.rarity} · {render.isPublic ? "shared" : "private"}</option>)}</select><PunkButton disabled={busy || !chosenRender || Boolean(data?.ownEntryId)} onClick={() => void enter()}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Swords className="size-4" />}{data?.ownEntryId ? "Entered today" : "Enter daily bracket"}</PunkButton></div></div>
        {!renders.length && <Link to="/forge" className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase text-primary"><WandSparkles className="size-4" /> Forge your contender first</Link>}
      </section>

      <section>
        <div className="flex items-end justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Live head-to-head</div><h2 className="mt-2 font-display text-3xl font-black uppercase tracking-[-0.05em]">Swipe to vote.</h2></div><div className="text-right text-[10px] uppercase tracking-wider text-acid">+25 points<br />+5 with a gang</div></div>
        {arena.isLoading ? <div className="mt-6 flex min-h-64 items-center justify-center border border-border"><LoaderCircle className="size-8 animate-spin text-primary" /></div> : data?.match?.left && data.match.right ? <div className="battle-deal mt-6" key={data.match.id}><div className="grid grid-cols-2 gap-3 md:gap-8"><BattleSide entry={data.match.left} side="left" disabled={busy} onChoose={() => void vote(data.match!.left!.id)} /><BattleSide entry={data.match.right} side="right" disabled={busy} onChoose={() => void vote(data.match!.right!.id)} /></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><span>Round {data.match.round} · {data.match.voteCount}/{data.match.targetVotes} votes settled</span><span>Swipe either portrait in either direction, or tap it.</span></div></div> : <div className="mt-6 border border-dashed border-primary/40 bg-primary/5 p-10 text-center clip-punk"><Crown className="mx-auto size-9 text-primary" /><h3 className="mt-4 font-display text-xl font-black uppercase">{data?.ownEntryId ? "Waiting for a rival or the next round." : "The arena needs contenders."}</h3><p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground">Enter your Putya and invite a friend. You cannot vote in your own match or vote twice in one match.</p></div>}
      </section>
    </AccountGate>

    <section className="border border-border bg-card p-5 md:p-7 clip-punk"><div className="flex flex-wrap items-center justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Every battle has a share card</div><h2 className="mt-2 font-display text-xl font-black uppercase">Recruit the next rival.</h2></div><div className="flex flex-wrap gap-2"><PunkButton size="sm" variant="secondary" disabled={!referralUrl || !data?.entries.length} onClick={() => void share("inline")}><Send className="size-3" /> Inline</PunkButton><PunkButton size="sm" variant="secondary" disabled={!referralUrl || !data?.entries.length} onClick={() => void share("story")}><Sparkles className="size-3" /> Story</PunkButton><PunkButton size="sm" variant="secondary" disabled={!referralUrl || !data?.entries.length} onClick={() => void share("telegram")}><Send className="size-3" /> Telegram</PunkButton><PunkButton size="sm" variant="secondary" disabled={!referralUrl || !data?.entries.length} onClick={() => void share("x")}><Share2 className="size-3" /> X</PunkButton><PunkButton size="sm" variant="outline" disabled={!referralUrl || !data?.entries.length} onClick={() => void card("story")}><Download className="size-3" /> Story card</PunkButton><PunkButton size="sm" variant="outline" disabled={!referralUrl || !data?.entries.length} onClick={() => void card("x")}><Download className="size-3" /> X card</PunkButton></div></div></section>

    <section className="grid gap-6 lg:grid-cols-[1fr_0.45fr]"><div className="border border-border bg-card p-5 md:p-7 clip-punk"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><Trophy className="size-4" /> Today's bracket race</div><div className="mt-5 divide-y divide-border">{data?.entries.length ? data.entries.slice(0, 20).map((entry, index) => <div key={entry.id} className="grid grid-cols-[36px_1fr_auto] items-center gap-3 py-3"><span className="font-display font-black text-primary">{String(index + 1).padStart(2,"0")}</span><div><div className="text-sm font-bold">{entry.displayName}</div><div className="text-[10px] text-muted-foreground">{entry.caption || entry.rarity}</div></div><div className="text-right text-xs"><span className="font-bold text-acid">{entry.wins} wins</span><span className="ml-2 text-muted-foreground">{entry.votesReceived} votes</span></div></div>) : <p className="py-6 text-sm text-muted-foreground">Today's first verified contender opens the bracket.</p>}</div></div><Link to="/gangs" className="noise-overlay flex flex-col justify-between bg-primary p-6 text-primary-foreground clip-punk"><Users className="size-8" /><div className="mt-8"><h2 className="font-display text-2xl font-black uppercase">Gang up.</h2><p className="mt-3 text-sm font-medium">Join a squad for +5 points on every verified battle vote.</p></div></Link></section>
    <p className="text-center text-[11px] text-muted-foreground">Daily closes at UTC midnight. Most round wins, then votes received, then the server seed decides. Gifts require sufficient bot Stars; no value or delivery is promised.</p>
  </div>;
}
