import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Crown, LoaderCircle, LogOut, Plus, Send, ShieldCheck, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/brand";
import { AccountGate } from "@/components/account-gate";
import { PunkButton } from "@/components/ui/punk-button";
import { useClubAccount } from "@/components/club-account";
import { createPutyaGang, getPutyaGangs, joinPutyaGang, leavePutyaGang } from "@/lib/gang.functions";
import { shareToTelegram } from "@/lib/telegram";

export const Route = createFileRoute("/gangs")({
  head: () => ({ meta: [
    { title: "Putya Gangs — Squad Leaderboard & Battle Boosts" },
    { name: "description", content: "Create or join a 20-member Putya Gang, climb the squad leaderboard and earn +5 points on every verified battle vote." },
    { property: "og:title", content: "Putya Gangs — Gang Up, Glow Up" },
    { property: "og:description", content: "Squad points, invite codes and a verified battle-vote boost." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: GangsPage,
});

function GangsPage() {
  const { status, initData, snapshot } = useClubAccount();
  const getFn = useServerFn(getPutyaGangs), createFn = useServerFn(createPutyaGang), joinFn = useServerFn(joinPutyaGang), leaveFn = useServerFn(leavePutyaGang);
  const queryClient = useQueryClient();
  const gangs = useQuery({ queryKey: ["putya-gangs", Boolean(snapshot)], queryFn: () => getFn({ data: { initData: initData || null } }), enabled: status !== "loading" });
  const [name, setName] = useState(""), [tag, setTag] = useState(""), [motto, setMotto] = useState(""), [invite, setInvite] = useState(""), [busy, setBusy] = useState(false);
  const data = gangs.data;
  const mine = data?.gangs.find((gang) => gang.id === data.myGangId);
  async function refresh() { await queryClient.invalidateQueries({ queryKey: ["putya-gangs"] }); }
  async function create() {
    setBusy(true);
    try { await createFn({ data: { initData, name, tag, motto } }); toast.success("Your Putya Gang is live."); setName(""); setTag(""); setMotto(""); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Gang could not be created."); }
    finally { setBusy(false); }
  }
  async function join() {
    setBusy(true);
    try { await joinFn({ data: { initData, inviteCode: invite } }); toast.success("Welcome to the gang. Your next battle vote gets +5."); setInvite(""); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Gang invite failed."); }
    finally { setBusy(false); }
  }
  async function leave() {
    setBusy(true);
    try { await leaveFn({ data: { initData } }); toast("You left the gang. Battle votes return to +25."); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not leave gang."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-10">
    <PageTitle eyebrow="Squads of spectacular bad decisions" title="Gang up. Glow up." description="Create a 20-member crew or join with an invite code. Gang points combine every member's trusted score, and membership adds +5 points to each verified battle vote." action={<div className="border border-primary/40 bg-primary/10 p-5"><Users className="size-5 text-primary" /><div className="mt-2 font-display text-2xl font-black">+5</div><div className="text-[9px] uppercase tracking-widest text-muted-foreground">per battle vote</div></div>} />
    <AccountGate>
      {mine ? <section className="noise-overlay bg-primary p-6 text-primary-foreground md:p-8 clip-punk"><div className="flex flex-col justify-between gap-6 md:flex-row"><div><div className="text-[10px] font-bold uppercase tracking-widest">Your gang / {mine.tag}</div><h2 className="mt-3 font-display text-4xl font-black uppercase tracking-[-0.06em]">{mine.name}</h2><p className="mt-3 text-sm font-medium">{mine.motto || "No innocent behavior."}</p><div className="mt-5 text-xs">{mine.memberCount}/20 members · {mine.points.toLocaleString()} gang points</div></div><div className="min-w-0 md:max-w-sm"><div className="text-[9px] font-bold uppercase tracking-widest">Recruit with this code</div><button className="mt-2 flex w-full items-center justify-between gap-3 border border-primary-foreground/30 bg-background/15 p-4 font-mono text-sm" onClick={() => void navigator.clipboard.writeText(mine.inviteCode).then(() => toast.success("Gang invite code copied."))}><span className="truncate">{mine.inviteCode}</span><Copy className="size-4" /></button><PunkButton variant="secondary" className="mt-3 w-full" onClick={() => shareToTelegram(`Join ${mine.name} [${mine.tag}] in Putya's Club with code ${mine.inviteCode}. Gang members get +5 on battle votes.`, typeof window === "undefined" ? "" : `${window.location.origin}/gangs`)}><Send className="size-4" /> Recruit on Telegram</PunkButton></div></div><div className="mt-7 flex flex-wrap gap-2 border-t border-primary-foreground/20 pt-5">{mine.members.map((member) => <span key={member.accountId} className="bg-background/20 px-3 py-2 text-xs">{member.displayName} {member.accountId === mine.ownerAccountId && "👑"}</span>)}</div><PunkButton variant="secondary" size="sm" className="mt-5" disabled={busy} onClick={() => void leave()}><LogOut className="size-3" /> Leave gang</PunkButton></section> : <section className="grid gap-6 md:grid-cols-2"><div className="border border-primary/40 bg-card p-6 clip-punk"><Plus className="size-6 text-primary" /><h2 className="mt-4 font-display text-xl font-black uppercase">Start a gang.</h2><div className="mt-5 space-y-3"><input aria-label="Gang name" placeholder="Velvet Villains" className="min-h-12 w-full border border-input bg-background px-4 text-sm" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /><input aria-label="Gang tag" placeholder="VVIP" className="min-h-12 w-full border border-input bg-background px-4 text-sm uppercase" value={tag} maxLength={5} onChange={(e) => setTag(e.target.value)} /><input aria-label="Gang motto" placeholder="Cute faces. Questionable choices." className="min-h-12 w-full border border-input bg-background px-4 text-sm" value={motto} maxLength={80} onChange={(e) => setMotto(e.target.value)} /><PunkButton className="w-full" disabled={busy || name.trim().length < 2 || !/^[a-zA-Z0-9]{2,5}$/.test(tag)} onClick={() => void create()}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Crown className="size-4" />} Create gang</PunkButton></div></div><div className="border border-border bg-card p-6 clip-punk"><UserPlus className="size-6 text-acid" /><h2 className="mt-4 font-display text-xl font-black uppercase">Join the chaos.</h2><p className="mt-2 text-sm text-muted-foreground">Ask a gang member for their invite code.</p><input aria-label="Gang invite code" placeholder="GANG-XXXXXXXX" className="mt-5 min-h-12 w-full border border-input bg-background px-4 font-mono text-sm uppercase" value={invite} onChange={(e) => setInvite(e.target.value)} /><PunkButton variant="acid" className="mt-3 w-full" disabled={busy || invite.trim().length < 5} onClick={() => void join()}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Join with code</PunkButton></div></section>}
    </AccountGate>

    <section className="border border-border bg-card p-5 md:p-8 clip-punk"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-primary"><ShieldCheck className="size-4" /> Live squad standings</div><h2 className="mt-3 font-display text-2xl font-black uppercase">Gang points are member points.</h2><div className="mt-6 divide-y divide-border">{gangs.isLoading ? <LoaderCircle className="my-8 size-7 animate-spin text-primary" /> : data?.gangs.length ? data.gangs.map((gang, index) => <article key={gang.id} className="grid grid-cols-[42px_1fr_auto] items-center gap-3 py-4"><span className="font-display text-xl font-black text-primary">{String(index+1).padStart(2,"0")}</span><div><div className="font-bold">{gang.name} <span className="ml-1 bg-secondary px-2 py-1 text-[9px] text-primary">{gang.tag}</span></div><div className="mt-1 text-xs text-muted-foreground">{gang.memberCount}/20 members · {gang.motto}</div></div><div className="text-right"><div className="font-display text-lg font-bold text-acid">{gang.points.toLocaleString()}</div><div className="text-[9px] uppercase tracking-wider text-muted-foreground">points</div></div></article>) : <p className="py-8 text-sm text-muted-foreground">The first gang starts the squad board.</p>}</div></section>
  </div>;
}
