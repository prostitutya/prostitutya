import { useEffect, useState } from "react";
import { useTonConnectUI, useTonWallet } from "@tonconnect/ui-react";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, LogOut, ShieldCheck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PunkButton } from "./ui/punk-button";
import { useClubAccount } from "./club-account";
import { linkTonWallet, requestWalletChallenge } from "@/lib/account.functions";

function shortAddress(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function WalletButton({ compact = false }: { compact?: boolean }) {
  const wallet = useTonWallet();
  const [tonConnectUI] = useTonConnectUI();
  const { snapshot, initData, updateSnapshot } = useClubAccount();
  const challenge = useServerFn(requestWalletChallenge);
  const link = useServerFn(linkTonWallet);
  const [pending, setPending] = useState(false);

  const linkedAddress = snapshot?.account.tonAddress;
  const unverifiedWallet = wallet && !linkedAddress;

  useEffect(() => {
    if (!wallet || !initData || linkedAddress || pending) return;
    const proof = wallet.connectItems?.tonProof;
    const publicKey = wallet.account.publicKey;
    if (!proof || proof.name !== "ton_proof" || !("proof" in proof) || !publicKey) return;
    setPending(true);
    void link({ data: {
      initData,
      address: wallet.account.address,
      chain: "-239",
      publicKey,
      walletStateInit: wallet.account.walletStateInit,
      proof: proof.proof,
    } }).then((next) => {
      updateSnapshot(next);
      toast.success("TON wallet verified. Your supporter rank is locked in.");
    }).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Wallet verification failed.");
    }).finally(() => setPending(false));
  }, [wallet, initData, linkedAddress, pending, link, updateSnapshot]);

  async function connect() {
    if (!initData) {
      toast.error("Open the club from its Telegram bot before linking a reward wallet.");
      return;
    }
    setPending(true);
    tonConnectUI.setConnectRequestParameters({ state: "loading" });
    try {
      const result = await challenge({ data: { initData } });
      tonConnectUI.setConnectRequestParameters({ state: "ready", value: { tonProof: result.payload } });
      await tonConnectUI.openModal();
    } catch (error) {
      tonConnectUI.setConnectRequestParameters(null);
      toast.error(error instanceof Error ? error.message : "Wallet verification could not start.");
    } finally {
      setPending(false);
    }
  }

  async function reconnect() {
    await tonConnectUI.disconnect();
    await connect();
  }

  if (wallet && linkedAddress) {
    return (
      <PunkButton variant="secondary" size={compact ? "sm" : "default"} onClick={() => void tonConnectUI.disconnect()} aria-label="Disconnect verified TON wallet">
        <ShieldCheck className="size-4 text-acid" />
        <span>{shortAddress(linkedAddress)}</span>
        <LogOut className="size-3.5" aria-hidden="true" />
      </PunkButton>
    );
  }

  return (
    <PunkButton variant="outline" size={compact ? "sm" : "default"} disabled={pending} onClick={() => void (unverifiedWallet ? reconnect() : connect())}>
      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Wallet className="size-4" aria-hidden="true" />}
      {pending ? "Verifying" : unverifiedWallet ? "Verify TON" : compact ? "Connect" : "Verify TON wallet"}
    </PunkButton>
  );
}
