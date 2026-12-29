import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fps, frames, duration } from "./motion.mjs";
import { CatmullRomCurve3, Vector3 } from "three";
const require = createRequire(import.meta.url);
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const theme = process.argv[2];
if (!["day", "night"].includes(theme)) throw Error("Choose day or night");
const night = theme === "night";
const { sin, cos, PI, min, max } = Math;
const base = createCanvas(1800, 640),
  g = base.getContext("2d");
g.scale(2, 2);
function oval(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * PI);
  c.fillStyle = fill;
  c.fill();
}
function light(c, x, y, r, color) {
  const a = c.createRadialGradient(x, y, 0, x, y, r);
  a.addColorStop(0, color);
  a.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = a;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function pool(x, y, w, h, strength) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  let rgb = night ? "36,13,24" : "69,30,15",
    grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    grad.addColorStop(t, "rgba(" + rgb + "," + strength * (1 - t * t) ** 3 + ")");
  }
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
g.beginPath();
g.roundRect(0, 0, 900, 320, 21);
g.clip();
g.drawImage(await loadImage(theme + ".png"), 0, 0, 900, 320);
pool(465, 276, 190, 31, 0.27);
pool(454, 282, 132, 20, 0.49);
pool(449, 288, 84, 9, 0.5);
for (let x of [405, 495]) {
  pool(x, 293, 44, 10, 0.43);
  pool(x, 295, 28, 5, 0.56);
}
pool(385, 276, 42, 9, 0.33);
const stage = createCanvas(1800, 640),
  p = stage.getContext("2d");
p.scale(2, 2);
const frame = createCanvas(900, 320),
  out = frame.getContext("2d");
const actor = createCanvas(704, 640),
  a = actor.getContext("2d");
const gradient = a.createLinearGradient(146, 145, 552, 500);
gradient.addColorStop(0, "#ffbb5524");
gradient.addColorStop(0.48, "#c6837b05");
gradient.addColorStop(1, "#6459c033");
const flight = new CatmullRomCurve3(
  [
    [734, 114, 0.19],
    [681, 81, 0.5],
    [625, 95, 0.83],
    [592, 131, 1],
    [576, 112, 1],
    [606, 78, 0.91],
    [629, 96, 0.9],
    [607, 121, 0.94],
    [578, 124, 1],
    [564, 95, 0.98],
    [545, 64, 1],
    [509, 46, 0.9],
    [488, 60, 0.8],
    [450, 61, 0.86],
    [406, 34, 0.89],
    [369, 51, 1],
    [330, 102, 1],
    [320, 75, 0.96],
    [280, 62, 0.8],
    [238, 97, 0.65],
    [182, 65, 0.08],
  ].map((v) => new Vector3(...v)),
);
function butterfly(t) {
  let u = (t - 6.08) / 6.12;
  if (u <= 0 || u >= 1) return;
  const { x, y, z } = flight.getPoint(u),
    tangent = flight.getTangent(u);
  p.save();
  p.translate(x, y);
  p.scale(z * 1.13, z * 1.13);
  p.rotate(-0.33 + tangent.y * 0.41);
  light(p, 0, -2, 32, "#ffb74647");
  for (let d of [-1, 1]) {
    p.save();
    p.scale(d, 1);
    let width = 0.69 + 0.34 * sin(t * 22) + 0.09 * d * cos(t * 22);
    p.scale(width, 1);
    p.rotate(0.29 + 0.16 * sin(t * 22));
    let silk = p.createRadialGradient(5, 0, 0, 8, -4, 14);
    silk.addColorStop(0, "#e6662e");
    silk.addColorStop(0.62, "#ffba36");
    silk.addColorStop(1, "#ffe483");
    oval(p, 6, 3, 6.5, 6, silk);
    oval(p, 8, -5, 8.5, 8.5, silk);
    oval(p, 10, -8, 3, 2.4, "#fff9d5");
    oval(p, 7, 4, 1.4, 1.6, "#ffe8a9");
    p.restore();
    p.beginPath();
    p.moveTo(0, -3);
    p.quadraticCurveTo(d, -10, d * 5, -11);
    p.strokeStyle = "#67351e";
    p.lineWidth = 0.94;
    p.stroke();
  }
  oval(p, 0, 0, 2, 7, "#713612");
  oval(p, 0, -5, 2.5, 2.5, "#7c431c");
  p.restore();
}
function heart(t) {
  let u = (t - 1.01) / 1.28;
  if (u <= 0 || u >= 1) return;
  p.save();
  p.translate(571 + 5 * sin(u * 5), 142 - u * 52);
  let k = min(1, 5 * u, 4 * (1 - u)) * (0.85 + 0.15 * cos(11 * u));
  p.scale(k, k);
  p.rotate(0.21);
  p.shadowBlur = 10;
  p.shadowColor = "#ab502636";
  p.shadowOffsetY = 4;
  p.beginPath();
  p.moveTo(0, 12);
  p.bezierCurveTo(-29, -5, -8, -20, 0, -8);
  p.bezierCurveTo(8, -20, 29, -5, 0, 12);
  const fill = p.createLinearGradient(0, -12, 0, 12);
  fill.addColorStop(0, "#ff9785");
  fill.addColorStop(1, "#e44a37");
  p.fillStyle = fill;
  p.fill();
  p.shadowBlur = 0;
  oval(p, -8, -6, 2.6, 2, "#ffded1");
  p.restore();
}
function ambiance(t) {
  p.save();
  p.lineCap = "round";
  let phase = (PI * 2 * t) / duration;
  // A wisp above the little mug, and a couple of warm glints.
  for (let j = 0; j < 2; j++) {
    let q = phase * 6 + j * PI;
    p.beginPath();
    p.moveTo(208 + j * 8, 86);
    p.bezierCurveTo(
      196 + 8 * j + 5 * cos(q),
      73,
      224 + 6 * j,
      73 + 4 * sin(q),
      206 + 9 * j + 5 * sin(q),
      54 + 6 * sin(q),
    );
    p.lineWidth = 2.1;
    p.strokeStyle = "rgba(255,251,237," + (0.23 + 0.12 * cos(q)) + ")";
    p.stroke();
  }
  if (night)
    for (let [x, y] of [
      [279, 79],
      [553, 55],
      [777, 31],
      [218, 13],
      [402, 8],
    ]) {
      let r = 11 + 7 * sin(phase * 5 + x);
      light(p, x, y, r, "#ffdc8a4c");
    }
  if (t > 12.8 && t < 15.04) {
    for (let i = 0; i < 2; i++) {
      let u = (t - 12.8 - 0.51 * i) / 1.62;
      if (u <= 0 || u >= 1) continue;
      p.save();
      p.translate(336 - 32 * u, 140 - 58 * u);
      p.rotate(-0.2 + u * 0.4);
      p.globalAlpha = sin(u * PI);
      p.scale(0.48 + u * 0.65, 0.48 + u * 0.65);
      p.lineWidth = 3.6;
      p.strokeStyle = night ? "#fff1cc" : "#906342";
      p.lineJoin = "round";
      p.beginPath();
      p.moveTo(-7, -8);
      p.lineTo(7, -8);
      p.lineTo(-7, 8);
      p.lineTo(7, 8);
      p.stroke();
      p.restore();
    }
  }
  p.restore();
}
mkdirSync(theme, { recursive: true });
async function paint(i) {
  let t = i / fps;
  p.clearRect(0, 0, 900, 320);
  p.drawImage(base, 0, 0, 900, 320);
  ambiance(t);
  a.clearRect(0, 0, 704, 640);
  a.drawImage(await loadImage("actors/" + i + ".png"), 0, 0);
  if (night) {
    a.save();
    a.globalCompositeOperation = "source-atop";
    a.fillStyle = gradient;
    a.fillRect(0, 0, 704, 640);
    a.fillStyle = "#1e10300c";
    a.fillRect(0, 0, 704, 640);
    a.restore();
  }
  p.drawImage(actor, 274, 0, 352, 320);
  butterfly(t);
  heart(t);
  out.clearRect(0, 0, 900, 320);
  out.drawImage(stage, 0, 0, 900, 320);
  writeFileSync(
    theme + "/frame" + String(i).padStart(4, "0") + ".png",
    frame.toBuffer("image/png"),
  );
}
let subset = process.argv.slice(3);
for (let i of subset.length ? subset.map(Number) : Array.from({ length: frames }, (_, i) => i))
  await paint(i);
