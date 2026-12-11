import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Crown, Download, Dices, Flame, Combine, LoaderCircle, Send, Share2, Sparkles, WandSparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions, todaysChallenge } from "@/lib/club";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { AccountGate } from "@/components/account-gate";
import { RenderCard } from "@/components/render-card";
import { useClubAccount } from "@/components/club-account";
import { fusePutyaTrait, generatePutya, recordDailyShare, setPutyaVisibility } from "@/lib/account.functions";
import { claimDailyQuest } from "@/lib/quest.functions";
import { canFusion, TRAIT_CATEGORIES, type OwnedTrait, type TraitCategory } from "@/lib/account";
import { captionSafetyError } from "@/lib/forge-rules";
import { shareToTelegram, shareToX } from "@/lib/telegram";
import { utcDayKey } from "@/lib/points";
import { cn } from "@/lib/utils";
import putyaArt from "@/assets/putya-original.jpg.asset.json";
import { clubFeedback } from "@/lib/experience";

export const Route = createFileRoute("/forge")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "AI Putya Forge & Collection — Putya's Club" },
      { name: "description", content: "Craft unique AI Putyas from collectible traits, fuse duplicates, build your gallery and spend daily Sparks." },
      { property: "og:title", content: "Putya's Real AI Forge" },
      { property: "og:description", content: "Six traits. One original troublemaker. A unique AI render saved to your collection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgePage,
});

const categoryLabels: Record<TraitCategory, string> = { hair: "Hair", outfit: "Outfit", makeup: "Makeup", accessory: "Accessory", background: "Background", vibe: "Vibe" };

function ForgePage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const { snapshot, initData, updateSnapshot, refresh } = useClubAccount();
  const forge = useServerFn(generatePutya);
  const fuse = useServerFn(fusePutyaTrait);
  const complete = useServerFn(claimDailyQuest);
  const recordShare = useServerFn(recordDailyShare);
  const visibility = useServerFn(setPutyaVisibility);
  const challenge = todaysChallenge(data.challenges);
  const today = utcDayKey();
  const [activeCategory, setActiveCategory] = useState<TraitCategory>("hair");
  const [selected, setSelected] = useState<Partial<Record<TraitCategory, string>>>({});
  const [chaos, setChaos] = useState(false);
  const [caption, setCaption] = useState("TOO GLAM TO BEHAVE");
  const [pending, setPending] = useState(false);
  const [fusing, setFusing] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [visibilityPending, setVisibilityPending] = useState<string | null>(null);
  const [latestRenderId, setLatestRenderId] = useState<string | null>(null);
  const traits = useMemo(() => snapshot?.traits ?? [], [snapshot]);
  const renders = useMemo(() => snapshot?.renders.filter((render) => render.status === "complete") ?? [], [snapshot]);
  const latestRender = renders.find((render) => render.id === latestRenderId) ?? renders[0];
  const selectedIds = TRAIT_CATEGORIES.map((category) => selected[category]).filter((id): id is string => Boolean(id));
  const submitted = Boolean(snapshot?.pointEvents.some((event) => event.action === "meme" && event.reference === today));
  const shared = Boolean(snapshot?.pointEvents.some((event) => event.action === "share" && event.reference === today));
  const captionError = captionSafetyError(caption);
  const questTrait = snapshot?.dailyQuest?.requiredTrait;
  const shareUrl = typeof window === "undefined" || !snapshot ? "" : `${window.location.origin}/?ref=${snapshot.account.referralCode}`;

  useEffect(() => {
    if (!traits.length) return;
    setSelected((current) => {
      const next = { ...current };
      for (const category of TRAIT_CATEGORIES) {
        if (!traits.some((trait) => trait.id === next[category] && trait.category === category)) {
          const fallback = traits.find((trait) => trait.category === category)?.id;
          if (fallback) next[category] = fallback;
          else delete next[category];
        }
      }
      return next;
    });
  }, [traits]);

  async function craft() {
    if (!snapshot || captionError) return;
    setPending(true);
    try {
      const result = await forge({ data: { initData, requestId: crypto.randomUUID(), traitIds: chaos ? [] : selectedIds, chaos, caption } });
      updateSnapshot(result.snapshot);
      setLatestRenderId(result.renderId);
      clubFeedback("success");
      toast.success(`${chaos ? "Chaos recipe" : "Curated recipe"} rendered and saved to your gallery.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The forge missed its cue. Try again.");
      try { await refresh(); } catch { /* keep the current collection visible */ }
    } finally { setPending(false); }
  }

  async function fusion(trait: OwnedTrait) {
    setFusing(trait.id);
    try {
      const result = await fuse({ data: { initData, traitId: trait.id } });
      updateSnapshot(result.snapshot);
      const fused = result.fusedTrait as unknown as OwnedTrait;
      toast.success(`Fusion complete: ${fused.name} · ${fused.rarity}.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Fusion failed."); }
    finally { setFusing(null); }
  }

  async function submitDrama() {
    if (!latestRender) return;
    setSubmitting(true);
    try {
      const result = await complete({ data: { initData, renderId: latestRender.id } });
      updateSnapshot(result.snapshot);
      const quest = result.result as { awarded?: boolean; trait?: OwnedTrait } | null;
      if (quest?.awarded) toast.success(`+250 points, +2 Sparks and a rare drop: ${quest.trait?.name ?? "quest trait"}.`);
      else toast("Today's quest is already claimed.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Submission failed."); }
    finally { setSubmitting(false); }
  }

  async function share(network: "telegram" | "x") {
    if (!shareUrl || !snapshot) return;
    const text = `I crafted a ${latestRender?.rarity ?? "one-of-a-kind"} Putya for today's drama: “${challenge?.title ?? "Too glam to behave"}”. Rate my bad decision. $putya is pre-launch.`;
    if (network === "telegram") shareToTelegram(text, shareUrl); else shareToX(text, shareUrl);
    try {
      const result = await recordShare({ data: { initData } });
      updateSnapshot(result.snapshot);
      toast[result.awarded ? "success" : "message"](result.awarded ? "+100 trusted points for feeding the timeline." : "Today's share points are already claimed.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Share could not be recorded."); }
  }

  async function changeVisibility(renderId: string, isPublic: boolean) {
    setVisibilityPending(renderId);
    try {
      updateSnapshot(await visibility({ data: { initData, renderId, isPublic } }));
      toast.success(isPublic ? "Shared to Most Wanted. The club can vote now." : "Render is private again.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Visibility could not change."); }
    finally { setVisibilityPending(null); }
  }

  return (
    <div className="space-y-10">
      <PageTitle eyebrow="Original art × collectible traits × real AI" title="Forge your bad influence." description="Pick six owned parts or let the server roll chaos. Every render is a new AI-edited Putya, saved permanently to your gallery." action={<div className="border border-primary/40 bg-primary/10 px-5 py-4"><div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-primary"><Zap className="size-4 fill-primary" /> Spark balance</div><div className="mt-1 font-display text-3xl font-black">{snapshot?.account.sparks ?? "–"}</div><div className="text-[10px] text-muted-foreground">+3 each UTC day · 1 per render</div></div>} />

      <AccountGate>
        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="relative xl:sticky xl:top-32 xl:self-start">
            <div className={cn("relative aspect-[2/3] overflow-hidden border bg-background clip-punk", latestRender?.rarity === "legendary" ? "border-gold/70 shadow-[var(--shadow-legendary)]" : latestRender?.rarity === "rare" ? "border-ice/60 shadow-[var(--shadow-rare)]" : "border-primary/40")}>
              <img key={latestRender?.id ?? "reference"} src={latestRender?.imageUrl ?? putyaArt.url} alt={latestRender ? "Your latest AI-crafted Putya" : "Original Putya reference artwork"} className="forge-reveal h-full w-full object-cover" />
              <div className="absolute left-4 top-4 bg-background/90 px-3 py-2 font-display text-[9px] font-bold uppercase tracking-wider text-primary">{latestRender ? `${latestRender.rarity} / AI ORIGINAL` : "REFERENCE ART / ORIGINAL PUTYA"}</div>
              {pending && <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-background/85 p-8 text-center backdrop-blur-md"><div className="forge-scan" /><LoaderCircle className="size-12 animate-spin text-primary" /><h2 className="mt-6 font-display text-2xl font-black uppercase">Putya is getting ready.</h2><p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Reading six traits, editing the original art and saving your collectible. This can take a minute—keep this page open.</p><div className="mt-6 flex flex-wrap justify-center gap-2 text-[9px] font-bold uppercase tracking-wider text-acid"><span>Mix traits</span><span>×</span><span>AI render</span><span>×</span><span>Save gallery</span></div></div>}
            </div>
            <div className="mt-3 flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground"><span>{latestRender ? "Saved in your collection" : "Your AI render appears here"}</span>{latestRender && <button className="flex items-center gap-1.5 text-primary" onClick={() => latestRender.imageUrl && window.open(latestRender.imageUrl, "_blank", "noopener,noreferrer")}><Download className="size-3" /> Full size</button>}</div>
          </section>

          <section className="border border-border bg-card p-5 md:p-7 clip-punk">
            <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-primary"><WandSparkles className="size-4" /> 01 / Build the recipe</div><div className="flex bg-background p-1"><PunkButton size="sm" variant={!chaos ? "primary" : "ghost"} onClick={() => setChaos(false)}>Curated</PunkButton><PunkButton size="sm" variant={chaos ? "primary" : "ghost"} onClick={() => setChaos(true)}><Dices className="size-3.5" /> Chaos roll</PunkButton></div></div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{chaos ? "The server rolls one part per category: 80% common, 17% rare, 3% legendary. The result is revealed with your render." : "Only parts in your inventory can be selected. Daily drama and streak milestones earn more; three duplicates fuse upward."}</p>

            {!chaos && <>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">{TRAIT_CATEGORIES.map((category) => <button key={category} onClick={() => setActiveCategory(category)} className={cn("min-h-12 border px-2 text-[9px] font-bold uppercase tracking-wider", activeCategory === category ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground")}>{categoryLabels[category]}</button>)}</div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">{traits.filter((trait) => trait.category === activeCategory).map((trait) => {
                const isSelected = selected[activeCategory] === trait.id;
                return <div key={trait.id} className={cn("trait-choice border p-3", isSelected ? "border-primary bg-primary/10" : "border-border bg-background")}>
                  <button className="w-full text-left" onClick={() => setSelected((current) => ({ ...current, [activeCategory]: trait.id }))}>
                    <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold">{trait.name}</span>{isSelected && <Check className="size-4 text-primary" />}</div>
                    <div className="mt-2 flex items-center justify-between text-[9px] font-bold uppercase tracking-wider"><span className={trait.rarity === "legendary" ? "text-gold" : trait.rarity === "rare" ? "text-ice" : "text-muted-foreground"}>{trait.rarity}</span><span className="text-muted-foreground">×{trait.copies}</span></div>
                  </button>
                  {canFusion(trait) && <PunkButton size="sm" variant="outline" className="mt-3 w-full" disabled={fusing === trait.id} onClick={() => void fusion(trait)}>{fusing === trait.id ? <LoaderCircle className="size-3 animate-spin" /> : <Combine className="size-3" />} Fuse 3 → {trait.rarity === "common" ? "rare" : "legendary"}</PunkButton>}
                </div>;
              })}</div>
            </>}
            {chaos && <div className="mt-5 border border-gold/30 bg-gold/10 p-6 text-center"><Dices className="mx-auto size-8 text-gold" /><div className="mt-3 font-display text-sm font-bold uppercase">Server-sealed chaos</div><p className="mt-2 text-xs text-muted-foreground">No client-side rarity tricks. The recipe is rolled and stored before the AI call starts.</p></div>}

            <label className="mt-5 block"><span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Short poster caption · safety filtered</span><input value={caption} maxLength={42} onChange={(event) => setCaption(event.target.value)} className="min-h-12 w-full border border-input bg-background px-4 text-sm font-bold uppercase text-foreground placeholder:text-muted-foreground" placeholder="TOO GLAM TO BEHAVE" /><span className={cn("mt-2 block text-[10px]", captionError ? "text-destructive" : "text-muted-foreground")}>{captionError ?? `${caption.length}/42 · Keep it cheeky, never explicit`}</span></label>
            <PunkButton size="lg" className="mt-5 w-full" disabled={pending || !snapshot || snapshot.account.sparks < 1 || Boolean(captionError) || (!chaos && selectedIds.length !== 6)} onClick={() => void craft()}>{pending ? <LoaderCircle className="size-5 animate-spin" /> : <Sparkles className="size-5" />}{pending ? "Forging your Putya" : snapshot?.account.sparks === 0 ? "Refill Sparks to craft" : "Generate & save · 1 Spark"}</PunkButton>

            <div className="mt-7 bg-primary p-5 text-primary-foreground clip-punk">
              <div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-wider"><Flame className="size-4" /> 02 / Today's drama</div>
              <h2 className="mt-4 font-display text-xl font-black uppercase tracking-[-0.04em]">{challenge?.title}</h2><p className="mt-2 text-sm font-medium leading-relaxed">{challenge?.prompt}</p>
              {questTrait && !submitted && <PunkButton variant="outline" size="sm" className="mt-4 w-full border-primary-foreground/50 text-primary-foreground" onClick={() => { setChaos(false); setActiveCategory(questTrait.category); setSelected((current) => ({ ...current, [questTrait.category]: questTrait.id })); toast(`${questTrait.name} equipped. Generate a new render, then claim the quest.`); }}><WandSparkles className="size-3.5" /> Equip {questTrait.name}</PunkButton>}
              <PunkButton variant="secondary" className="mt-5 w-full" disabled={submitted || submitting || !latestRender} onClick={() => void submitDrama()}>{submitting ? <LoaderCircle className="size-4 animate-spin" /> : submitted ? <Check className="size-4" /> : <Crown className="size-4" />}{submitted ? "Daily quest claimed" : latestRender ? `Use ${snapshot?.dailyQuest?.requiredTrait.name ?? "today's quest part"} · +250 +2 Sparks + rare` : "Craft a render before submitting"}</PunkButton>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2"><PunkButton variant="secondary" onClick={() => void share("telegram")}><Send className="size-4" /> Telegram {shared && "· claimed"}</PunkButton><PunkButton variant="secondary" onClick={() => void share("x")}><Share2 className="size-4" /> Post to X {shared && "· claimed"}</PunkButton></div>
          </section>
        </div>

        <section>
          <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">Your permanent collection</div><h2 className="mt-2 font-display text-3xl font-black uppercase tracking-[-0.05em]">The Putya vault.</h2><p className="mt-2 text-sm text-muted-foreground">{renders.length} saved {renders.length === 1 ? "render" : "renders"}. Share selectively for club votes; TON minting arrives at launch.</p></div><div className="text-[10px] font-bold uppercase tracking-wider text-acid">Rare and legendary frames glow</div></div>
          {renders.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{renders.map((render) => <RenderCard key={render.id} render={render} pending={visibilityPending === render.id} onVisibility={(isPublic) => void changeVisibility(render.id, isPublic)} />)}</div> : <div className="mt-6 border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Your first real AI Putya is one Spark away.</div>}
        </section>
      </AccountGate>
    </div>
  );
}
