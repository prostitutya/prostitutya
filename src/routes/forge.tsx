import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Download, Flame, Send, Share2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions, todaysChallenge } from "@/lib/club";
import { usePlayer, type MemeLook } from "@/components/player";
import { PutyaPortrait } from "@/components/putya-portrait";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { downloadPutyaMeme } from "@/lib/meme-export";
import putyaArt from "@/assets/putya-original.jpg.asset.json";
import { shareToTelegram, shareToX } from "@/lib/telegram";
import { utcDayKey } from "@/lib/points";

export const Route = createFileRoute("/forge")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Meme Forge & Character Studio — Putya's Club" },
      { name: "description", content: "Craft your Putya with glasses, auras and stickers, then turn today's drama into a shareable meme." },
      { property: "og:title", content: "The Putya Meme Forge" },
      { property: "og:description", content: "Craft a look. Caption the drama. Feed the timeline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgePage,
});

const options = {
  aura: [{ id: "hot", label: "Hot mess" }, { id: "acid", label: "Acid glam" }, { id: "ice", label: "Ice cold" }],
  eyewear: [{ id: "none", label: "Barefaced" }, { id: "shades", label: "Deal with it" }, { id: "hearts" , label: "Heart eyes" }, { id: "visor", label: "Cyber" }],
  headpiece: [{ id: "crown", label: "Crown" }, { id: "halo", label: "Fake halo" }, { id: "bolt", label: "Chaos bolt" }],
} as const;

function ForgePage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const player = usePlayer();
  const challenge = todaysChallenge(data.challenges);
  const today = utcDayKey();
  const submitted = player.submittedDays.includes(today);
  const shared = player.sharedDays.includes(today);
  const shareUrl = typeof window === "undefined" ? "" : `${window.location.origin}/?ref=${player.referralCode}`;
  const shareText = `I made this for Putya's daily drama: “${challenge?.title ?? "Too glam to behave"}”. Rate my bad decision. $putya`;

  function optionRow<K extends keyof typeof options>(label: string, key: K) {
    return (
      <div className="border-b border-border py-5">
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
        <div className="flex flex-wrap gap-2">
          {options[key].map((option) => {
            const selected = player.look[key] === option.id;
            return <PunkButton key={option.id} size="sm" variant={selected ? "primary" : "secondary"} onClick={() => player.updateLook({ [key]: option.id })}>{selected && <Check className="size-3" />}{option.label}</PunkButton>;
          })}
        </div>
      </div>
    );
  }

  function share(network: "telegram" | "x") {
    if (!shareUrl) return;
    if (network === "telegram") shareToTelegram(shareText, shareUrl);
    else shareToX(shareText, shareUrl);
    if (player.recordShare(today)) toast.success("+100 points for feeding the timeline.");
    else toast("Shared. Today's share points are already claimed.");
  }

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Character studio × meme forge" title="Craft your bad influence." description="Build a Putya with too much attitude, caption today's drama, then export it or throw it straight onto the timeline." />

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="relative xl:sticky xl:top-32 xl:self-start">
          <PutyaPortrait look={player.look} className="mx-auto aspect-[4/5] max-h-[720px] w-full border border-primary/40 shadow-[var(--shadow-neon)] clip-punk" />
          <div className="mt-3 flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground"><span>Live character preview</span><span className="text-acid">Original Putya art</span></div>
        </section>

        <section className="border border-border bg-card p-5 md:p-8 clip-punk">
          <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-primary"><Sparkles className="size-4" /> 01 / Style the troublemaker</div>
          <div className="mt-2 divide-y divide-border">
            {optionRow("Aura", "aura")}
            {optionRow("Eyewear", "eyewear")}
            {optionRow("Headpiece", "headpiece")}
          </div>
          <div className="grid gap-5 py-5 sm:grid-cols-2">
            <label className="block"><span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Meme caption</span><input value={player.look.caption} maxLength={42} onChange={(event) => player.updateLook({ caption: event.target.value })} className="min-h-12 w-full border border-input bg-background px-4 text-sm font-bold uppercase text-foreground placeholder:text-muted-foreground" placeholder="YOUR HOT TAKE" /></label>
            <label className="block"><span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">Corner sticker</span><input value={player.look.sticker} maxLength={20} onChange={(event) => player.updateLook({ sticker: event.target.value })} className="min-h-12 w-full border border-input bg-background px-4 text-sm font-bold uppercase text-foreground placeholder:text-muted-foreground" placeholder="MOST WANTED" /></label>
          </div>

          <div className="mt-2 bg-primary p-5 text-primary-foreground md:p-6 clip-punk">
            <div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-wider"><Flame className="size-4" /> 02 / Today's drama</div>
            <h2 className="mt-4 font-display text-xl font-black uppercase tracking-[-0.04em]">{challenge?.title}</h2>
            <p className="mt-2 text-sm font-medium leading-relaxed">{challenge?.prompt}</p>
            <PunkButton variant="secondary" className="mt-5 w-full" disabled={submitted} onClick={() => {
              if (player.completeChallenge(today)) toast.success("Entry submitted. +250 points. Putya approves.");
            }}>{submitted ? <><Check className="size-4" /> Entry submitted · +250</> : <>Submit today's entry · +250 <Share2 className="size-4" /></>}</PunkButton>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <PunkButton variant="outline" onClick={() => void downloadPutyaMeme(putyaArt.url, player.look).then(() => toast.success("Meme downloaded. Go make it viral.")).catch((error: Error) => toast.error(error.message))}><Download className="size-4" /> Download</PunkButton>
            <PunkButton variant="secondary" onClick={() => share("telegram")}><Send className="size-4" /> Telegram</PunkButton>
            <PunkButton variant="secondary" onClick={() => share("x")}><Share2 className="size-4" /> Post to X</PunkButton>
          </div>
          <p className="mt-3 text-center text-[10px] uppercase tracking-wider text-muted-foreground">{shared ? "Today's +100 share points claimed" : "First share each day earns +100 points"}</p>
        </section>
      </div>
    </div>
  );
}
