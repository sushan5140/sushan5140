// Usage: node encode.cjs frames output.webp [delay-ms=50] [quality=82]
// Requires sharp 0.35.6. Each frame is a complete RGB or RGBA PNG.
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

async function main() {
  const [dir, output, ms = "50", q = "82"] = process.argv.slice(2);
  const delay = Number(ms),
    quality = Number(q);
  if (
    !dir ||
    !output ||
    !Number.isInteger(delay) ||
    delay < 1 ||
    delay > 65535 ||
    !Number.isInteger(quality) ||
    quality < 1 ||
    quality > 100
  ) {
    throw Error("Usage: node encode.cjs frames output.webp [delay-ms=50] [quality=82]");
  }
  const index = (file) => parseInt(file.slice(5), 10);
  const frames = (await fs.readdir(dir))
    .filter((f) => /^frame\d+\.png$/i.test(f))
    .sort((a, b) => index(a) - index(b));
  if (frames.length < 2) throw Error("Expected at least two frameNNNN.png files");
  const first = index(frames[0]);
  if (!frames.every((name, i) => index(name) === first + i)) {
    throw Error("The PNG sequence has a missing or duplicate frame");
  }

  // Feed every page to libwebp in one pass. It finds changed rectangles
  // and reuses stationary pixels, including the entire static backdrop.
  let pixels, raw;
  for (const [i, file] of frames.entries()) {
    const {
      data,
      info: { width, height, channels },
    } = await sharp(path.join(dir, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (!i) {
      raw = { width, height: height * frames.length, pageHeight: height, channels };
      pixels = Buffer.allocUnsafe(data.length * frames.length);
    }
    if (width !== raw.width || height !== raw.pageHeight || channels !== raw.channels) {
      throw Error("Inconsistent dimensions in " + file);
    }
    data.copy(pixels, i * data.length);
  }
  // Use explicit timing per page. A scalar may affect only the first frame.
  const buffer = await sharp(pixels, { raw })
    .webp({
      quality,
      loop: 0,
      delay: Array(frames.length).fill(delay),
      minSize: true,
      smartSubsample: true,
      effort: 4,
    })
    .toBuffer();

  // libwebp can merge identical adjacent frames. Their duration must survive.
  const meta = await sharp(buffer, { animated: true }).metadata();
  const duration = meta.delay?.reduce((a, b) => a + b, 0);
  if (
    meta.width !== raw.width ||
    meta.pageHeight !== raw.pageHeight ||
    meta.loop !== 0 ||
    duration !== frames.length * delay
  ) {
    throw Error("Animation validation failed");
  }
  await fs.writeFile(output, buffer);
  console.log(
    output,
    meta.width + "x" + meta.pageHeight,
    meta.pages + " frames",
    duration + "ms",
    buffer.length + " bytes",
  );
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
