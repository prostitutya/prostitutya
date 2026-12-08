import { queryOptions } from "@tanstack/react-query";
import { getHeartData } from "./heart.functions";
export const heartQueryOptions = queryOptions({ queryKey: ["heart-pulse"], queryFn: () => getHeartData(), staleTime: 60_000, refetchInterval: 60_000 });