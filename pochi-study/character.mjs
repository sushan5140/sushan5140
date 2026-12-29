import { createCanvas, loadImage, Path2D } from "@napi-rs/canvas";
import { Object3D } from "three";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const duration = 16,
  fps = 20,
  frames = duration * fps;
const { PI, cos, sin, max, min } = Math;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const envelope = (t, a, b, c, d) => smooth((t - a) / (b - a)) - smooth((t - c) / (d - c));
export function routine(t, night) {
  const q = (t * PI) / 8;
  const f = (a, b, c, d) => envelope(t, a, b, c, d);
  const notice = f(6.42, 6.98, 9.5, 10.24),
    left = f(10.56, 11.26, 11.9, 12.77);
  const smile = night ? 0 : f(0.87, 1.02, 1.55, 1.74) + f(10.23, 10.43, 10.8, 11.03);
  const sleep = night ? f(11.84, 12.97, 14.73, 15.45) : 0;
  const blink = max(
    ...[0.39, 2.26, 4.82, 6.32, 9.48, 11.4, 15.63].map((a) => f(a - 0.082, a, a + 0.054, a + 0.14)),
    smile,
    night ? f(12.27, 12.61, 14.93, 15.17) : f(13.65, 13.76, 13.79, 13.93),
  );
  const tilt = f(0.54, 1.24, 1.83, 2.57) - 0.72 * f(3.72, 4.51, 5.05, 5.86);
  const breath = sin(q * 5),
    look = f(6.58, 7.34, 9.67, 10.51),
    inspect = f(10.68, 11.51, 12.11, 13.18);
  const hop = night ? 0 : max(0, 1 - ((t - 1.163) / 0.259) ** 2);
  const jump = hop * 15;
  const lift = night ? 0 : f(0.77, 1.1, 1.29, 1.85);
  const bend = night ? 0 : f(0.68, 0.86, 0.88, 1.015) + 0.65 * f(1.34, 1.47, 1.52, 1.78);
  return {
    blink,
    smile,
    sleep,
    breath,
    jump,
    bend,
    lift,
    nod:
      0.015 * sin(q * 5) +
      0.036 * tilt +
      0.08 * bend -
      0.087 * look +
      0.055 * inspect +
      0.13 * sleep,
    rock:
      0.012 * sin(4 * q) +
      0.012 * sin(q * 3) +
      0.087 * tilt -
      0.052 * look +
      0.065 * inspect +
      0.112 * sleep,
    yaw: 0.147 * look - 0.115 * inspect - 0.048 * tilt + 0.016 * sin(3 * q),
    bow:
      0.045 * sin(7 * q) +
      0.089 * lift * sin((t - 1.23) * 11) +
      0.124 * f(10.15, 10.4, 10.45, 10.78),
    focusX: notice * (0.91 + 0.09 * sin(4.8 * t)) - 0.86 * left - 0.29 * f(3.57, 3.8, 5, 5.27),
    focusY: -notice * (0.58 + 0.35 * sin(t * 4)) - 0.64 * left + 0.48 * f(3.6, 3.87, 5, 5.4),
    hug: night ? f(1.14, 1.62, 2.5, 3.25) + 0.7 * sleep : 0,
  };
}

export const originals = [
  ["front.png", "8625f05e968904a8c204a58d3bbbf83d682e4a5cc0b80ab87fe4295557102f75"],
  [
    "../pochi-extension/sprites/sleeping_pillow.png",
    "1338093c076c92e977d5db845d25419d67dc4d19837ac13210e803dfb1026531",
  ],
];
function layer(img, mask, erase = []) {
  const c = createCanvas(img.width, img.height),
    g = c.getContext("2d");
  if (mask) g.clip(new Path2D(mask));
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "destination-out";
  for (let p of erase) g.fill(new Path2D(p));
  return c;
}
function dot(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, 2 * PI);
  g.fill();
}
// Coordinates stay in the two original sheets. The drawing plane is orthographic.
// The pivot sits on the back of each joint, so a small turn shifts its front surface.
function joint(parent, x, y, z) {
  const o = new Object3D();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function project(g, node, x, y, depth, paint) {
  let m = node.matrixWorld.elements;
  g.save();
  g.transform(m[0], m[1], m[4], m[5], m[12] + depth * m[8], m[13] + depth * m[9]);
  g.translate(-x, -y);
  paint();
  g.restore();
}
const headCut = "M0 0 H512 V556 H380 L358 526 Q290 546 213 526 L189 554 H0Z";
const leftSleeve = "M127 551 L213 551 C206 584 213 618 201 649 L195 682 L187 721 H121 Z";
const rightSleeve = "M360 550 H456 V722 H387 L377 681 C369 633 363 609 360 550Z";
const nightHead = "M0 0H281V238L252 286L172 293L141 275L104 266L83 261L74 253L49 248H0Z";
const cushion =
  "M65 320 Q69 255 83 262 L107 274 L132 283 L142 271 L167 270 Q201 252 227 265 L253 265 L251 283 Q256 297 251 312 L270 336 L270 381 L218 375 L190 374 L154 368 Q150 343 117 345 L99 331Z";
const sweat = "M262 247H285V285H262Z";
const surprise = "M243 68H290V122H265L242 91Z";
const dayTuft = "M258 88H369L355 155L323 159L311 157L280 150Z";
const nightTuft = "M119 2H208L198 32L169 37L156 48L130 26Z";

function eyes(g, img, night, s) {
  const K = night ? 0.55 : 1,
    specs = night
      ? [
          [126.8, 222.8],
          [197, 224],
        ]
      : [
          [220.9, 449.1],
          [349.8, 449.1],
        ];
  for (const [i, [x, y]] of specs.entries()) {
    // Iris highlights and the original ink move together, independent of the head.
    let dir = i === 0 ? -1 : 1;
    g.save();
    g.translate(x, y);
    g.scale(K, K);
    let close = s.blink;
    if (close < 0.17) close = 0;
    if (close > 0.001) {
      g.save();
      g.scale(-dir, 1);
      const skin = g.createLinearGradient(0, -42, 0, 39);
      skin.addColorStop(0, night ? "#ffe6c3" : "#ffeac2");
      skin.addColorStop(0.7, night ? "#ffe6c6" : "#ffeac6");
      skin.addColorStop(1, night ? "#ffe0ba" : "#ffe5bd");
      g.beginPath();
      g.moveTo(-52, -2);
      if (night) {
        g.bezierCurveTo(-55, -37, -22, -53, -4, -51);
        g.bezierCurveTo(31, -51, 34, -17, 34, 0);
      } else {
        g.bezierCurveTo(-55, -30, -23, -50, -3, -46);
        g.bezierCurveTo(32, -40, 32, -17, 32, 0);
      }
      g.bezierCurveTo(33, 41, 10, 42, -6, 36);
      g.bezierCurveTo(-30, 33, -49, 18, -52, -2);
      g.fillStyle = skin;
      g.fill();
      g.restore();
    }
    if (close < 0.88) {
      g.save();
      if (close > 0.001) {
        g.beginPath();
        g.rect(-51, -46 + close * 57, 102, 82 - 73 * close);
        g.clip();
        g.drawImage(img, -x / K, -y / K, img.width / K, img.height / K);
      }
      if (Math.abs(s.focusX) + Math.abs(s.focusY) > 0.005) {
        g.save();
        g.beginPath();
        g.ellipse(0, 4.5, 26.2, 31.1, 0, 0, 2 * PI);
        g.clip();
        g.fillStyle = "#fffcf5";
        g.fillRect(-30, -32, 60, 70);
        g.translate(4.8 * s.focusX, 2.9 * s.focusY);
        g.drawImage(img, -x / K, -y / K, img.width / K, img.height / K);
        g.restore();
      }
      g.restore();
    }
    if (close > 0.052) {
      let y0 = close >= 0.88 ? 6 : -41 + 53 * close;
      let arc = close >= 0.88 ? (s.smile > 0.5 ? -26 : 17) : -23;
      g.beginPath();
      g.moveTo(-30, y0);
      g.quadraticCurveTo(0, y0 + arc, 28, y0);
      g.strokeStyle = "#2e2118";
      g.lineWidth = close > 0.85 ? 6 : 5;
      g.lineCap = "round";
      g.stroke();
    }
    g.restore();
  }
}

export async function createPochi(night) {
  const [path, sha] = originals[+night],
    src = readFileSync(new URL(path, import.meta.url));
  if (createHash("sha256").update(src).digest("hex") !== sha)
    throw Error("Pochi artwork changed: " + path);
  const img = await loadImage(src);
  const base = layer(img, null);
  if (night) {
    // The sprite's transparent white flecks in the whites of her eyes need a paper backing.
    const b = base.getContext("2d");
    // Matte only the bright fringe at the binary alpha edge of the older PNG.
    const rgba = b.getImageData(0, 0, base.width, base.height),
      d = rgba.data,
      row = base.width * 4;
    let before = d.slice();
    for (let j = row + 4; j < d.length - row - 4; j += 4) {
      const x = (j / 4) % base.width,
        y = Math.floor(j / row);
      if (
        (x > 94 && x < 227 && y > 188 && y < 248) ||
        (x > 240 && y < 125) ||
        (x > 259 && y > 244 && y < 285)
      )
        continue;
      if (
        d[j + 3] &&
        d[j] + d[j + 1] + d[j + 2] > 485 &&
        [-4, 4, row, -row].some((k) => !before[j + k + 3])
      )
        d[j + 3] = 0;
    }
    b.putImageData(rgba, 0, 0);
    b.globalCompositeOperation = "destination-over";
    for (let x of [123, 200]) dot(b, x, 221, 19, 17, "#fffcf3");
  }
  const tuft = night ? nightTuft : dayTuft;
  const head = layer(base, night ? nightHead : headCut, night ? [tuft, sweat, surprise] : [tuft]);
  const sprout = layer(base, tuft);
  const accents = night ? layer(base, surprise) : null;
  const drop = night ? layer(base, sweat) : null;
  const bottom = layer(
    base,
    null,
    night ? [nightHead, sweat, surprise] : [headCut, leftSleeve, rightSleeve],
  );
  const front = night ? layer(base, cushion) : null;
  const sleeves = night
    ? []
    : [
        layer(base, leftSleeve, ["M192 683L186 698Q181 717 173 717H211V683Z"]),
        layer(base, rightSleeve, ["M381 685L388 702Q398 716 401 717H369V685Z"]),
      ];
  const scene = new Object3D();
  const [cx, cy, tx, ty, feet, scale] = night
    ? [149, 267, 158, 41, 419, 0.653]
    : [286, 534, 298, 154, 850, 0.362];
  const neck = joint(scene, cx, cy, 0);
  const crown = joint(neck, tx - cx, ty - cy, night ? 28 : 56);
  const arms = night ? [] : [joint(scene, 198, 581, 0), joint(scene, 376, 581, 0)];
  return (g, t) => {
    t %= duration;
    const s = routine(t, night);
    g.save();
    g.translate(450, 294 - s.jump);
    g.scale(scale, scale);
    g.translate(-cx, -feet);
    const breath = s.breath * (night ? 1.85 : 3.3),
      dip = s.bend * 12 + 6 * s.sleep;
    const drift = night ? 1.2 : 2.3;
    neck.position.set(cx + drift * sin(PI * t * 0.5), cy + breath + dip, 0);
    neck.rotation.set(s.nod, s.yaw, s.rock, "ZXY");
    crown.rotation.z = s.bow;
    arms.forEach(
      (arm, i) =>
        (arm.rotation.z = (i ? 1 : -1) * (0.014 * s.breath - 0.58 * s.lift - 0.075 * s.bend)),
    );
    scene.updateMatrixWorld(true);
    if (night) {
      dot(g, 98, 255, 36, 11, "#2d2518");
      dot(g, 135, 268, 53, 20, "#c69c59");
      dot(g, 172, 323, 70, 47, "#b4ad64");
      dot(g, 111, 298, 28, 27, "#f4da9c");
    } else {
      // Cloth behind the sleeve pivots is only revealed on the hop.
      dot(g, 286, 532, 86, 29, "#312311");
      dot(g, 286, 532, 82, 25, "#eac681");
      dot(g, 286, 516, 98, 21, "#302b1d");
      for (let d of [-1, 1]) {
        dot(g, 286 + d * 79, 576, 20, 28, "#513620");
        dot(g, 286 + d * 79, 576, 18, 26, "#c79647");
        dot(g, 286 + d * 71, 630, 22, 70, "#43361d");
        dot(g, 286 + d * 71, 630, 19.5, 68, "#c08e46");
      }
      arms.forEach((arm, i) =>
        project(g, arm, arm.position.x, arm.position.y, 0, () => g.drawImage(sleeves[i], 0, 0)),
      );
    }
    g.drawImage(bottom, 0, 0);
    project(g, neck, cx, cy, night ? 28 : 56, () => {
      if (night) dot(g, 155, 41, 7, 5, "#292719");
      else dot(g, 302, 153, 13, 9, "#2d291d");
      g.drawImage(head, 0, 0);
      eyes(g, base, night, s);
      if (night) {
        let alpha = 1 - smooth((t - 0.5) / 1.4) + smooth((t - 15.15) / 0.85);
        g.save();
        g.globalAlpha = alpha;
        g.drawImage(accents, 0, 0);
        g.drawImage(drop, 0, sin((t * PI) / 2) * 4);
        g.restore();
      }
    });
    project(g, crown, tx, ty, 0, () => g.drawImage(sprout, 0, 0));
    if (night) {
      g.save();
      g.translate(163, 327 - 1.9 * s.hug + 0.65 * s.breath);
      g.rotate(0.009 * s.hug);
      g.drawImage(front, -163, -327);
      g.restore();
    }
    g.restore();
  };
}
