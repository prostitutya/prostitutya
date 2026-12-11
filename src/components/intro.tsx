import { useEffect, useState } from "react";
import { ArrowRight, Crown, Gift, Users, WandSparkles, X } from "lucide-react";
import { PunkButton } from "./ui/punk-button";
import { clubFeedback } from "@/lib/experience";

const steps = [
  { icon: WandSparkles, eyebrow: "01 / Forge", title: "Make your bad influence.", copy: "Mix six collectible parts and spend one Spark on a unique AI Putya. Your gallery stays private until you share it." },
  { icon: Crown, eyebrow: "02 / Battle & climb", title: "Crown the chaos.", copy: "Enter the daily bracket, swipe votes and join a gang for bonus battle points. Every score is verified on the server." },
  { icon: Gift, eyebrow: "03 / Win & recruit", title: "Real gifts. Loud receipts.", copy: "Daily and weekly winners earn traits and Telegram Gifts when the bot is funded. Share your card, recruit friends and grow your gang." },
];

export function FirstTimeIntro() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  useEffect(() => { if (!window.localStorage.getItem("putya-intro-v1")) setVisible(true); }, []);
  function close() { window.localStorage.setItem("putya-intro-v1", "done"); clubFeedback("success"); setVisible(false); }
  if (!visible) return null;
  const current = steps[step]!;
  return <div className="fixed inset-0 z-[100] flex items-end justify-center bg-background/85 p-4 backdrop-blur-xl md:items-center" role="dialog" aria-modal="true" aria-label="Welcome to Putya's Club">
    <section className="grid w-full max-w-3xl overflow-hidden border border-primary/50 bg-card shadow-[var(--shadow-neon)] md:grid-cols-[0.7fr_1fr] clip-punk">
      <div className="grid-punk hidden flex-col justify-between bg-primary p-7 text-primary-foreground md:flex"><Users className="size-10" /><div className="font-display text-4xl font-black uppercase leading-[0.9]">One club.<br />One glorious<br />loop.</div><p className="text-xs font-bold uppercase tracking-widest">Forge → battle → gifts → recruit</p></div>
      <div className="p-6 md:p-9"><div className="flex items-center justify-between"><div className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">{current.eyebrow}</div><button aria-label="Skip intro" onClick={close} className="text-muted-foreground hover:text-primary"><X className="size-5" /></button></div><current.icon className="mt-10 size-10 text-primary" /><h2 className="mt-5 font-display text-3xl font-black uppercase leading-[0.95] tracking-[-0.06em]">{current.title}</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">{current.copy}</p><div className="mt-8 flex items-center justify-between gap-4"><div className="flex gap-2">{steps.map((item, index) => <span key={item.eyebrow} className={index === step ? "h-1.5 w-8 bg-primary" : "h-1.5 w-4 bg-secondary"} />)}</div><PunkButton onClick={() => { if (step === steps.length - 1) close(); else setStep(step + 1); }}>{step === steps.length - 1 ? "Enter the club" : "Next"}<ArrowRight className="size-4" /></PunkButton></div></div>
    </section>
  </div>;
}
