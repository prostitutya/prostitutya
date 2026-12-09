import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useTonConnectUI, useTonWallet } from "@tonconnect/ui-react";
import { useEffect, useState } from "react";
import { Activity, ArrowDown, ArrowUpRight, Check, Copy, Flame, Heart, LoaderCircle, RefreshCw, ShieldAlert, Wallet } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import putyaArt from "@/assets/putya-original.jpg.asset.json";
import { PunkButton } from "@/components/ui/punk-button";
import { WalletButton } from "@/components/wallet-button";
import { useClubAccount } from "@/components/club-account";
import { heartQueryOptions } from "@/lib/heart.query";
import { getHeartSwapResult, getHeartWalletBalance, prepareHeartSwap, quoteHeartSwap } from "@/lib/heart.functions";
import { HEART_ADDRESS, quoteExpired, type HeartQuote } from "@/lib/heart";

export const Route = createFileRoute("/heart")({
  loader: ({ context }) => context.queryClient.ensureQueryData(heartQueryOptions),
  head: () => ({ meta: [
    { title: "Pump My Heart — Locket Pulse | Putya's Club" },
    { name: "description", content: "Follow Heart Locket's live market pulse, inspect on-chain receipts and review wallet-confirmed swaps through swap.coffee." },
    { property: "og:title", content: "Pump My Heart — Putya's Locket Pulse" },
    { property: "og:description", content: "Live Locket liquidity, volume and holders. Transparent receipts and optional wallet-confirmed swaps." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: HeartPage,
});

function usd(value: number | null, precision = 2) { return value === null ? "Unavailable" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: precision, minimumFractionDigits: precision }).format(value); }
function qty(value: number | null) { return value === null ? "Unavailable" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value); }
function units(value: string | null) { return value === null ? "Unavailable" : qty(Number(value) / 1e9); }
function explorer(address: string) { return `https://tonviewer.com/${address}`; }

function HeartPage() {
  const { data, refetch, isFetching } = useSuspenseQuery(heartQueryOptions);
  return <div className="space-y-8">
    <section className="heart-scene relative isolate overflow-hidden border-b border-primary/40">
      <img src={putyaArt.url} alt="Putya, the original punk-glam troublemaker" className="absolute inset-0 -z-20 h-full w-full object-cover object-right" />
      <div className="heart-scrim absolute inset-0 -z-10" />
      <div className="relative flex min-h-[390px] max-w-2xl flex-col justify-center px-5 py-9 md:px-10">
        <div className="flex items-center gap-2 text-xs font-bold uppercase text-acid"><Activity className="size-4" /> Putya’s Locket pulse</div>
        <h1 className="mt-5 font-display text-4xl font-black uppercase leading-tight md:text-6xl">Pump<br />my <span className="text-primary">heart.</span></h1>
        <p className="mt-5 max-w-[280px] text-base font-medium text-foreground md:max-w-sm">“A little chaos. A little Locket.<br />Make my heart skip a beat?”</p>
        <div className="mt-6 flex items-center gap-3 text-xs text-muted-foreground"><Heart className="heart-beat size-7 fill-primary text-primary" /><span>Heart Locket · not $putya</span></div>
      </div>
    </section>

    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><div className="flex items-center gap-2 text-xs font-bold uppercase text-primary"><span className="size-2 rounded-full bg-acid" /> Live market pulse</div><p className="mt-1 text-xs text-muted-foreground">swap.coffee · TONAPI · DEX Screener / {new Date(data.fetchedAt).toISOString().slice(11, 19)} UTC</p></div>
      <PunkButton variant="ghost" size="sm" title="Refresh market data" aria-label="Refresh market data" onClick={() => void refetch()} disabled={isFetching}><RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /></PunkButton>
    </div>
    {data.errors.length > 0 && <p role="status" className="border-l-2 border-gold pl-3 text-xs text-gold">{data.errors.join(" · ")}. Available sources are still shown.</p>}
    <section className="grid grid-cols-2 gap-x-5 gap-y-6 border-y border-border py-6 md:grid-cols-4">
      {[
        ["Locket price", usd(data.price, 8), data.change24h === null ? "24h change unavailable" : `${data.change24h > 0 ? "+" : ""}${data.change24h.toFixed(2)}% / 24h`],
        ["Liquidity", usd(data.liquidity), "Across indexed pools"],
        ["Volume / 24h", usd(data.volume), "Buys + sells"],
        ["Holders", qty(data.holders), "TONAPI indexed holders"],
      ].map(([label, value, sub]) => <div key={label} className="min-w-0"><div className="text-[10px] font-bold uppercase text-muted-foreground">{label}</div><div className="mt-2 break-words font-display text-base font-bold md:text-xl">{value}</div><div className="mt-2 text-[10px] text-muted-foreground">{sub}</div></div>)}
    </section>

    <div className="grid items-start gap-8 xl:grid-cols-[1.2fr_0.8fr]">
      <section className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-lg font-bold uppercase">The heartbeat</h2><a className="inline-flex items-center gap-1 text-xs text-primary hover:underline" href={`https://dexscreener.com/ton/${HEART_ADDRESS}`} target="_blank" rel="noreferrer">Full chart <ArrowUpRight className="size-3" /></a></div>
        <div className="h-[240px] w-full border-b border-border md:h-[320px]" aria-label="Heart Locket price history in USD">
          {data.chart.length > 1 ? <ResponsiveContainer width="100%" height="100%"><LineChart data={data.chart} margin={{ top: 15, right: 5, bottom: 5, left: 0 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="time" tickFormatter={(t: number) => new Date(t).toISOString().slice(5, 10)} stroke="var(--muted-foreground)" minTickGap={45} tick={{ fontSize: 10 }} /><YAxis hide domain={["auto", "auto"]} /><Tooltip formatter={(v: number) => [usd(v, 8), "Locket"]} labelFormatter={(t) => new Date(Number(t)).toISOString().replace("T", " ").slice(0, 16) + " UTC"} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--foreground)" }} /><Line type="monotone" dataKey="price" stroke="var(--primary)" strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Price history unavailable</div>}
        </div>
        <p className="text-[10px] text-muted-foreground">TONAPI price history · {data.chart.length > 0 ? `${new Date(data.chart[0]?.time ?? 0).toISOString().slice(0, 10)} — ${new Date(data.chart.at(-1)?.time ?? 0).toISOString().slice(0, 10)}` : "No indexed points"}</p>
        <div className="grid grid-cols-2 gap-5 border-b border-border pb-6"><div><div className="text-xs text-acid">Buy volume / 24h</div><div className="mt-2 font-display text-xl font-bold">{usd(data.buyVolume)}</div></div><div><div className="text-xs text-primary">Sell volume / 24h</div><div className="mt-2 font-display text-xl font-bold">{usd(data.sellVolume)}</div></div></div>
        <div className="grid grid-cols-2 gap-5">{[["Total supply", `${units(data.supply)} Locket`], ["FDV", usd(data.fdv)], ["Provider market cap", usd(data.marketCap)], ["Verification / swap.coffee", data.verification ?? "Unavailable"]].map(([label, value]) => <div key={label}><div className="text-[10px] uppercase text-muted-foreground">{label}</div><div className="mt-2 break-words text-sm font-bold">{value}</div></div>)}</div>
        <p className="text-xs leading-relaxed text-muted-foreground">Market cap is the provider’s reported figure, not an independently verified circulating-supply valuation. Provider verification labels differ.</p>
        <section className="border-t border-border pt-6"><h3 className="text-xs font-bold uppercase text-ice">Indexed pools / 24h activity</h3>{data.pools.length === 0 ? <p className="mt-3 text-xs text-muted-foreground">Pool activity unavailable</p> : data.pools.map((pool) => <a key={pool.address} href={explorer(pool.address)} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-between gap-4 border-b border-border pb-4"><div><div className="text-sm font-bold uppercase">{pool.dex}</div><div className="mt-1 text-xs text-muted-foreground">{qty(pool.buys)} buys · {qty(pool.sells)} sells · {usd(pool.liquidity)} liquidity</div></div><ArrowUpRight className="size-4 shrink-0 text-ice" /></a>)}</section>
      </section>
      <HeartSwap lowLiquidity={data.liquidity !== null && data.liquidity < 10_000} />
    </div>

    <section className="border-y border-border py-7">
      <div className="flex items-center gap-2 text-xs font-bold uppercase text-gold"><Flame className="size-4" /> Receipts, not promises</div>
      <div className="mt-6 grid gap-7 md:grid-cols-3">
        <div><h3 className="text-xs font-bold uppercase text-muted-foreground">Zero-address holdings</h3><div className="mt-3 font-display text-2xl font-bold text-gold">{units(data.zeroBalance)}</div><p className="mt-2 text-xs text-muted-foreground">Locket held by the zero-address jetton wallet. This does not reduce the master contract’s total supply.</p>{data.zeroWallet && <a href={explorer(data.zeroWallet)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-gold">Inspect wallet <ArrowUpRight className="size-3" /></a>}</div>
        <div><h3 className="text-xs font-bold uppercase text-muted-foreground">Supply-reducing burns</h3><div className="mt-3 font-display text-xl font-bold">Not verified</div><p className="mt-2 text-xs leading-relaxed text-muted-foreground">A verified burn-message history is needed. Zero-address holdings are shown separately, not counted as supply burns.</p></div>
        <div><h3 className="text-xs font-bold uppercase text-muted-foreground">Heart’s existing rewards</h3><div className="mt-3 font-display text-xl font-bold">Not verified</div><p className="mt-2 text-xs leading-relaxed text-muted-foreground">Distributor contracts and payout rules have not been established. No transfers are counted as rewards until their source is verified.</p></div>
      </div>
    </section>
    <section className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><div className="text-[10px] font-bold uppercase text-primary">Heart Locket master contract</div><a href={explorer(HEART_ADDRESS)} target="_blank" rel="noreferrer" className="mt-2 block break-all font-mono text-xs text-muted-foreground hover:text-primary">{HEART_ADDRESS}</a></div><PunkButton variant="ghost" size="sm" aria-label="Copy Heart Locket contract" title="Copy contract" onClick={() => void navigator.clipboard.writeText(HEART_ADDRESS).then(() => toast.success("Heart Locket contract copied."))}><Copy className="size-4" /></PunkButton></section>
    <p className="max-w-4xl text-xs leading-relaxed text-muted-foreground">Swapping is optional and never awards club points. Locket is a separate live token; $putya remains pre-launch. Token prices can fall and low liquidity can amplify losses. No profit, payout or eligibility is promised.</p>
  </div>;
}

function HeartSwap({ lowLiquidity }: { lowLiquidity: boolean }) {
  const [tonConnect] = useTonConnectUI();
  const wallet = useTonWallet();
  const { snapshot, initData } = useClubAccount();
  const quoteFn = useServerFn(quoteHeartSwap), prepareFn = useServerFn(prepareHeartSwap);
  const balanceFn = useServerFn(getHeartWalletBalance), resultFn = useServerFn(getHeartSwapResult);
  const [amount, setAmount] = useState("1"), [slippage, setSlippage] = useState(0.01);
  const [quote, setQuote] = useState<HeartQuote | null>(null);
  const [prepared, setPrepared] = useState<Awaited<ReturnType<typeof prepareHeartSwap>> | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "review" | "signing" | "submitted" | "cancelled">("idle");
  const [routeId, setRouteId] = useState<number | null>(null), [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const address = wallet?.account.address;
  const balance = useQuery({ queryKey: ["heart-wallet-balance", address], queryFn: () => address ? balanceFn({ data: { address } }) : Promise.resolve(null), enabled: Boolean(address), staleTime: 30_000 });
  const settlement = useQuery({ queryKey: ["heart-settlement", routeId], queryFn: () => routeId ? resultFn({ data: { routeId } }) : Promise.resolve(null), enabled: routeId !== null, refetchInterval: (q) => q.state.data?.terminal ? false : 5000, retry: false });
  const expired = quote ? quoteExpired(quote.expiresAt, now) : false;
  const unsettled = routeId !== null && settlement.data?.state !== "confirmed" && settlement.data?.state !== "failed" && settlement.data?.state !== "partial";
  function clearQuote() { setQuote(null); setPrepared(null); setError(null); }
  async function getQuote() {
    setBusy(true); setError(null); setPrepared(null);
    try { setQuote(await quoteFn({ data: { amount: Number(amount), slippage } })); setPhase("idle"); }
    catch (e) { setQuote(null); setError(e instanceof Error ? e.message : "No quote available. Try again."); }
    finally { setBusy(false); }
  }
  async function prepare() {
    if (!quote || !address || !initData || expired) return;
    setBusy(true); setError(null);
    try { setPrepared(await prepareFn({ data: { initData, address, ticket: quote.ticket } })); setPhase("review"); }
    catch (e) { setError(e instanceof Error ? e.message : "Swap could not be prepared."); }
    finally { setBusy(false); }
  }
  async function confirm() {
    if (!prepared || !quote || expired || !address || wallet?.account.chain !== "-239") return;
    setBusy(true); setPhase("signing"); setError(null);
    try {
      await tonConnect.sendTransaction({ validUntil: prepared.validUntil, network: "-239", from: address, messages: prepared.messages });
      setRouteId(prepared.routeId); setPhase("submitted"); setPrepared(null); setQuote(null); void balance.refetch();
    } catch (e) { setPhase("cancelled"); setPrepared(null); setError(e instanceof Error ? e.message : "Wallet confirmation cancelled or failed. No settlement is confirmed."); }
    finally { setBusy(false); }
  }
  return <section className="min-w-0 border border-primary/40 bg-surface p-5 md:p-7">
    <div className="flex items-center justify-between"><h2 className="font-display text-xl font-black uppercase">A little Locket?</h2><Heart className="size-6 fill-primary text-primary" /></div>
    <p className="mt-2 text-xs text-muted-foreground">Wallet-confirmed swap · powered by swap.coffee</p>
    <label className="mt-6 block text-xs font-bold uppercase text-muted-foreground" htmlFor="heart-amount">You pay / {quote?.nativeSymbol ?? "Native coin"}</label>
    <div className="mt-2 flex items-center gap-2 border border-input bg-background p-4"><input id="heart-amount" className="min-w-0 flex-1 bg-transparent font-display text-2xl font-bold outline-none" type="number" min="0.000000001" step="any" inputMode="decimal" value={amount} disabled={busy || unsettled} onChange={(e) => { setAmount(e.target.value); clearQuote(); }} /><span className="text-xs font-bold text-ice">{quote?.nativeSymbol ?? "Native"}</span></div>
    <div className="mt-2 text-[10px] text-muted-foreground">Wallet balance: {balance.data ? `${qty(balance.data.balance)} native coins` : address ? "Unavailable" : "Connect a wallet"}</div>
    <div className="flex justify-center py-3"><ArrowDown className="size-5 text-primary" /></div>
    <div className="border border-border bg-background p-4"><div className="text-[10px] uppercase text-muted-foreground">You receive / estimated</div><div className="mt-2 break-words font-display text-2xl font-bold text-primary">{quote ? qty(quote.output) : "—"} <span className="text-xs">Locket</span></div></div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Slippage</span><div className="flex gap-1" role="group" aria-label="Slippage tolerance">{[0.005, 0.01, 0.03].map((n) => <PunkButton key={n} variant={slippage === n ? "primary" : "secondary"} size="sm" disabled={busy || unsettled} aria-pressed={slippage === n} onClick={() => { setSlippage(n); clearQuote(); }}>{n * 100}%</PunkButton>)}</div></div>
    {quote && <dl className="mt-5 space-y-3 border-y border-border py-4 text-xs">{[
      ["Quoted route", quote.route.map((s) => s === "stonfi" ? "STON.fi" : s === "dedust" ? "DeDust" : s).join(" → ")],
      ["Minimum received", `${qty(quote.minimum)} Locket`], ["Price impact", `${(quote.priceImpact * 100).toFixed(2)}%`],
      ["Recommended transaction gas", `${qty(quote.gas)} ${quote.nativeSymbol}`], ["Provider extra fees", `${qty(quote.providerFees)} ${quote.nativeSymbol}`],
      ["App fee", "0"], ["Quote expires", expired ? "Expired — refresh quote" : `${Math.max(0, Math.ceil((quote.expiresAt - now) / 1000))}s`],
    ].map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}<p className="text-[10px] text-muted-foreground">Pool fees are included in the quoted output. Actual network gas may differ from the recommendation.</p></dl>}
    {(lowLiquidity || (quote && quote.priceImpact > 0.03)) && <div className="mt-5 flex items-start gap-2 border-l-2 border-gold pl-3 text-xs leading-relaxed text-gold"><ShieldAlert className="mt-0.5 size-4 shrink-0" /><span>{lowLiquidity ? "Low liquidity: even small swaps can move the price. " : ""}{quote && quote.priceImpact > 0.03 ? "This quote has high price impact. " : ""}Review minimum received and gas carefully.</span></div>}
    <PunkButton className="mt-5 w-full" variant="secondary" disabled={busy || unsettled || !(Number(amount) > 0)} onClick={() => void getQuote()}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}{quote ? "Refresh quote" : "Get live quote"}</PunkButton>
    {quote && !prepared && <div className="mt-3">{!snapshot || !wallet ? <WalletButton /> : <PunkButton className="w-full" disabled={busy || expired || unsettled || wallet.account.chain !== "-239"} onClick={() => void prepare()}><Wallet className="size-4" /> Review wallet transaction</PunkButton>}</div>}
    {prepared && <div className="mt-5 border-t border-primary/40 pt-4"><div className="text-xs font-bold text-acid">Final wallet review</div><p className="mt-2 text-xs">Total outgoing: {qty(Number(prepared.totalDebit) / 1e9)} {quote?.nativeSymbol} / {prepared.messages.length} message(s), including forwarded gas.</p><p className="mt-2 text-[10px] text-muted-foreground">Recipient pools and payloads are shown in your wallet. Only confirm if they match your intended swap.</p><PunkButton className="mt-4 w-full" disabled={busy || expired} onClick={() => void confirm()}><Check className="size-4" /> Confirm in wallet</PunkButton><PunkButton variant="ghost" className="mt-2 w-full" disabled={busy} onClick={() => { setPrepared(null); setPhase("idle"); }}>Cancel review</PunkButton></div>}
    {wallet && wallet.account.chain !== "-239" && <p className="mt-3 text-xs text-gold">Connect a mainnet wallet to swap.</p>}
    {routeId && <div role="status" className="mt-5 border-t border-border pt-4 text-xs"><div className="font-bold text-ice">{settlement.data?.state === "confirmed" ? "Swap confirmed by on-chain route tracking" : settlement.data?.state === "partial" ? "Partially complete — some assets may have been returned" : settlement.data?.state === "failed" ? "Swap failed — inspect wallet returns" : "Submitted — awaiting on-chain settlement"}</div><p className="mt-2 text-muted-foreground">Route #{routeId}. Wallet approval alone is not confirmation.{settlement.isError ? " Tracking is temporarily unavailable; check your wallet." : ""}</p><PunkButton variant="ghost" size="sm" className="mt-2" onClick={() => void settlement.refetch()}><RefreshCw className="size-3" /> Check settlement</PunkButton>{address && <a className="ml-2 text-primary" href={explorer(address)} target="_blank" rel="noreferrer">Wallet receipts ↗</a>}</div>}
    {phase === "cancelled" && <p role="status" className="mt-3 text-xs text-gold">Wallet request cancelled or failed. No completed swap has been verified.</p>}
    {error && <p role="alert" className="mt-4 break-words text-xs text-destructive">{error}</p>}
    {!initData && <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Open Putya’s Club from its Telegram bot to verify your account and wallet. Live quotes remain public.</p>}
  </section>;
}