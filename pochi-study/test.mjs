import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { pose, world } from "./doll.mjs";
import { routine, duration, fps, frames } from "./motion.mjs";
import sharp from "sharp";

function transforms(t) {
  pose(routine(t));
  const all = [];
  world.traverseVisible((o) => {
    if (o.isMesh) all.push(...o.matrixWorld.elements);
  });
  return all;
}
test("the last pose returns to the first without a cut", () => {
  const start = transforms(0),
    end = transforms(duration);
  assert.equal(start.length, end.length);
  assert.ok(start.every((n, i) => Math.abs(end[i] - n) < 1e-6));
});
test("each sampled pose has finite joint coordinates, a visible book and both feet planted", () => {
  const base = transforms(0);
  assert.ok(base.length > 16 * 90);
  for (let i = 0; i < frames; i++) {
    const sampled = transforms(i / fps);
    assert.ok(sampled.every(Number.isFinite));
    const [left, right, book] = ["left foot", "right foot", "journal"].map((name) =>
      world.getObjectByName(name),
    );
    for (const obj of [left, right]) {
      const p = obj.matrixWorld.elements.slice(12, 15);
      const init = obj.name === "left foot" ? -1 : 1;
      assert.ok(Math.abs(p[0] - init * 47.33157) < 0.01);
      assert.ok(Math.abs(p[1] - 17.6) < 0.5);
    }
    assert.ok(book.visible && book.matrixWorld.elements[14] > 68);
  }
});
test("eyes register the butterfly before the head turns", () => {
  const early = routine(6.6),
    late = routine(7.55);
  assert.ok(early.gazeX > 0.2 && early.yaw < 0.04 && late.yaw > 0.22);
});
for (const theme of ["day", "night"]) {
  test(
    theme + " profile asset decodes with the expected loop, timing and aspect ratio",
    async () => {
      const file = "pochi-" + theme + ".webp",
        src = existsSync(file) ? file : "../assets/" + file;
      const gif = sharp(src, { animated: true });
      const m = await gif.metadata();
      assert.equal(m.format, "webp");
      assert.equal(m.width, 900);
      assert.equal(m.pageHeight, 320);
      assert.equal(m.loop, 0);
      assert.equal(m.pages, frames);
      assert.ok(m.delay.every((t) => t === 1000 / fps));
      assert.equal(
        m.delay.reduce((a, b) => a + b, 0),
        1000 * duration,
      );
      const crop = (idx) =>
        sharp(src, { page: idx })
          .extract({ left: 305, top: 15, width: 290, height: 290 })
          .greyscale()
          .raw()
          .toBuffer();
      const reference = await crop(0);
      const change = async (i) =>
        (await crop(i)).reduce((s, b, j) => s + Math.abs(b - reference[j]), 0) / reference.length;
      assert.ok((await change(25)) > 8);
      assert.ok((await change(frames - 1)) < 4);
    },
  );
}
