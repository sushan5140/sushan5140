import { createCanvas, Path2D, loadImage } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import "../pochi-extension/stride.js";
import "../pochi-extension/drawing.js";
import "../pochi-extension/pet.js";
export const duration = 24,
  fps = 20,
  frames = duration * fps;
export const originals = {
  "front.png": "8625f05e968904a8c204a58d3bbbf83d682e4a5cc0b80ab87fe4295557102f75",
  "sleeping_pillow.png": "1338093c076c92e977d5db845d25419d67dc4d19837ac13210e803dfb1026531",
  "three_quarter.png": "510a76da5bdf9450cbaaf6a1e5fe187da9d0112b67b092f1ce5e69093daf0621",
  "walk_1_contact_right.png": "ad68765250173007dbefa0d06ab5faafc3af288178c840f8f9d2d486167805b6",
  "walk_2_passing.png": "ed6781e91c45a3131578fcd47b93aaa758c0f366b1bbe5e858d95c34c0023cc4",
  "walk_3_contact_left.png": "90de9c6207abec069e5ae8d46813a85d5ac0fd8f635ad153f08fd53cee36d625",
};
export async function loadRoom() {
  const images = {};
  for (const name of globalThis.pochiArt) {
    const src = readFileSync(new URL("../pochi-extension/sprites/" + name, import.meta.url));
    if (name.endsWith(".png") && createHash("sha256").update(src).digest("hex") !== originals[name])
      throw Error("Unexpected change to source drawing " + name);
    images[name] = await loadImage(src);
  }
  return { ...globalThis.makeRoom(images, createCanvas, Path2D), images };
}
export const profileFrame = globalThis.profileFrame;
