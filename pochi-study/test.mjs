import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createPochi, originals, routine, duration, frames, fps } from "./character.mjs";
import sharp from "sharp";

for (const theme of ["day", "night"]) {
  const night = theme === "night";
  test(
    theme + " uses the original source and keeps its neutral silhouette and colors",
    async () => {
      const draw = await createPochi(night);
      const src = await loadImage(fileURLToPath(new URL(originals[+night][0], import.meta.url)));
      const canvas = createCanvas(1800, 640),
        g = canvas.getContext("2d");
      g.scale(2, 2);
      const [x, y, size] = night ? [149, 419, 0.653] : [286, 850, 0.362];
      g.drawImage(src, 450 - x * size, 294 - y * size, src.width * size, src.height * size);
      const target = Buffer.from(canvas.data());
      g.clearRect(0, 0, 900, 320);
      draw(g, 0);
      const actual = Buffer.from(canvas.data());
      let overlap = 0,
        union = 0,
        abs = 0,
        pixels = 0;
      for (let i = 3; i < actual.length; i += 4) {
        if (target[i] > 127 || actual[i] > 127) union++;
        if (target[i] > 127 && actual[i] > 127) overlap++;
        if (target[i] === 255 && actual[i] === 255) {
          for (let k = 1; k <= 3; k++) {
            pixels++;
            abs += Math.abs(actual[i - k] - target[i - k]);
          }
        }
      }
      assert.ok(overlap / union > 0.97, "Silhouette overlap " + overlap / union);
      assert.ok(abs / pixels < 4, "Mean channel difference " + abs / pixels);
      console.log(
        theme,
        "silhouette overlap",
        overlap / union,
        "mean channel difference",
        abs / pixels,
      );
      g.clearRect(0, 0, 900, 320);
      draw(g, duration);
      assert.ok(canvas.data().equals(actual), "Last pose does not join first");
    },
  );
  test(theme + " performance stays bounded", () => {
    for (let i = 0; i < frames; i++) {
      const v = routine(i / fps, night);
      assert.ok(Object.values(v).every(Number.isFinite));
      assert.ok(v.blink >= 0 && v.blink <= 1);
      if (night) assert.equal(v.jump, 0);
    }
    assert.ok(routine(6.61, night).focusX > 0.2 && routine(6.61, night).yaw < 0.04);
  });
  test(theme + " animation and loop timing", async () => {
    const file = "pochi-original-" + theme + ".webp",
      src = existsSync(file) ? file : "../assets/" + file;
    const m = await sharp(src, { animated: true }).metadata();
    assert.equal(m.format, "webp");
    assert.equal(m.width, 900);
    assert.equal(m.pageHeight, 320);
    assert.equal(m.loop, 0);
    assert.ok(m.pages >= 0.95 * frames);
    assert.equal(
      m.delay.reduce((a, b) => a + b, 0),
      1000 * duration,
    );
    const crop = (idx) =>
      sharp(src, { page: idx })
        .extract({ left: 340, top: 15, width: 220, height: 290 })
        .greyscale()
        .raw()
        .toBuffer();
    const reference = await crop(0);
    const change = async (i) =>
      (await crop(i)).reduce((s, b, j) => s + Math.abs(b - reference[j]), 0) / reference.length;
    assert.ok((await change(night ? 270 : 23)) > 5);
    assert.ok((await change(m.pages - 1)) < 4);
  });
}
