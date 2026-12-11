import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Gift, LoaderCircle, PackageOpen, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { openStreakChest } from "@/lib/quest.functions";
import { chestLevelForStreak } from "@/lib/game";
import { clubFeedback } from "@/lib/experience";
import { useClubAccount } from "./club-account";
import { PunkButton } from "./ui/punk-button";

export function StreakChest() {
  const { snapshot, initData, updateSnapshot } = useClubAccount();
  const open = useServerFn(openStreakChest);
  const [pending, setPending] = useState(false);
  const level = chestLevelForStreak(snapshot?.account.streakDays ?? 1);
  const opened = snapshot?.chestOpenedToday ?? false;

  async function openChest() {
    if (!snapshot || opened) return;
    setPending(true);
    try {
      const result = await open({ data: { initData } });
      updateSnapshot(result.snapshot);
      const reward = result.result as { awarded?: boolean; level?: number; sparks?: number; trait?: { name?: string } | null };
      clubFeedback("success");
      if (reward.awarded) toast.success(`Day ${reward.level} chest: +${reward.sparks} Sparks${reward.trait?.name ? ` and ${reward.trait.name}` : ""}.`);
      else toast("Today's chest is already open. Come back after UTC midnight.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your streak chest cannot open yet.");
    } finally { setPending(false); }
  }

  return <section className="grid gap-6 border border-gold/40 bg-gold/5 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8 clip-punk">
    <div>
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gold"><Gift className="size-4" /> Seven-day streak chest</div>
      <h2 className="mt-3 font-display text-2xl font-black uppercase tracking-[-0.05em]">{opened ? "Loot secured. Streak alive." : `Day ${level} loot is waiting.`}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">Check in on consecutive UTC days to grow the box. Every level gives that many Sparks, rare parts begin at day 3, and day 7 drops a legendary. Miss a day and the chest restarts.</p>
      <div className="mt-5 flex gap-2" aria-label={`Streak chest level ${level} of 7`}>{Array.from({ length: 7 }, (_, index) => <span key={index} className={index < level ? "h-2 flex-1 bg-gold" : "h-2 flex-1 bg-secondary"} />)}</div>
    </div>
    <PunkButton variant={opened ? "secondary" : "acid"} size="lg" disabled={!snapshot || opened || pending} onClick={() => void openChest()}>{pending ? <LoaderCircle className="size-5 animate-spin" /> : opened ? <Check className="size-5" /> : <PackageOpen className="size-5" />}{!snapshot ? "Open in Telegram" : opened ? "Opened today" : <><Sparkles className="size-4" /> Open +{level} Sparks</>}</PunkButton>
  </section>;
}
