import type { TraitRecipe } from "./account";

const unsafeCaption = /\b(nude|naked|nsfw|porn|porno|sex|sexual|explicit|fetish|orgasm|erotic|underage)\b/i;

export function captionSafetyError(caption: string) {
  if (caption.length > 42) return "Keep your caption to 42 characters.";
  if (unsafeCaption.test(caption)) return "Keep it cheeky and glam, not explicit. Try another caption.";
  return null;
}

export function buildPutyaPrompt(recipe: TraitRecipe[], caption: string) {
  const traits = recipe.map((trait) => `${trait.category}: ${trait.prompt}`).join("\n");
  return `Edit the supplied original Putya artwork into a new collectible punk comic-book portrait. Preserve her recognizable face, black-haired glam identity, bold ink outlines, hot-pink ring energy and jagged editorial style. She must remain the same adult fictional character, fully styled, cheeky and glamorous, never explicit.\n\nApply this exact creative recipe:\n${traits}\n\nComposition: vertical 2:3 collectible portrait, chest-up or half-body, crisp original comic illustration, dramatic studio lighting, high detail, coherent fashion styling. Do not add real brand logos, real people, extra characters, watermarks or readable paragraphs. Optional short poster caption: ${caption.trim() || "TOO GLAM TO BEHAVE"}.`;
}
