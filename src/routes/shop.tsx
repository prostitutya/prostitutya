import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Check, Gem, LoaderCircle, Send, ShoppingBag, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { clubQueryOptions } from "@/lib/club";
import { createStarsInvoice } from "@/lib/club.functions";
import { getTelegramWebApp, isTelegramMiniApp } from "@/lib/telegram";
import { PageTitle } from "@/components/brand";
import { PunkButton } from "@/components/ui/punk-button";
import { PutyaPortrait } from "@/components/putya-portrait";
import { usePlayer, type MemeLook } from "@/components/player";

export const Route = createFileRoute("/shop")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clubQueryOptions),
  head: () => ({
    meta: [
      { title: "Glam Shop — Putya's Club" },
      { name: "description", content: "Unlock Putya meme packs, outfits, stickers and profile boosts with Telegram Stars. TON collectibles arrive at launch." },
      { property: "og:title", content: "Putya's Glam Shop" },
      { property: "og:description", content: "Premium fits for premium bad decisions. Pay with Telegram Stars." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

const categories = ["All", "Outfit", "Template pack", "Sticker pack", "Profile boost"] as const;

function ShopPage() {
  const { data } = useSuspenseQuery(clubQueryOptions);
  const player = usePlayer();
  const invoice = useServerFn(createStarsInvoice);
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [pending, setPending] = useState<string | null>(null);
  const items = data.shopItems.filter((item) => category === "All" || item.category === category);

  async function buy(slug: string) {
    const telegram = getTelegramWebApp();
    const nativeCheckout = isTelegramMiniApp();
    const checkoutWindow = nativeCheckout ? null : window.open("about:blank", "_blank");
    setPending(slug);
    try {
      const { invoiceUrl } = await invoice({ data: { itemSlug: slug } });
      if (telegram && nativeCheckout) {
        telegram.openInvoice(invoiceUrl, (status) => {
          if (status === "paid") {
            player.unlockItem(slug);
            toast.success("Paid in Stars. Your new glam is unlocked.");
          } else if (status === "failed") toast.error("Stars payment failed. Nothing was unlocked.");
          setPending(null);
        });
      } else {
        if (checkoutWindow) {
          checkoutWindow.location.href = invoiceUrl;
          toast("Telegram checkout opened in a new tab.");
        } else {
          window.location.assign(invoiceUrl);
        }
        setPending(null);
      }
    } catch (error) {
      checkoutWindow?.close();
      toast.error(error instanceof Error ? error.message : "Checkout could not open. Try again.");
      setPending(null);
    }
  }

  return (
    <div className="space-y-9">
      <PageTitle eyebrow="Putya's glam shop" title="Dress for the drama." description="Premium meme templates, outfits, stickers and cosmetic boosts. Pay with Telegram Stars. No paid contest entries—ever." action={<div className="flex items-center gap-3 border border-border bg-card px-5 py-4"><Star className="size-6 fill-gold text-gold" /><div><div className="font-display text-xs font-bold uppercase">Stars accepted</div><div className="text-xs text-muted-foreground">Checkout by Telegram</div></div></div>} />

      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((item) => <PunkButton key={item} size="sm" variant={category === item ? "primary" : "secondary"} className="shrink-0" onClick={() => setCategory(item)}>{item}</PunkButton>)}
      </div>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item, index) => {
          const owned = player.ownedItems.includes(item.slug);
          const look: MemeLook = {
            aura: index % 3 === 0 ? "hot" : index % 3 === 1 ? "ice" : "acid",
            eyewear: item.category === "Outfit" ? (index % 2 ? "visor" : "hearts") : "shades",
            headpiece: index % 2 ? "halo" : "crown",
            sticker: item.badge ?? "GLAM DROP",
            caption: item.category === "Outfit" ? "NEW FIT. SAME MENACE." : item.name.toUpperCase(),
          };
          return (
            <article key={item.slug} className="group flex flex-col border border-border bg-card transition-colors hover:border-primary/60 clip-punk">
              <div className="relative overflow-hidden"><PutyaPortrait look={look} className="aspect-[5/4] transition-transform duration-500 group-hover:scale-[1.02]" /><div className="absolute bottom-4 left-4 z-30 bg-background px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-primary">{item.category}</div></div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3"><h2 className="font-display text-lg font-black uppercase leading-tight tracking-[-0.04em]">{item.name}</h2>{item.isNft && <Gem className="size-5 shrink-0 text-ice" />}</div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                {item.isNft && <div className="mt-4 border border-ice/30 bg-ice/10 p-3 text-[10px] font-bold uppercase tracking-wider text-ice">Includes collectible eligibility · TON mint at launch</div>}
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
                  <div className="flex items-center gap-2"><Star className="size-5 fill-gold text-gold" /><span className="font-display text-2xl font-black">{item.starsPrice}</span></div>
                  <PunkButton size="sm" variant={owned ? "secondary" : "primary"} disabled={owned || pending === item.slug} onClick={() => void buy(item.slug)}>{pending === item.slug ? <LoaderCircle className="size-4 animate-spin" /> : owned ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}{owned ? "Owned" : pending === item.slug ? "Opening" : "Get the glam"}</PunkButton>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="border border-ice/35 bg-ice/10 p-6 md:p-8 clip-punk"><Gem className="size-7 text-ice" /><h2 className="mt-5 font-display text-2xl font-black uppercase tracking-[-0.05em]">Collectible fits. Real ownership.</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Selected Putya outfits become collectible NFTs on TON when the collection launches. Minting is not live yet; your Stars purchase unlocks the in-app look now.</p><PunkButton variant="secondary" className="mt-6" disabled>TON minting · Coming at launch</PunkButton></div>
        <div className="noise-overlay bg-primary p-6 text-primary-foreground md:p-8 clip-punk"><Send className="size-7" /><h2 className="mt-5 font-display text-2xl font-black uppercase tracking-[-0.05em]">Your project. Putya's daily drama.</h2><p className="mt-3 text-sm font-medium leading-relaxed">TON projects can sponsor a daily challenge and let the whole club make their announcement unreasonably loud.</p><a href="https://t.me/prostitutya" target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 items-center gap-2 bg-background px-5 py-3 font-display text-[11px] font-bold uppercase text-foreground clip-punk">Pitch a sponsored day <Sparkles className="size-4 text-primary" /></a></div>
      </section>
      <p className="text-center text-[10px] leading-relaxed text-muted-foreground">Digital items are cosmetic club perks. They do not represent $putya allocations, investment products or guaranteed rewards.</p>
    </div>
  );
}
