export const DAILY_FREE_SPARKS = 3;
export const SPARKS_PER_RENDER = 1;

export const SPARK_PACKS = [
  { slug: "sparks-10", name: "Pocket Spark", sparks: 10, stars: 25, badge: "Quick hit" },
  { slug: "sparks-25", name: "Glam Stack", sparks: 25, stars: 50, badge: "Most wanted" },
  { slug: "sparks-60", name: "Icon Reserve", sparks: 60, stars: 100, badge: "Best value" },
] as const;

export type SparkPackSlug = (typeof SPARK_PACKS)[number]["slug"];

export function getSparkPack(slug: string) {
  return SPARK_PACKS.find((pack) => pack.slug === slug);
}
