import { Crown, Zap } from "lucide-react";
import putyaArt from "@/assets/putya-original.jpg.asset.json";
export interface MemeLook {
  aura: "hot" | "ice" | "acid";
  eyewear: "shades" | "hearts" | "visor";
  headpiece: "none" | "halo" | "bolt" | "crown";
  sticker?: string;
  caption?: string;
}
import { cn } from "@/lib/utils";

const auraClasses = {
  hot: "bg-primary/25",
  acid: "bg-acid/20",
  ice: "bg-ice/20",
};

export function PutyaPortrait({ look, className, showCaption = true }: {
  look: MemeLook;
  className?: string;
  showCaption?: boolean;
}) {
  return (
    <div className={cn("noise-overlay relative isolate overflow-hidden bg-background", auraClasses[look.aura], className)}>
      <div className="grid-punk absolute inset-0 opacity-70" />
      <div className="absolute left-4 top-4 z-20 border border-foreground/30 bg-background/80 px-3 py-2 font-display text-[9px] uppercase tracking-[0.18em] backdrop-blur-sm">
        PUTYA / 001
      </div>
      <div className="absolute right-4 top-4 z-20 bg-acid px-3 py-2 font-display text-[9px] font-bold uppercase tracking-[0.12em] text-acid-foreground clip-tag">
        {look.sticker}
      </div>
      <img
        src={putyaArt.url}
        alt="Original Putya character with her crown, dark hair and hot-pink attitude"
        className="absolute inset-0 h-full w-full object-cover object-[center_19%] mix-blend-normal"
        draggable={false}
        loading="eager"
        fetchPriority="high"
      />
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-background via-background/55 to-transparent" />

      {look.eyewear === "shades" && (
        <svg viewBox="0 0 220 70" className="absolute left-1/2 top-[34%] z-10 w-[48%] -translate-x-1/2 text-foreground drop-shadow-lg" aria-hidden="true">
          <path fill="currentColor" d="M4 8h98l-8 42c-3 15-17 20-34 17S27 53 24 40L4 8Zm212 0h-98l8 42c3 15 17 20 34 17s33-14 36-27l20-32Z" />
          <path stroke="currentColor" strokeWidth="10" d="M98 17c8-7 16-7 24 0" />
          <path stroke="var(--primary)" strokeWidth="4" d="m22 20 57 32m-45-38 57 32m47-26 57 32m-45-38 57 32" opacity=".8" />
        </svg>
      )}
      {look.eyewear === "hearts" && (
        <svg viewBox="0 0 220 80" className="absolute left-1/2 top-[33%] z-10 w-[48%] -translate-x-1/2 text-primary drop-shadow-lg" aria-hidden="true">
          <path fill="currentColor" d="M50 69 9 35C-13 8 28-12 50 14 72-12 113 8 91 35L50 69Zm120 0-41-34c-22-27 19-47 41-21 22-26 63-12 41 21l-41 34Z" />
          <path stroke="currentColor" strokeWidth="8" d="M93 23h34" />
          <path fill="var(--foreground)" opacity=".75" d="m22 21 55 37H58L18 27Zm120 0 55 37h-19l-40-31Z" />
        </svg>
      )}
      {look.eyewear === "visor" && (
        <div className="absolute left-1/2 top-[34%] z-10 h-[7%] w-[53%] -translate-x-1/2 skew-x-[-8deg] border-2 border-ice bg-ice/35 shadow-[0_0_24px_var(--ice)] backdrop-blur-sm">
          <div className="h-full w-1/3 bg-ice/50" />
        </div>
      )}

      {look.headpiece === "halo" && (
        <div className="absolute left-1/2 top-[7%] z-10 h-[8%] w-[40%] -translate-x-1/2 rounded-[50%] border-4 border-gold shadow-[0_0_24px_var(--gold)]" />
      )}
      {look.headpiece === "bolt" && <Zap className="absolute left-[18%] top-[13%] z-10 size-12 fill-gold text-gold drop-shadow-lg" aria-hidden="true" />}
      {look.headpiece === "crown" && <Crown className="absolute bottom-[21%] right-[8%] z-10 size-8 rotate-12 fill-primary text-primary" aria-hidden="true" />}

      {showCaption && (
        <div className="absolute inset-x-0 bottom-0 z-20 p-5 md:p-7">
          <div className="font-display text-2xl font-black uppercase leading-[0.95] tracking-[-0.06em] text-foreground drop-shadow-md md:text-4xl">
            {look.caption || "SAY IT WITH YOUR CHEST"}
          </div>
          <div className="mt-3 flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            <span>Putya's Club</span>
            <span className="text-primary">$PUTYA / PRE-LAUNCH</span>
          </div>
        </div>
      )}
    </div>
  );
}
