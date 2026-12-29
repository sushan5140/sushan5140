(() => {
  // Keep the ink and fabric of the original side sheets. All pivots use
  // walk_2_passing's coordinate system, with the sole at y = 595.
  globalThis.makeStride = (images, makeCanvas, Path) => {
    const right = images["walk_1_contact_right.png"];
    const pass = images["walk_2_passing.png"];
    const left = images["walk_3_contact_left.png"];
    const scale = 0.42;
    const travel = 108 / scale;
    const { sin, cos, PI, max, min, atan2, hypot } = Math;
    const limit = (x) => min(1, max(0, x));
    function piece(img, [x, y, w, h], outline, dx = 0, shade = 0) {
      const canvas = makeCanvas(w, h);
      const g = canvas.getContext("2d");
      g.translate(-x, -y);
      g.clip(new Path(outline));
      g.drawImage(img, dx, 0);
      if (shade) {
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "rgba(62,33,17," + shade + ")";
        g.fillRect(0, 0, 300, 609);
      }
      return (ctx, px = 0, py = 0) => ctx.drawImage(canvas, x - px, y - py);
    }
    const head = piece(
      pass,
      [0, 0, 300, 320],
      "M0 0H300V318H217L191 302L175 298L148 301L131 298L133 302L111 298L95 291L76 296H0Z",
    );
    const pack = piece(
      pass,
      [30, 288, 100, 165],
      "M31 306L103 296L118 302L114 334L123 335L101 377L115 446H31Z",
    );
    const shirt = piece(
      right,
      [108, 285, 130, 168],
      "M113 319L119 300L139 286L182 287L219 303L230 347L226 348Q234 379 231 418L225 445L196 447L121 442L110 427L110 414L125 404L163 388L177 358L164 321Z",
      10,
    );
    const sleeve = piece(
      pass,
      [98, 312, 85, 158],
      "M101 387Q102 371 116 347Q131 316 151 317Q175 316 177 346Q179 368 163 384Q174 394 168 414Q171 420 167 427Q176 437 166 450Q161 465 144 462Q125 461 125 437L116 427Q106 426 105 408Z",
    );
    const shorts = piece(
      left,
      [90, 425, 155, 90],
      "M112 430L228 437L218 462L242 477L221 483Q192 501 168 507L158 509L145 508Q121 496 103 482L93 478L107 463Z",
    );
    const socks = [0, 0.12].map((v) =>
      piece(
        pass,
        [140, 490, 64, 86],
        "M143 498Q165 502 199 496L194 561L183 562L160 572L151 565Z",
        0,
        v,
      ),
    );
    const shoes = [0, 0.12].map((v) =>
      piece(
        pass,
        [120, 550, 114, 59],
        "M147 562Q174 570 187 559Q194 555 203 564L230 590L214 607H124L135 567Z",
        0,
        v,
      ),
    );

    // Lower hull of the original sole about (171,564). The support point
    // changes as the shoe rolls, keeping the inking level with the rug.
    const sole = [
      [-12, 29],
      [-5, 30],
      [6, 31],
      [25, 31],
      [31, 30],
      [39, 28],
      [42, 26],
    ];
    const strap = new Path("M95 305L99 287L142 294L129 326L126 430L91 419Z");
    const panel = new Path("M95 331L119 327L114 416L95 411Z");
    const cloth = new Path("M111 418Q94 336 123 309L155 313L185 325L183 388L150 412Z");
    // The stance foot counters the horizontal travel one for one. A cubic
    // return keeps velocity continuous at toe-off and at heel contact.
    function leg(g, phase, far, bob) {
      const p = (((phase + 0.25) % 1) + 1) % 1;
      const u = max(0, 2 * p - 1);
      const path = 171 + travel * (0.25 - p + u * u * (3 - 2 * u));
      const lift = 30 * sin(PI * u) ** 2;
      const roll =
        0.44 * limit((p - 0.39) / 0.11) * (1 - limit((u - 0.16) / 0.4)) -
        0.21 * max(0, 1 - Math.abs(u - 0.87) / 0.26) -
        0.105 * limit(1 - p / 0.105);
      let soleY = 0;
      const a = sin(roll),
        b = cos(roll);
      for (const [x0, y0] of sole) soleY = max(soleY, x0 * a + y0 * b);
      // Compensate for the ankle moving around the planted heel or toe.
      // Integrate the contact radius from a flat sole to this angle.
      const x = path + roll * (31 + soleY) * 0.5;
      const y = 595 - lift - soleY;
      const X = 171 + (x - 171) * 0.22;
      const Y = 486 + bob;
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.arc(0, -3, 21.5, 0, 2 * PI);
      g.lineWidth = 3;
      g.strokeStyle = "#352712";
      g.stroke();
      g.fillStyle = far ? "#dcca99" : "#f3e5bb";
      g.fill();
      g.rotate(atan2(X - x, y - Y));
      g.scale(1, (hypot(x - X, y - Y) + 14) / 66);
      socks[far](g, 171, 564);
      g.restore();
      g.save();
      g.translate(x, y);
      g.rotate(roll);
      shoes[far](g, 171, 564);
      g.restore();
    }
    return (g, phase) => {
      const theta = 2 * PI * phase;
      const contact = sin(theta) ** 2;
      const bob = 15 * contact;
      const swing = -0.7 * sin(theta - 0.11);
      g.save();
      g.scale(scale, scale);
      g.translate(-171, -595);
      leg(g, phase + 0.5, 1, bob);
      leg(g, phase, 0, bob);
      g.translate(0, bob);

      // The far arm clears the chest on the forward swing.
      g.save();
      g.translate(185, 345);
      g.rotate(-swing - 0.11);
      g.scale(-0.96, 0.96);
      sleeve(g, 146, 348);
      g.restore();
      g.save();
      shorts(g);
      g.fillStyle = "#513b20";
      g.fill(strap);
      g.fillStyle = "#885f33";
      g.fill(panel);
      g.translate(126, 322);
      g.rotate(-0.034 + 0.046 * sin(2 * theta - 0.9));
      pack(g, 126, 322);
      g.restore();
      // Underpaint only the cloth hidden by the contact sheet's sleeve.
      g.fillStyle = "#eddaab";
      g.lineWidth = 4;
      g.strokeStyle = "#352412";
      g.stroke(cloth);
      g.fill(cloth);
      shirt(g);
      g.save();
      g.translate(149 + 4 * sin(theta), 348);
      g.rotate(swing);
      sleeve(g, 146, 348);
      g.restore();
      g.save();
      g.translate(164, 293 + 3 * sin(2 * theta - 0.7));
      g.rotate(0.012 * sin(2 * theta - 0.66) + 0.013 * sin(theta));
      head(g, 164, 293);
      g.restore();
      g.restore();
    };
  };
})();
