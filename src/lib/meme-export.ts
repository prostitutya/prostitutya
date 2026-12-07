import type { MemeLook } from "@/components/putya-portrait";

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function drawWrappedText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.toUpperCase().split(/\s+/);
  let line = "";
  let lineIndex = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (context.measureText(test).width > maxWidth && line) {
      context.fillText(line, x, y + lineIndex * lineHeight);
      line = word;
      lineIndex += 1;
    } else {
      line = test;
    }
  }
  context.fillText(line, x, y + lineIndex * lineHeight);
}

export async function downloadPutyaMeme(imageUrl: string, look: MemeLook) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = imageUrl;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not create the meme.");

  const sourceHeight = image.width / 0.8;
  context.drawImage(image, 0, 0, image.width, Math.min(sourceHeight, image.height), 0, 0, canvas.width, canvas.height);

  const background = token("--background");
  const primary = token("--primary");
  const foreground = token("--foreground");
  const acid = token("--acid");

  const shade = context.createLinearGradient(0, 760, 0, 1350);
  shade.addColorStop(0, "transparent");
  shade.addColorStop(0.45, background);
  shade.addColorStop(1, background);
  context.fillStyle = shade;
  context.fillRect(0, 700, 1080, 650);

  context.fillStyle = primary;
  context.fillRect(0, 0, 1080, 18);
  context.font = "700 28px 'Space Grotesk', sans-serif";
  context.fillStyle = acid;
  context.fillText((look.sticker ?? "").toUpperCase().slice(0, 24), 58, 82);

  if (look.eyewear === "shades") {
    context.fillStyle = foreground;
    context.fillRect(300, 445, 210, 92);
    context.fillRect(570, 445, 210, 92);
    context.fillRect(500, 465, 80, 18);
  } else if (look.eyewear === "visor") {
    context.globalAlpha = 0.75;
    context.fillStyle = token("--ice");
    context.fillRect(290, 445, 500, 82);
    context.globalAlpha = 1;
  } else if (look.eyewear === "hearts") {
    context.fillStyle = primary;
    context.font = "900 160px sans-serif";
    context.fillText("♥", 290, 530);
    context.fillText("♥", 590, 530);
  }

  context.fillStyle = foreground;
  context.font = "900 82px 'Unbounded', sans-serif";
  drawWrappedText(context, look.caption || "SAY IT WITH YOUR CHEST", 58, 1080, 960, 92);
  context.font = "700 25px 'Space Grotesk', sans-serif";
  context.fillStyle = primary;
  context.fillText("PUTYA'S CLUB  /  $PUTYA PRE-LAUNCH", 58, 1290);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Your browser could not export the meme.");
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `putya-${Date.now()}.png`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
