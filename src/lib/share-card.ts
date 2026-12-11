type ShareCardInput = {
  imageUrl: string;
  playerName: string;
  caption: string;
  referralUrl: string;
  format: "story" | "x";
  headline?: string;
};

function cssToken(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function wrap(context: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number, maxLines: number) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  let line = "";
  let row = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > width && line) {
      context.fillText(line, x, y + row * lineHeight);
      row += 1;
      line = word;
      if (row >= maxLines - 1) break;
    } else line = test;
  }
  if (row < maxLines) context.fillText(line, x, y + row * lineHeight);
}

export async function downloadBattleShareCard(input: ShareCardInput) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = input.imageUrl;
  await image.decode();
  const story = input.format === "story";
  const canvas = document.createElement("canvas");
  canvas.width = story ? 1080 : 1200;
  canvas.height = story ? 1920 : 675;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not create the share card.");
  const background = cssToken("--background");
  const primary = cssToken("--primary");
  const foreground = cssToken("--foreground");
  const acid = cssToken("--acid");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const imageHeight = story ? 1280 : 675;
  const scale = Math.max(canvas.width / image.width, imageHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(image, (canvas.width - width) / 2, (imageHeight - height) / 2, width, height);
  const gradient = context.createLinearGradient(0, story ? 700 : 250, 0, canvas.height);
  gradient.addColorStop(0, "transparent");
  gradient.addColorStop(1, background);
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = primary;
  context.fillRect(0, 0, canvas.width, story ? 22 : 14);
  const pad = story ? 64 : 48;
  context.fillStyle = acid;
  context.font = `700 ${story ? 30 : 20}px 'Space Grotesk', sans-serif`;
  context.fillText("PUTYA'S CLUB / BATTLE CARD", pad, story ? 90 : 58);
  context.fillStyle = foreground;
  context.font = `900 ${story ? 78 : 48}px 'Unbounded', sans-serif`;
  wrap(context, input.headline ?? "CROWN THIS BAD INFLUENCE", pad, story ? 1420 : 385, canvas.width - pad * 2, story ? 92 : 58, 3);
  context.font = `700 ${story ? 32 : 22}px 'Space Grotesk', sans-serif`;
  context.fillStyle = primary;
  context.fillText(`${input.playerName} · ${input.caption}`.slice(0, story ? 54 : 72), pad, story ? 1690 : 535);
  context.font = `500 ${story ? 25 : 18}px 'Space Grotesk', sans-serif`;
  context.fillStyle = foreground;
  wrap(context, `Forge yours: ${input.referralUrl}`, pad, story ? 1750 : 575, canvas.width - pad * 2, story ? 34 : 24, 2);
  context.fillStyle = acid;
  context.font = `700 ${story ? 22 : 16}px 'Space Grotesk', sans-serif`;
  context.fillText("$PUTYA IS PRE-LAUNCH · POINTS ARE NOT MONEY", pad, story ? 1840 : 635);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Your browser could not export the card.");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `putya-battle-${input.format}.png`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
