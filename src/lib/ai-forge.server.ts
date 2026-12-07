import { editImage } from "@lovable.dev/ai-gateway";
import type { TraitRecipe } from "./account";
import { buildPutyaPrompt } from "./forge-rules";

export class ForgeRefusalError extends Error {
  override name = "ForgeRefusalError";
}

export async function generatePutyaPortrait(reference: Blob, recipe: TraitRecipe[], caption: string, accountId: string) {
  const prompt = buildPutyaPrompt(recipe, caption);
  const response = await editImage({
    model: "openai/gpt-image-2.5-sunburst",
    image: reference,
    prompt,
    size: "1024x1536",
    quality: "high",
    output_format: "png",
    n: 1,
    user: accountId,
  });
  const image = response.data?.[0];
  if (!image) throw new ForgeRefusalError("Putya's safety filter declined this combination. Your Spark was returned.");
  if (image.b64_json) {
    const bytes = Buffer.from(image.b64_json, "base64");
    return { image: new Blob([bytes], { type: "image/png" }), prompt };
  }
  if (image.url) {
    const result = await fetch(image.url, { redirect: "manual" });
    if (!result.ok) throw new Error("The finished portrait could not be collected.");
    return { image: await result.blob(), prompt };
  }
  throw new Error("The AI forge returned no image.");
}
