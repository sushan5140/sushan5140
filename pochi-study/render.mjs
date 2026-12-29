import { render } from "./mesh.mjs";
import { routine, fps, frames } from "./motion.mjs";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const sharp = createRequire(import.meta.url)("sharp");
const [id = 0, total = 1, samples = 2] = process.argv.slice(2, 5).map(Number);
const test = process.argv.includes("test");
const group = test
  ? [0, 15, 18, 24, 39, 48, 75, 99, 104, 108, 146, 230, 272, 305, 310, 319]
  : Array.from({ length: frames }, (_, i) => i);
const list = group.filter((_, i) => i % total === id);
mkdirSync("actors", { recursive: true });
await render(
  samples,
  list.map((i) => routine(i / fps)),
  async (n, bytes) => {
    const i = list[n];
    await sharp(bytes, { raw: { width: 352 * samples, height: 320 * samples, channels: 4 } })
      .resize(704, 640)
      .png({ compressionLevel: 1 })
      .toFile("actors/" + i + ".png");
  },
);
