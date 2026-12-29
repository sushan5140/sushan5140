import { test } from "node:test";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { loadRoom, profileFrame, duration, fps, frames, originals } from "./character.mjs";
import sharp from "sharp";
const room = await loadRoom();
test("All six character sources are pinned and loaded", () => {
  assert.equal(Object.keys(originals).length, 6);
  for (const f of Object.keys(originals)) assert.ok(room.images[f].width);
});
for (const theme of ["day", "night"]) {
  const night = theme === "night";
  test(theme + " preserves the original neutral silhouette and color", () => {
    const s = profileFrame(0, night);
    const [file, cx, cy, scale] = night
      ? ["sleeping_pillow.png", 149, 419, 0.527]
      : ["front.png", 286, 850, 0.333];
    const src = room.images[file],
      c = createCanvas(1800, 640),
      g = c.getContext("2d");
    g.scale(2, 2);
    g.drawImage(src, s.x - cx * scale, s.y - cy * scale, src.width * scale, src.height * scale);
    const target = Buffer.from(c.data());
    g.clearRect(0, 0, 900, 320);
    room.figure(g, s);
    const actual = Buffer.from(c.data());
    let overlap = 0,
      union = 0,
      abs = 0,
      pixels = 0;
    for (let i = 3; i < actual.length; i += 4) {
      if (target[i] > 127 || actual[i] > 127) union++;
      if (target[i] > 127 && actual[i] > 127) overlap++;
      if (target[i] === 255 && actual[i] === 255)
        for (let k = 1; k <= 3; k++) {
          pixels++;
          abs += Math.abs(actual[i - k] - target[i - k]);
        }
    }
    console.log(theme, "mask overlap", overlap / union, "mean channel difference", abs / pixels);
    assert.ok(overlap / union > 0.97);
    assert.ok(abs / pixels < 4);
  });
  test(theme + " loop includes all poses and a stationary nap", () => {
    const all = Array.from({ length: frames }, (_, i) => profileFrame(i / fps, night));
    assert.deepEqual(profileFrame(duration, night), all[0]);
    assert.deepEqual(new Set(all.map((s) => s.pose)), new Set(["stand", "sit", "walk", "turn"]));
    assert.ok(
      all.filter((s) => s.pose === "sit" && s.sleep === 1 && s.blink === 1).length >= 3 * fps,
    );
    assert.ok(all.some((s) => s.x < 200) && all.some((s) => s.x > 700));
    for (let [i, s] of all.entries()) {
      assert.ok(Math.abs(s.x - all[(i + 1) % frames].x) < 9);
      assert.ok(s.phase >= 0 && s.phase < 1);
      assert.ok(s.sleep === 0 || s.pose === "sit");
    }
  });
  test(theme + " animated export and reduced motion still", async () => {
    const file = "../assets/pochi-room-" + theme;
    const m = await sharp(file + ".webp", { animated: true }).metadata();
    assert.equal(m.format, "webp");
    assert.equal(m.width, 900);
    assert.equal(m.pageHeight, 320);
    assert.equal(m.loop, 0);
    assert.ok(m.pages >= frames * 0.95);
    assert.equal(
      m.delay.reduce((a, b) => a + b, 0),
      duration * 1000,
    );
    const still = await sharp(file + "-still.webp").metadata();
    assert.equal(still.width, 900);
    assert.equal(still.height, 320);
    assert.ok(!still.pages || still.pages === 1);
    const crop = (i) =>
      sharp(file + ".webp", { page: i })
        .extract({ left: 340, top: 15, width: 220, height: 290 })
        .greyscale()
        .raw()
        .toBuffer();
    const reference = await crop(0);
    const change = async (i) =>
      (await crop(i)).reduce((s, b, j) => s + Math.abs(b - reference[j]), 0) / reference.length;
    assert.ok((await change(night ? 129 : 61)) > 5);
    assert.ok((await change(m.pages - 1)) < 4);
  });
}
