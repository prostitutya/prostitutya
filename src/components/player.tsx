import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getTelegramDisplayName, getTelegramWebApp } from "@/lib/telegram";
import { isPreviousUtcDay, pointsFor, utcDayKey } from "@/lib/points";

export type MemeLook = {
  aura: "hot" | "acid" | "ice";
  eyewear: "none" | "shades" | "hearts" | "visor";
  headpiece: "crown" | "halo" | "bolt";
  sticker: string;
  caption: string;
};

type PlayerState = {
  points: number;
  streak: number;
  displayName: string;
  referralCode: string;
  submittedDays: string[];
  sharedDays: string[];
  votedMemes: string[];
  ownedItems: string[];
  lastVisit: string | null;
  referredBy: string | null;
  look: MemeLook;
};

type PlayerContextValue = PlayerState & {
  hydrated: boolean;
  completeChallenge: (day: string) => boolean;
  recordShare: (day: string) => boolean;
  castVote: (memeId: string) => boolean;
  unlockItem: (slug: string) => void;
  updateLook: (look: Partial<MemeLook>) => void;
};

const defaultLook: MemeLook = {
  aura: "hot",
  eyewear: "shades",
  headpiece: "crown",
  sticker: "MOST WANTED",
  caption: "TOO GLAM TO BEHAVE",
};

const defaultState: PlayerState = {
  points: 0,
  streak: 1,
  displayName: "Guest Putya",
  referralCode: "PUTYA-GUEST",
  submittedDays: [],
  sharedDays: [],
  votedMemes: [],
  ownedItems: [],
  lastVisit: null,
  referredBy: null,
  look: defaultLook,
};

const PlayerContext = createContext<PlayerContextValue | null>(null);
const STORAGE_KEY = "putyas-club-player-v1";

function parseStoredPlayer(value: string | null): PlayerState {
  if (!value) return defaultState;
  try {
    const parsed = JSON.parse(value) as Partial<PlayerState>;
    return {
      ...defaultState,
      ...parsed,
      look: { ...defaultLook, ...parsed.look },
    };
  } catch {
    return defaultState;
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlayerState>(defaultState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const telegram = getTelegramWebApp();
    telegram?.ready();
    telegram?.expand();

    const stored = parseStoredPlayer(localStorage.getItem(STORAGE_KEY));
    const today = utcDayKey();
    const params = new URLSearchParams(window.location.search);
    const referral = params.get("ref")?.slice(0, 40) ?? null;
    const isNewDay = stored.lastVisit !== today;
    const keepsStreak = stored.lastVisit ? isPreviousUtcDay(stored.lastVisit) : false;

    setState({
      ...stored,
      displayName: stored.displayName === "Guest Putya" ? getTelegramDisplayName() : stored.displayName,
      referralCode: stored.referralCode === "PUTYA-GUEST"
        ? `PUTYA-${Math.random().toString(36).slice(2, 7).toUpperCase()}`
        : stored.referralCode,
      referredBy: stored.referredBy ?? referral,
      streak: isNewDay ? (keepsStreak ? stored.streak + 1 : 1) : stored.streak,
      points: isNewDay && stored.lastVisit ? stored.points + pointsFor("streak") : stored.points,
      lastVisit: today,
    });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [hydrated, state]);

  const completeChallenge = useCallback((day: string) => {
    let awarded = false;
    setState((current) => {
      if (current.submittedDays.includes(day)) return current;
      awarded = true;
      return {
        ...current,
        points: current.points + pointsFor("meme"),
        submittedDays: [...current.submittedDays, day],
      };
    });
    return awarded;
  }, []);

  const recordShare = useCallback((day: string) => {
    let awarded = false;
    setState((current) => {
      if (current.sharedDays.includes(day)) return current;
      awarded = true;
      return {
        ...current,
        points: current.points + pointsFor("share"),
        sharedDays: [...current.sharedDays, day],
      };
    });
    return awarded;
  }, []);

  const castVote = useCallback((memeId: string) => {
    let awarded = false;
    setState((current) => {
      if (current.votedMemes.includes(memeId)) return current;
      awarded = true;
      return {
        ...current,
        points: current.points + pointsFor("vote"),
        votedMemes: [...current.votedMemes, memeId],
      };
    });
    return awarded;
  }, []);

  const unlockItem = useCallback((slug: string) => {
    setState((current) => current.ownedItems.includes(slug) ? current : {
      ...current,
      ownedItems: [...current.ownedItems, slug],
    });
  }, []);

  const updateLook = useCallback((look: Partial<MemeLook>) => {
    setState((current) => ({ ...current, look: { ...current.look, ...look } }));
  }, []);

  const value = useMemo(() => ({
    ...state,
    hydrated,
    completeChallenge,
    recordShare,
    castVote,
    unlockItem,
    updateLook,
  }), [state, hydrated, completeChallenge, recordShare, castVote, unlockItem, updateLook]);

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer must be used inside PlayerProvider");
  return context;
}
