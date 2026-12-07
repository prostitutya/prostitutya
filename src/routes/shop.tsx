import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Gem, LoaderCircle, RefreshCw, Send, ShoppingBag, Sparkles, Star, Zap } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions } from "@/lib/club";
import { createStarsInvoice } from "@/lib/club.functions";
import { getTelegramWebApp, isTelegramMiniApp } from "@/lib/telegram";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { PutyaPortrait, type MemeLook } from "@/components/putya-portrait";
import { AccountGate } from "@/components/account-gate";
import { useClubAccount } from "@/components/club-account";
import { SPARK_PACKS } from "@/lib/sparks";

export const Route = createFileRoute("/shop")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Sparks & Glam Shop — Putya's Club" },
      { name: "description", content: "Refill AI forge Sparks and unlock Putya cosmetics with Telegram Stars, credited after verified payment." },
      { property: "og:title", content: "Putya's Sparks & Glam Shop" },
      { property: "og:description", content: "Balanced Spark packs and premium glam. Real Telegram Stars checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

const categories = ["All", "Outfit", "Template pack", "Sticker pack", "Profile boost"] as const;

function ShopPage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const { snapshot, initData, refresh } = useClubAccount();
  const invoice = useServerFn(createStarsInvoice);
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [pending, setPending] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const items = data.shopItems.filter((item) => category === "All" || item.category === category);

  async function buy(slug: string, kind: "item" | "pack") {
    if (!snapshot || !initData) { toast.error("Open the club from Telegram before using Stars checkout."); return; }
    const telegram = getTelegramWebApp();
    const nativeCheckout = isTelegramMiniApp();
    const checkoutWindow = nativeCheckout ? null : window.open("about:blank", "_blank");
    setPending(slug);
    try {
      const { invoiceUrl } = await invoice({ data: kind === "pack" ? { initData, packSlug: slug } : { initData, itemSlug: slug } });
      if (telegram && nativeCheckout) {
        telegram.openInvoice(invoiceUrl, (status) => {
          if (status === "paid") {
            toast.success("Stars paid. Telegram is confirming your new balance.");
            window.setTimeout(() => void refresh(), 1500);
          } else if (status === "failed") toast.error("Stars payment failed. Nothing was charged to your collection.");
          else if (status === "cancelled") toast("Checkout cancelled. Your Sparks and items are unchanged.");
          setPending(null);
        });
      } else {
        if (checkoutWindow) { checkoutWindow.location.href = invoiceUrl; toast("Complete checkout in Telegram, then return and refresh your balance."); }
        else window.location.assign(invoiceUrl);
        setPending(null);
      }
    } catch (error) {
      checkoutWindow?.close();
      toast.error(error instanceof Error ? error.message : "Checkout could not open. Try again.");
      setPending(null);
    }
  }

  async function refreshBalance() {
    setRefreshing(true);
    try { await refresh(); toast.success("Your server balance is up to date."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Balance could not refresh."); }
    finally { setRefreshing(false); }
  }

  return (
    <div className="space-y-9">
      <PageTitle eyebrow="Sparks, glam and real Stars checkout" title="Feed the forge." description="Three free Sparks arrive each UTC day. Need more chaos? Refill with Telegram Stars; the server credits your account only after confirmed payment." action={<div className="flex items-center gap-3 border border-border bg-card px-5 py-4"><Zap className="size-6 fill-primary text-primary" /><div><div className="font-display text-2xl font-black">{snapshot?.account.sparks ?? "–"} Sparks</div><button onClick={() => void refreshBalance()} className="mt-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"><RefreshCw className={refreshing ? "size-3 animate-spin" : "size-3"} /> Refresh server balance</button></div></div>} />

      <AccountGate compact><div className="border border-acid/30 bg-acid/10 p-4 text-xs font-bold uppercase tracking-wider text-acid clip-punk">Verified account connected · Stars never buy leaderboard points</div></AccountGate>

      <section>
        <div className="flex items-end justify-between gap-4"><div><div className="text-[10px] font-bold uppercase tracking-widest text-primary">AI forge refills</div><h2 className="mt-2 font-display text-3xl font-black uppercase tracking-[-0.05em]">Balanced Spark packs.</h2></div><div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">1 Spark = 1 saved AI render</div></div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">{SPARK_PACKS.map((pack, index) => <article key={pack.slug} className={index === 2 ? "border border-gold/45 bg-gold/10 p-6 clip-punk" : "border border-border bg-card p-6 clip-punk"}>
          <div className="flex items-center justify-between"><Zap className={index === 2 ? "size-7 fill-gold text-gold" : "size-7 fill-primary text-primary"} /><span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{pack.badge}</span></div>
          <h3 className="mt-6 font-display text-lg font-black uppercase">{pack.name}</h3><div className="mt-2 font-display text-4xl font-black">{pack.sparks}<span className="ml-2 text-sm text-muted-foreground">Sparks</span></div>
          <div className="mt-6 flex items-center justify-between border-t border-border pt-5"><span className="flex items-center gap-2 font-display text-2xl font-black"><Star className="size-5 fill-gold text-gold" />{pack.stars}</span><PunkButton size="sm" disabled={pending === pack.slug || !snapshot} onClick={() => void buy(pack.slug, "pack")}>{pending === pack.slug ? <LoaderCircle className="size-4 animate-spin" /> : <ShoppingBag className="size-4" />}{pending === pack.slug ? "Opening" : "Refill"}</PunkButton></div>
        </article>)}</div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">Sparks are an in-app generation credit, not money or a token. Free daily Sparks accumulate; unused Sparks do not expire.</p>
      </section>

      <section className="border-t border-border pt-8">
        <div className="text-[10px] font-bold uppercase tracking-widest text-primary">Cosmetic club perks</div><h2 className="mt-2 font-display text-3xl font-black uppercase tracking-[-0.05em]">Dress for the drama.</h2>
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <PunkButton key={item} size="sm" variant={category === item ? "primary" : "secondary"} className="shrink-0" onClick={() => setCategory(item)}>{item}</PunkButton>)}</div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map((item, index) => {
          const owned = Boolean(snapshot?.ownedItems.includes(item.slug));
          const look: MemeLook = { aura: index % 3 === 0 ? "hot" : index % 3 === 1 ? "ice" : "acid", eyewear: item.category === "Outfit" ? (index % 2 ? "visor" : "hearts") : "shades", headpiece: index % 2 ? "halo" : "crown", sticker: item.badge ?? "GLAM DROP", caption: item.category === "Outfit" ? "NEW FIT. SAME MENACE." : item.name.toUpperCase() };
          return <article key={item.slug} className="group flex flex-col border border-border bg-card transition-colors hover:border-primary/60 clip-punk"><div className="relative overflow-hidden"><PutyaPortrait look={look} className="aspect-[5/4] transition-transform duration-500 group-hover:scale-[1.02]" /><div className="absolute bottom-4 left-4 z-30 bg-background px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-primary">Preview · {item.category}</div></div><div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-display text-lg font-black uppercase leading-tight tracking-[-0.04em]">{item.name}</h3>{item.isNft && <Gem className="size-5 shrink-0 text-ice" />}</div><p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{item.description}</p>{item.isNft && <div className="mt-4 border border-ice/30 bg-ice/10 p-3 text-[10px] font-bold uppercase tracking-wider text-ice">Collectible eligibility · TON mint at launch</div>}<div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5"><div className="flex items-center gap-2"><Star className="size-5 fill-gold text-gold" /><span className="font-display text-2xl font-black">{item.starsPrice}</span></div><PunkButton size="sm" variant={owned ? "secondary" : "primary"} disabled={owned || pending === item.slug || !snapshot} onClick={() => void buy(item.slug, "item")}>{pending === item.slug ? <LoaderCircle className="size-4 animate-spin" /> : owned ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}{owned ? "Owned" : pending === item.slug ? "Opening" : "Get the glam"}</PunkButton></div></div></article>;
        })}</div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2"><div className="border border-ice/35 bg-ice/10 p-6 md:p-8 clip-punk"><Gem className="size-7 text-ice" /><h2 className="mt-5 font-display text-2xl font-black uppercase tracking-[-0.05em]">Collectible fits. Real ownership.</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Selected Putya outfits and top AI renders become eligible for TON collectibles when the collection launches. Minting is not live yet.</p><PunkButton variant="secondary" className="mt-6" disabled>TON minting · Coming at launch</PunkButton></div><div className="noise-overlay bg-primary p-6 text-primary-foreground md:p-8 clip-punk"><Send className="size-7" /><h2 className="mt-5 font-display text-2xl font-black uppercase tracking-[-0.05em]">Your project. Putya's daily drama.</h2><p className="mt-3 text-sm font-medium leading-relaxed">TON projects can sponsor a daily challenge and let the whole club make their announcement unreasonably loud.</p><a href="https://t.me/prostitutya" target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 items-center gap-2 bg-background px-5 py-3 font-display text-[11px] font-bold uppercase text-foreground clip-punk">Pitch a sponsored day <Sparkles className="size-4 text-primary" /></a></div></section>
      <p className="text-center text-[10px] leading-relaxed text-muted-foreground">Digital items and Sparks are club perks. They do not represent $putya allocations, investment products, contest entries or guaranteed rewards.</p>
    </div>
  );
}
