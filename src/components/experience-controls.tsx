import { useEffect, useState } from "react";
import { Expand, MonitorDown, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { addPutyaToHomeScreen, requestPutyaFullscreen } from "@/lib/telegram";
import { clubSoundEnabled, setClubSoundEnabled } from "@/lib/experience";

const buttonClass = "flex size-9 items-center justify-center border border-border bg-background/90 text-muted-foreground transition-colors hover:border-primary hover:text-primary";

export function ExperienceControls() {
  const [sound, setSound] = useState(false);
  useEffect(() => setSound(clubSoundEnabled()), []);
  return <div className="flex items-center gap-1" aria-label="Mini App controls">
    <button className={buttonClass} title={sound ? "Mute club sounds" : "Enable club sounds"} aria-label={sound ? "Mute club sounds" : "Enable club sounds"} aria-pressed={sound} onClick={() => { const next = !sound; setClubSoundEnabled(next); setSound(next); }}>{sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}</button>
    <button className={buttonClass} title="Enter fullscreen" aria-label="Enter fullscreen" onClick={() => { void requestPutyaFullscreen().then((opened) => { if (!opened) toast("Fullscreen is not available in this browser."); }).catch(() => toast("Your browser declined fullscreen. Try the Telegram menu instead.")); }}><Expand className="size-4" /></button>
    <button className={buttonClass} title="Add to home screen" aria-label="Add to home screen" onClick={() => { if (!addPutyaToHomeScreen()) toast("Use your browser menu and choose Add to Home Screen."); }}><MonitorDown className="size-4" /></button>
  </div>;
}
