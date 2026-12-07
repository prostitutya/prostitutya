import { Crown, Globe2, Lock, Vote } from "lucide-react";
import type { PutyaRender } from "@/lib/account";
import { cn } from "@/lib/utils";
import { PunkButton } from "./ui/punk-button";

export function rarityFrame(rarity: "common" | "rare" | "legendary") {
  return rarity === "legendary" ? "border-gold/70 shadow-[var(--shadow-legendary)]" : rarity === "rare" ? "border-ice/60 shadow-[var(--shadow-rare)]" : "border-border";
}

export function RenderCard({ render, onVisibility, pending = false }: { render: PutyaRender; onVisibility?: (isPublic: boolean) => void; pending?: boolean }) {
  if (!render.imageUrl) return null;
  return (
    <article className={cn("overflow-hidden border bg-card clip-punk", rarityFrame(render.rarity))}>
      <div className="relative aspect-[2/3] bg-background">
        <img src={render.imageUrl} alt={`AI-crafted ${render.rarity} Putya: ${render.recipe.map((trait) => trait.name).join(", ")}`} className="h-full w-full object-cover" loading="lazy" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5 bg-background/90 px-3 py-2 font-display text-[9px] font-bold uppercase tracking-wider text-gold backdrop-blur-sm"><Crown className="size-3" /> {render.rarity}</div>
        {render.caption && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/75 to-transparent p-4 pt-12 font-display text-lg font-black uppercase leading-tight tracking-[-0.04em]">{render.caption}</div>}
      </div>
      <div className="p-4">
        <div className="flex flex-wrap gap-1.5">{render.recipe.map((trait) => <span key={trait.id} className={cn("border border-border px-2 py-1 text-[8px] font-bold uppercase tracking-wider", trait.rarity === "legendary" ? "text-gold" : trait.rarity === "rare" ? "text-ice" : "text-muted-foreground")}>{trait.name}</span>)}</div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><Vote className="size-3.5 text-primary" /> {render.voteCount} votes</span>
          {onVisibility && <PunkButton size="sm" variant={render.isPublic ? "secondary" : "outline"} disabled={pending} onClick={() => onVisibility(!render.isPublic)}>{render.isPublic ? <Globe2 className="size-3.5" /> : <Lock className="size-3.5" />}{render.isPublic ? "In the club" : "Share to club"}</PunkButton>}
        </div>
        <p className="mt-3 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">TON collectible eligibility · Mint at launch</p>
      </div>
    </article>
  );
}
