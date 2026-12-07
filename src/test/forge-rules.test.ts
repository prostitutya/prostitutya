import { describe, expect, it } from "vitest";
import { buildPutyaPrompt, captionSafetyError } from "@/lib/forge-rules";
import type { OwnedTrait } from "@/lib/account";

const traits: OwnedTrait[] = [
  { id: "hair", slug: "neon-mullet", name: "Neon mullet", category: "hair", rarity: "rare", prompt: "a sculpted neon-pink mullet", copies: 1 },
  { id: "vibe", slug: "unbothered-icon", name: "Unbothered icon", category: "vibe", rarity: "legendary", prompt: "an unbothered icon expression", copies: 1 },
];

describe("AI forge prompt and safety", () => {
  it("keeps the original Putya reference and includes each selected recipe trait", () => {
    const prompt = buildPutyaPrompt(traits, "Club made me famous");
    expect(prompt).toContain("supplied original Putya artwork");
    expect(prompt).toContain("hair: a sculpted neon-pink mullet");
    expect(prompt).toContain("vibe: an unbothered icon expression");
    expect(prompt).toContain("She must remain the same adult fictional character");
    expect(prompt).toContain("never explicit");
  });

  it("rejects explicit caption requests", () => {
    expect(captionSafetyError("nude please")).toMatch(/cheeky/);
  });

  it("rejects captions over the 42-character poster limit", () => {
    expect(captionSafetyError("x".repeat(43))).toBe("Keep your caption to 42 characters.");
  });

  it("allows an empty caption and a cheeky safe caption", () => {
    expect(captionSafetyError("")).toBeNull();
    expect(captionSafetyError("Your algorithm could never")).toBeNull();
  });
});
