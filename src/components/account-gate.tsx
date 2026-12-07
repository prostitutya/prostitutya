import { LoaderCircle, Send, ShieldCheck } from "lucide-react";
import { useClubAccount } from "./club-account";

export function AccountGate({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  const { status, error } = useClubAccount();
  if (status === "ready") return <>{children}</>;
  if (status === "loading") return <div className="flex min-h-32 items-center justify-center gap-3 border border-border bg-card p-6 text-xs font-bold uppercase tracking-wider text-muted-foreground clip-punk"><LoaderCircle className="size-5 animate-spin text-primary" /> Opening your club account</div>;
  return (
    <div className={compact ? "border border-primary/35 bg-primary/10 p-5 clip-punk" : "border border-primary/35 bg-primary/10 p-6 md:p-10 clip-punk"}>
      {status === "error" ? <ShieldCheck className="size-7 text-primary" /> : <Send className="size-7 text-primary" />}
      <h2 className="mt-4 font-display text-xl font-black uppercase tracking-[-0.04em]">{status === "error" ? "Sign-in needs another take." : "Your collection lives in Telegram."}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{error ?? "Launch Putya's Club from its Telegram bot to verify your account, earn trusted points, roll traits and save AI renders. Browsing the club is still open to everyone."}</p>
    </div>
  );
}
