import { queryOptions } from "@tanstack/react-query";
import { getClubData } from "./club.functions";

export const clubQueryOptions = queryOptions({
  queryKey: ["putya-club"],
  queryFn: () => getClubData(),
  staleTime: 60_000,
});

export function todaysChallenge<T extends { dayIndex: number }>(challenges: T[], date = new Date()) {
  if (challenges.length === 0) return undefined;
  const dayNumber = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
  return challenges.find((challenge) => challenge.dayIndex === dayNumber % challenges.length) ?? challenges[0];
}
