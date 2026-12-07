import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import type { AccountSnapshot } from "@/lib/account";
import { getMyClubAccount, identifyClubAccount } from "@/lib/account.functions";
import { getTelegramWebApp } from "@/lib/telegram";

export type AccountStatus = "loading" | "ready" | "signed-out" | "error";

type ClubAccountContextValue = {
  snapshot: AccountSnapshot | null;
  status: AccountStatus;
  error: string | null;
  initData: string;
  updateSnapshot: (snapshot: AccountSnapshot) => void;
  refresh: () => Promise<void>;
};

const ClubAccountContext = createContext<ClubAccountContextValue | null>(null);

export function ClubAccountProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AccountSnapshot | null>(null);
  const [status, setStatus] = useState<AccountStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [initData, setInitData] = useState("");
  const fetchAccount = useServerFn(getMyClubAccount);

  useEffect(() => {
    const telegram = getTelegramWebApp();
    telegram?.ready();
    telegram?.expand();
    const rawInitData = telegram?.initData ?? "";
    setInitData(rawInitData);
    if (!rawInitData) {
      setStatus("signed-out");
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const referralCode = telegram?.initDataUnsafe?.start_param || params.get("ref") || null;
    void identifyClubAccount({ data: { initData: rawInitData, referralCode } })
      .then((result) => {
        setSnapshot(result.snapshot);
        setStatus("ready");
        if (result.streakDrop && typeof result.streakDrop === "object" && "name" in result.streakDrop) {
          toast.success(`Streak drop: ${String(result.streakDrop.name)} joined your collection.`);
        }
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Telegram sign-in failed. Reopen the mini app.");
        setStatus("error");
      });
  }, []);

  const updateSnapshot = useCallback((next: AccountSnapshot) => setSnapshot(next), []);
  const refresh = useCallback(async () => {
    if (!initData) return;
    const next = await fetchAccount({ data: { initData } });
    setSnapshot(next);
  }, [fetchAccount, initData]);

  const value = useMemo(() => ({ snapshot, status, error, initData, updateSnapshot, refresh }), [snapshot, status, error, initData, updateSnapshot, refresh]);
  return <ClubAccountContext.Provider value={value}>{children}</ClubAccountContext.Provider>;
}

export function useClubAccount() {
  const context = useContext(ClubAccountContext);
  if (!context) throw new Error("useClubAccount must be used inside ClubAccountProvider");
  return context;
}
