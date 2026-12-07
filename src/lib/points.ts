export const POINT_RULES = {
  meme: 250,
  vote: 25,
  share: 100,
  invite: 500,
  streak: 50,
} as const;

export type PointAction = keyof typeof POINT_RULES;

export function pointsFor(action: PointAction) {
  return POINT_RULES[action];
}

export function getSupporterRank(points: number, walletConnected: boolean) {
  if (!walletConnected) return { name: "Unlinked", next: "Connect TON to lock in your rank" };
  if (points >= 10_000) return { name: "Putya Icon", next: "Top tier unlocked" };
  if (points >= 1_000) return { name: "Velvet Regular", next: `${(10_000 - points).toLocaleString()} pts to Putya Icon` };
  return { name: "First Flirt", next: `${(1_000 - points).toLocaleString()} pts to Velvet Regular` };
}

export function utcDayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function isPreviousUtcDay(previousKey: string, now = new Date()) {
  const previous = new Date(`${previousKey}T00:00:00.000Z`).getTime();
  const today = new Date(`${utcDayKey(now)}T00:00:00.000Z`).getTime();
  return today - previous === 86_400_000;
}
