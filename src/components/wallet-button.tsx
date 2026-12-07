import { useEffect } from "react";
import { useTonConnectUI, useTonWallet } from "@tonconnect/ui-react";
import { LogOut, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PunkButton } from "./ui/punk-button";

function shortAddress(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function WalletButton({ compact = false }: { compact?: boolean }) {
  const wallet = useTonWallet();
  const [tonConnectUI] = useTonConnectUI();

  useEffect(() => {
    if (wallet) toast.success("TON wallet locked in. Early-supporter rank activated.");
  }, [wallet]);

  if (wallet) {
    return (
      <PunkButton variant="secondary" size={compact ? "sm" : "default"} onClick={() => void tonConnectUI.disconnect()} aria-label="Disconnect TON wallet">
        <span className="size-2 rounded-full bg-acid shadow-[var(--shadow-acid)]" />
        <span>{shortAddress(wallet.account.address)}</span>
        <LogOut className="size-3.5" aria-hidden="true" />
      </PunkButton>
    );
  }

  return (
    <PunkButton variant="outline" size={compact ? "sm" : "default"} onClick={() => void tonConnectUI.openModal()}>
      <Wallet className="size-4" aria-hidden="true" />
      {compact ? "Connect" : "Connect TON"}
    </PunkButton>
  );
}
