(() => {
  "use strict";
  const { sin, cos, PI, min, max } = Math;
  globalThis.pochiArt = [
    "front.png",
    "sleeping_pillow.png",
    "three_quarter.png",
    "walk_1_contact_right.png",
    "walk_2_passing.png",
    "walk_3_contact_left.png",
    "day.webp",
    "night.webp",
  ];
  globalThis.makeRoom = (images, createCanvas, Path2D) => {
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

    function rig(night) {
      const img = images[night ? "sleeping_pillow.png" : "front.png"];
      const base = layer(img, null);
      if (night) {
        // The sprite's transparent white flecks in the whites of her eyes need a paper backing.
        const b = base.getContext("2d");
        // Matte only the bright fringe at the binary alpha edge of the older PNG.
        try {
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
        } catch (error) {
          if (error.name !== "SecurityError") throw error;
        }
        b.globalCompositeOperation = "destination-over";
        for (let x of [123, 200]) dot(b, x, 221, 19, 17, "#fffcf3");
      }
      const tuft = night ? nightTuft : dayTuft;
      const head = layer(base, night ? nightHead : headCut, night ? [tuft, sweat, surprise] : [tuft]);
      const sprout = layer(base, tuft);
      const accents = night ? layer(base, surprise + " " + sweat) : null;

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

      const [cx, cy, tx, ty, feet, scale] = night
        ? [149, 267, 158, 41, 419, 0.527]
        : [286, 534, 298, 154, 850, 0.333];
      return (g, s) => {
        const t = s.t;
        g.save();
        g.translate(0, -s.jump);
        g.scale(scale, scale);
        g.translate(-cx, -feet);
        const breath = s.breath * (night ? 2.1 : 3.3),
          dip = s.bend * 12 + 6 * s.sleep;
        const drift = night ? 1.2 * (1 - (s.wake || 0)) : 2.3;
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

          for (let i = 0; i < 2; i++) {
            const pivot = i ? 376 : 198;
            g.save();
            g.translate(pivot, 581);
            g.rotate((i ? 1 : -1) * (0.014 * s.breath - 0.58 * s.lift - 0.075 * s.bend));
            g.drawImage(sleeves[i], -pivot, -581);
            g.restore();
          }
        }

        g.drawImage(bottom, 0, 0);
        g.save();
        // Orthographic projection of the original neck pivot in Z-X-Y order.
        const a = cos(s.nod),
          b = sin(s.nod),
          v = sin(s.yaw),
          w = cos(s.yaw),
          depth = night ? 28 : 56;
        g.translate(cx + drift * sin(PI * t * 0.5), cy + breath + dip);
        g.rotate(s.rock);
        g.transform(w, b * v, 0, a, depth * v, -depth * b * w);
        g.translate(-cx, -cy);
        if (night) dot(g, 155, 41, 7, 5, "#292719");
        else dot(g, 302, 153, 13, 9, "#2d291d");
        g.drawImage(head, 0, 0);
        eyes(g, base, night, s);
        if (night && s.wake) {
          g.save();
          g.globalAlpha = s.wake;
          g.drawImage(accents, 0, 0);
          g.restore();
        }
        g.translate(tx, ty);
        g.rotate(s.bow);
        g.drawImage(sprout, -tx, -ty);
        g.restore();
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
    function pool(g, night, x, y, w, h, strength) {
      g.save();
      g.translate(x, y);
      g.scale(w, h);
      let rgb = night ? "6,10,31" : "26,34,59",
        grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        grad.addColorStop(t, "rgba(" + rgb + "," + strength * (1 - t * t) ** 3 + ")");
      }
      g.fillStyle = grad;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }

    function butterfly(p, t, insect) {
      if (!insect || insect.scale < 0.02) return;
      const { x, y, scale: z } = insect;
      p.save();
      p.translate(x, y);
      p.scale(z * 1.13, z * 1.13);
      p.rotate(-0.33 + sin(t * 2.8) * 0.41);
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
    function heart(p, t) {
      let u = (t - 0.04) / 1.28;
      if (u <= 0 || u >= 1) return;
      p.save();
      p.translate(95 + 5 * sin(u * 5), -151 - u * 52);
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
    function ambiance(p, night, s) {
      const { t } = s,
        duration = 24;

      p.save();
      p.lineCap = "round";
      let phase = (PI * 2 * t) / duration;
      // Steam curls from the two slightly different cup positions.
      const cup = night ? 100 : 94;
      for (let j = 0; j < 2; j++) {
        const q = phase * 6 + j * PI;
        p.beginPath();
        p.moveTo(cup + j * 3 - 2, 175);
        p.bezierCurveTo(
          cup + 6 * cos(q), 163, cup - 8 * cos(q), 158 + 4 * sin(q),
          cup + 6 * sin(q), 143 + 5 * sin(q),
        );
        p.lineWidth = 1.3;
        p.strokeStyle = "rgba(244,248,255," + (0.17 + 0.09 * cos(q)) + ")";
        p.stroke();
      }
      if (night) {
        light(p, 767, 147, 66 + 3 * sin(phase * 3), "#ffb7531d");
        light(p, 580, 34, 30, "#aedbff20");
      }

      // Falling blossoms behind the window. Each turns on two axes and
      // fades before crossing the sill, so the 24-second cut can loop.
      p.save();
      p.beginPath();
      p.rect(287, 19, 61, 61);
      p.rect(287, 90, 61, 47);
      p.rect(368, 19, 249, 118);
      p.clip();
      for (let i = 0; i < 12; i++) {
        const u = ((t * (2 + i % 3)) / duration + i * 0.618) % 1;
        const f = 2 * PI * u, z = 1.45 + (i % 4) * 0.57;
        const x = 287 + (i * 81) % 208 + 111 * u + 17 * sin(f * 2 + i);
        p.save();
        p.translate(x, 17 + 120 * u + 7 * sin(f * 3 + i));
        p.rotate(i + f + 0.9 * sin(f * 3));
        p.scale(z, z * (0.16 + 0.66 * cos(f * 3 + i)));
        p.globalAlpha = min(1, u * 6, (1 - u) * 6) * (night ? 0.59 : 0.86);
        p.fillStyle = night ? "#f5dfff" : "#ffb3ca";
        p.beginPath();
        p.moveTo(-1.3, 0);
        p.bezierCurveTo(-0.5, -0.8, 1.2, -1.1, 1, -0.1);
        p.bezierCurveTo(1.4, 0.8, 0.1, 0.9, -1.3, 0);
        p.fill();
        p.restore();
      }
      p.restore();

      // Suspended specks catch sunlight or lamplight in front of the furniture.
      for (let i = 0; i < 14; i++) {
        const q = phase * (1 + i % 3) + 7.3 * i;
        const x = 42 + (i * 223) % 810 + 15 * sin(q);
        const y = 35 + (i * 137) % 229 + 17 * cos(i + phase * 2);
        p.globalAlpha = (night ? 0.33 : 0.56) * (0.55 + 0.45 * sin(q + i));
        dot(p, x, y, 0.6 + i % 3 * 0.38, 0.82, night ? "#ffe7ad" : "#fffef9");
      }
      p.globalAlpha = 1;
      if (s.sleep > 0.4) {
        for (let i = 0; i < 2; i++) {
          let u = ((t + 4 - 0.61 * i) % 2.0) / 1.62;
          if (u <= 0 || u >= 1) continue;
          p.save();
          p.translate(s.x + (s.x > 755 ? -1 : 1) * (76 + 25 * u), s.y - 135 - 62 * u);
          p.rotate(-0.2 + u * 0.4);
          p.globalAlpha = sin(u * PI) * s.sleep;
          p.scale(0.48 + u * 0.65, 0.48 + u * 0.65);
          p.lineWidth = 3.6;
          p.strokeStyle = night ? "#fff1cc" : "#344769";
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

    const walk = globalThis.makeStride(images, createCanvas, Path2D);
    const stand = rig(false),
      sit = rig(true);
    function figure(p, s) {
      p.save();
      p.translate(s.x, s.y);
      if (s.pose === "walk") {
        p.scale(s.facing, 1);
        walk(p, s.phase);
      } else if (s.pose === "turn") {
        p.scale(-s.facing * 0.333, 0.333);
        p.drawImage(images["three_quarter.png"], -244, -854);
      } else if (s.pose === "sit") {
        p.scale(1, 1 - 0.025 * s.crouch);
        sit(p, s);
      } else {
        p.scale(1, 1 - 0.104 * s.crouch);
        stand(p, s);
      }
      p.restore();
    }
    // Project the current silhouette away from the window onto the rug.
    // A low-resolution shadow buffer softens the penumbra, while the
    // full-resolution character pass keeps the original ink and colours.
    const body = createCanvas(480, 640);
    const ink = body.getContext("2d");
    const shade = createCanvas(120, 160);
    const mask = shade.getContext("2d");
    const edge = createCanvas(480, 640);
    const rim = edge.getContext("2d");
    function cast(p, s, night) {
      ink.save();
      ink.clearRect(0, 0, 480, 640);
      ink.scale(2, 2);
      ink.translate(120 - s.x, 300 - s.y);
      figure(ink, s);
      ink.restore();

      // Keep light separate from the sprite rig. The window backlights
      // her hair, and the paper lamp warms the nearer edge at night.
      const nearLamp = max(0, 1 - Math.abs(s.x - 767) / 440);
      const offset = night ? (767 - s.x) / 95 : (510 - s.x) / 115;
      rim.save();
      rim.clearRect(0, 0, 480, 640);
      rim.drawImage(body, 0, 0);
      rim.globalCompositeOperation = "destination-out";
      rim.drawImage(body, -offset, night ? 4 : 5);
      rim.globalCompositeOperation = "source-in";
      const glow = rim.createLinearGradient(0, 110, 0, 560);
      glow.addColorStop(0, night ? "#c1ddffa3" : "#fff4c6ad");
      glow.addColorStop(1, night ? "#ffc98257" : "#fff1d33d");
      rim.fillStyle = glow;
      rim.fillRect(0, 0, 480, 640);
      rim.restore();
      ink.save();
      ink.globalCompositeOperation = "source-atop";
      const tint = ink.createLinearGradient(0, 100, 0, 580);
      tint.addColorStop(0, night ? "#4161a61a" : "#ffebbc0b");
      tint.addColorStop(1, night ? "#0a214c41" : "#2e487418");
      ink.fillStyle = tint;
      ink.fillRect(0, 0, 480, 640);
      if (night) light(ink, s.x < 767 ? 413 : 67, 302, 340, "#ffb04b" +
        Math.round(nearLamp * 45).toString(16).padStart(2, "0"));
      ink.drawImage(edge, 0, 0);
      ink.restore();
      mask.save();
      mask.clearRect(0, 0, 120, 160);
      mask.drawImage(body, 0, 0, 120, 160);
      mask.scale(0.5, 0.5);
      mask.translate(120 - s.x, 300 - s.y);
      mask.globalCompositeOperation = "source-in";
      const fade = mask.createLinearGradient(0, s.y, 0, s.y - 260);
      fade.addColorStop(0, "#1018339c");
      fade.addColorStop(0.55, "#10183352");
      fade.addColorStop(1, "#10183312");
      mask.fillStyle = fade;
      mask.fillRect(s.x - 120, s.y - 300, 240, 320);
      mask.restore();
      p.save();
      p.translate(s.x, s.y);
      p.transform(1, 0, night ? 0.31 : 0.45, -0.155, 0, 0);
      p.globalAlpha = night ? 0.59 : 0.84;
      for (let i = -1; i <= 1; i++) {
        p.save();
        p.globalAlpha /= 3;
        p.drawImage(shade, -120 + i * 2, -300 + i * 4, 240, 320);
        p.restore();
      }
      p.restore();
    }

    function render(p, s, night) {
      p.save();
      p.clearRect(0, 0, 900, 320);
      p.beginPath();
      p.roundRect(0, 0, 900, 320, 21);
      p.clip();
      p.drawImage(images[night ? "night.webp" : "day.webp"], 0, 0, 900, 320);
      ambiance(p, night, s);
      cast(p, s, night);
      const seated = s.pose === "sit";
      pool(
        p,
        night,
        s.x + 5,
        s.y - (seated ? 8 : 2),
        seated ? 113 : 93,
        seated ? 18 : 12,
        0.39 - s.jump * 0.007,
      );
      if (seated) pool(p, night, s.x, s.y - 6, 72, 11, 0.46);
      else if (s.pose === "walk") pool(p, night, s.x, s.y - 1, 55, 6, 0.42);
      else for (let dx of [-15, 15]) pool(p, night, s.x + dx, s.y - 1, 23, 5, 0.53);
      p.drawImage(body, s.x - 120, s.y - 300, 240, 320);
      butterfly(p, s.t, s.butterfly);
      p.translate(s.x, s.y);
      if (s.x > 756) p.scale(-1, 1);
      heart(p, s.heart);
      p.restore();
    }
    return { render, figure };
  };
})();
