import { describe, expect, it } from "vitest";
import { buildInlinePutyaResults, filterInlinePutyas } from "@/lib/inline-share";

const renders = [{ renderId: "8ee368f1-e0c7-4f49-a57f-f7b76a54a1c4", displayName: "Glam Tester", caption: "Velvet villain", rarity: "rare", referralCode: "PUTYA-TEST" }];

describe("Telegram inline Putya sharing", () => {
  it("builds a photo result with the owner's forge-yours referral link", () => {
    const [result] = buildInlinePutyaResults(renders, "https://prostitutya.lovable.app");
    expect(result).toMatchObject({ type: "photo", photo_url: "https://prostitutya.lovable.app/api/public/render/8ee368f1-e0c7-4f49-a57f-f7b76a54a1c4" });
    expect(result?.reply_markup.inline_keyboard[0]?.[0]).toEqual({ text: "Forge yours", url: "https://prostitutya.lovable.app/?ref=PUTYA-TEST" });
  });
  it("searches both player names and captions", () => {
    expect(filterInlinePutyas(renders, "glam")).toHaveLength(1);
    expect(filterInlinePutyas(renders, "villain")).toHaveLength(1);
    expect(filterInlinePutyas(renders, "missing")).toHaveLength(0);
  });
});
