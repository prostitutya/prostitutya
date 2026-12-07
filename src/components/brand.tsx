import { Sparkles } from "lucide-react";
import putyaArt from "@/assets/putya-original.jpg.asset.json";
import { cn } from "@/lib/utils";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative size-10 shrink-0 overflow-hidden border border-primary/60 bg-primary/20 clip-punk">
        <img src={putyaArt.url} alt="" className="h-[150%] w-full object-cover object-top" />
      </div>
      <div>
        <div className="font-display text-sm font-black uppercase tracking-[-0.04em]">Putya's Club</div>
        {!compact && <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary">Not made to behave</div>}
      </div>
    </div>
  );
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-primary", className)}>
      <Sparkles className="size-3.5" aria-hidden="true" />
      {children}
    </div>
  );
}

export function PageTitle({ eyebrow, title, description, action }: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-4 font-display text-4xl font-black uppercase leading-[0.95] tracking-[-0.07em] text-balance md:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">{description}</p>
      </div>
      {action}
    </header>
  );
}
