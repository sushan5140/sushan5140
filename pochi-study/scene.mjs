import { createCanvas } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { fps, frames, loadRoom, profileFrame } from "./character.mjs";
import sharp from "sharp";
const theme = process.argv[2];
if (!["day", "night"].includes(theme)) throw Error("Choose day or night");
const night = theme === "night";
const { render } = await loadRoom();
const stage = createCanvas(1800, 640),
  g = stage.getContext("2d");
g.scale(2, 2);
const frame = createCanvas(900, 320),
  out = frame.getContext("2d");
function paint(i) {
  render(g, profileFrame(i / fps, night), night);
  out.clearRect(0, 0, 900, 320);
  out.drawImage(stage, 0, 0, 900, 320);
  return frame.data();
}
mkdirSync("../assets", { recursive: true });
const dest = "../assets/pochi-room-" + theme;
if (process.argv.includes("--proofs")) {
  mkdirSync("proofs", { recursive: true });
  for (const i of [
    0, 18, 31, 72, 83, 114, 176, 203, 218, 221, 235, 265, 297, 347, 369, 409, 455, 479,
  ]) {
    paint(i);
    writeFileSync(
      "proofs/" + theme + "-" + String(i).padStart(3, "0") + ".png",
      frame.toBuffer("image/png"),
    );
  }
} else {
  const raw = { width: 900, height: 320 * frames, pageHeight: 320, channels: 4 };
  const pixels = Buffer.allocUnsafe(900 * 320 * frames * 4);
  for (let i = 0; i < frames; i++) {
    paint(i).copy(pixels, 900 * 320 * i * 4);
    if (i === 0)
      await sharp(frame.toBuffer("image/png"))
        .webp({ quality: 91 })
        .toFile(dest + "-still.webp");
  }
  const result = await sharp(pixels, { raw })
    .webp({
      quality: 85,
      loop: 0,
      delay: Array(frames).fill(1000 / fps),
      minSize: true,
      smartSubsample: true,
      effort: 4,
    })
    .toFile(dest + ".webp");
  console.log(dest, result.size);
}
