export type InlinePutya = {
  renderId: string;
  displayName: string;
  caption: string;
  rarity: string;
  referralCode: string;
};

export function filterInlinePutyas<T extends { displayName: string; caption: string }>(renders: T[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return renders;
  return renders.filter((render) => `${render.displayName} ${render.caption}`.toLowerCase().includes(needle));
}

export function buildInlinePutyaResults(renders: InlinePutya[], origin: string) {
  const base = origin.replace(/\/$/, "");
  return renders.slice(0, 10).map((render) => ({
    type: "photo" as const,
    id: render.renderId,
    photo_url: `${base}/api/public/render/${render.renderId}`,
    thumbnail_url: `${base}/api/public/render/${render.renderId}`,
    title: render.caption || `${render.displayName}'s Putya`,
    description: `${render.displayName} · ${render.rarity} Putya`,
    caption: `${render.displayName}'s ${render.rarity} Putya. Crown this bad influence!`,
    reply_markup: { inline_keyboard: [[{ text: "Forge yours", url: `${base}/?ref=${encodeURIComponent(render.referralCode)}` }]] },
  }));
}
