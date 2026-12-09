import { getTelegramWebApp } from "./telegram";

let audioContext: AudioContext | null = null;

export function clubSoundEnabled() {
  return typeof window !== "undefined" && window.localStorage.getItem("putya-sound") === "on";
}

export function setClubSoundEnabled(enabled: boolean) {
  window.localStorage.setItem("putya-sound", enabled ? "on" : "off");
}

export function playClubSound(kind: "tap" | "success" = "tap") {
  if (!clubSoundEnabled()) return;
  try {
    audioContext ??= new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(kind === "success" ? 520 : 240, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(kind === "success" ? 880 : 320, audioContext.currentTime + 0.09);
    gain.gain.setValueAtTime(0.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.11);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.12);
  } catch { /* Audio is optional on restricted browsers. */ }
}

export function clubFeedback(kind: "tap" | "success" = "tap") {
  const haptics = getTelegramWebApp()?.HapticFeedback;
  if (kind === "success") haptics?.notificationOccurred("success");
  else haptics?.impactOccurred("light");
  playClubSound(kind);
}
