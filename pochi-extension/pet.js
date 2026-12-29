// Both players describe Pochi in the same 900 x 320 room coordinates.
(() => {
  "use strict";
  const { PI, abs, min, max, sin, cos, sign } = Math;
  const clamp = (v, lo = 0, hi = 1) => max(lo, min(hi, v));
  const smooth = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
  const pulse = (t, a, b, c, d) => smooth((t - a) / (b - a)) - smooth((t - c) / (d - c));
  const TAU = 2 * PI,
    stride = 108;
  const floor = (x) => 287 + 7 * cos((x - 450) / 130);
  function compose(
    t,
    x,
    pose,
    facing,
    phase,
    focusX,
    focusY,
    crouch,
    sleep,
    blink,
    heart,
    butterfly,
  ) {
    const sit = pose === "sit";
    const smile = pulse(heart, 0, 0.15, 0.57, 0.77);
    const bow = 0.044 * sin((t * TAU * 13) / 24) + 0.105 * smile * sin(heart * 14);
    const breath = sin((t * TAU * 7) / 24);
    const nod = 0.017 * breath + 0.1 * focusY + 0.09 * crouch + 0.115 * sleep;
    const rock = 0.02 * sin((t * PI) / 3) - 0.082 * focusX + 0.096 * sleep + 0.078 * smile;
    const yaw = focusX * 0.165;
    const jump = sit ? 0 : max(0, 1 - ((heart - 0.34) / 0.207) ** 2) * 12;
    const lift = sit ? 0 : pulse(heart, 0.048, 0.26, 0.44, 0.7);
    const bend =
      crouch +
      (sit ? 0 : pulse(heart, 0, 0.1, 0.12, 0.2) + 0.5 * pulse(heart, 0.5, 0.56, 0.58, 0.74));
    if (butterfly) {
      const near = smooth((139 - abs(x - butterfly.x)) / 70);
      butterfly.y += (max(20, floor(x) - (sit ? 231 : 264)) - butterfly.y) * near;
    }
    return {
      t,
      x,
      y: floor(x),
      pose,
      facing,
      phase,
      focusX,
      focusY,
      crouch,
      sleep,
      blink: max(smooth((sleep - 0.08) / 0.63), blink, smile),
      heart,
      smile,
      bow,
      breath,
      nod,
      rock,
      yaw,
      jump,
      lift,
      bend,
      hug: sit ? 0.74 * sleep + 0.28 * breath + 0.85 * smile : 0,
      butterfly,
    };
  }
  // Integral of a trapezoidal velocity profile. Start and finish at rest.
  function travel(t, length, ramp) {
    const u = clamp(t, 0, length);
    const d = min(u, length - u);
    const v = (d < ramp ? (0.5 * d * d) / ramp : d - 0.5 * ramp) / (length - ramp);
    return u <= length * 0.5 ? v : 1 - v;
  }
  globalThis.createPet = function (random = Math.random) {
    const between = (a, b) => a + (b - a) * random();
    let x = 450,
      facing = 1,
      state = "idle",
      t = 0,
      age = 0,
      limit = 1.12;
    let start = 450,
      end = 450,
      ramp = 0,
      distance = 0,
      walks = 0,
      napAfter = 2;
    let gazeX = 0,
      gazeY = 0,
      lookAt = null,
      contact = -100,
      entered = -100;
    let glance = 0,
      blinkAt = 0.6,
      nextGlance = 1,
      heartAt = -100,
      goal = null,
      summoned = false;
    let sleeping = 0,
      nextFlight = between(4, 8),
      flight = -100,
      flightDir = 1,
      afterNap = false;
    let lastPet = -100,
      stroking = 0,
      petX = 0,
      petY = 0;
    function transition(mode, seconds) {
      state = mode;
      age = 0;
      limit = seconds;
    }
    const inReach = (a, b) =>
      abs(a - x) < 77 &&
      b > floor(x) - (state === "sit" || state === "nap" ? 213 : 252) &&
      b <= floor(x) + 6;
    function leave() {
      lookAt = null;
      stroking = 0;
    }
    function notice(a, b) {
      if (!Number.isFinite(a + b)) return;
      if (!lookAt || t - contact > 3.2) entered = t;
      if (lookAt && t - contact < 0.22 && inReach(a, b) && b < floor(x) - 68) {
        stroking += min(26, Math.hypot(a - petX, b - petY));
        if (stroking > 67 && t - lastPet > 2.8) {
          pet();
          stroking = 0;
        }
      } else stroking = 0;
      contact = t;
      lookAt = { x: a, y: b };
      petX = a;
      petY = b;
      // If she passes under the pointer she turns for a greeting.
      if (state === "walking" && !summoned && inReach(a, b) && b < floor(x) - 70 && age > 0.25)
        brake();
      if (state === "nap" && abs(x - a) < 170) transition("sit", between(1.55, 2.36));
    }
    function brake() {
      if (state === "walking" || state === "face") transition("look", 0.17);
    }
    function pet() {
      if (t - lastPet < 0.45) return;
      lastPet = t;
      goal = null;
      brake();
      if (state === "nap") transition("sit", 2.38);
      if (state === "idle" || state === "sit") limit = max(limit, age + 1.6);
      heartAt = t + (state === "look" ? 0.18 : 0);
    }
    function tap(a, b) {
      if (!Number.isFinite(a + b)) return;
      if (inReach(a, b)) {
        pet();
        return;
      }
      brake();
      goal = clamp(a, 110, 790);
      if (state === "nap" || state === "sit") transition("up", 0.58);
      if (state === "idle") limit = age + 0.16;
    }
    function depart() {
      summoned = goal !== null;
      let target = goal;
      goal = null;
      if (!summoned) {
        const dir = x < 338 ? 1 : x > 562 ? -1 : random() < 0.5 ? -1 : 1;
        target = clamp(x + dir * between(170, 446), 123, 777);
      }
      if (abs(target - x) < 25) {
        transition("idle", 1.1);
        return;
      }
      facing = sign(target - x);
      start = x;
      end = target;
      distance = 0;
      transition("face", 0.2);
    }
    function advance() {
      switch (state) {
        case "idle":
          if (goal !== null || walks < napAfter) depart();
          else {
            walks = 0;
            napAfter = 1 + Math.floor(random() * 3);
            transition("down", 0.58);
          }
          break;
        case "face": {
          const cruise = abs(end - start) / (summoned ? 172 : between(106, 143));
          ramp = min(0.32, cruise * 0.74);
          transition("walking", cruise + ramp);
          break;
        }
        case "walking":
          x = end;
          if (!summoned) walks++;
          transition("look", 0.18);
          break;
        case "look":
          transition("idle", goal === null ? between(1.37, 3.04) : 0.12);
          break;
        case "down":
          transition("sit", goal === null ? between(2, 4) : 0.12);
          break;
        case "sit":
          if (goal !== null || sleeping > 0.05 || afterNap) transition("up", 0.58);
          else transition("nap", between(5.5, 10.2));
          break;
        case "nap":
          transition("sit", between(1.4, 2.7));
          break;
        case "up":
          afterNap = false;
          transition("idle", goal === null ? between(0.55, 1.55) : 0.09);
          break;
      }
    }
    function insect() {
      const u = (t - flight) / 6;
      if (u < 0 || u >= 1) return null;
      return {
        x: 450 + flightDir * (375 - 750 * u) + 21 * sin(4 * t),
        y: 86 + 28 * sin(2.8 * t) + 10 * cos(5 * t),
        scale: pulse(u, 0, 0.13, 0.89, 1),
      };
    }
    function snapshot() {
      const mode =
        state === "walking"
          ? "walk"
          : state === "face" || state === "look"
            ? "turn"
            : state === "sit" ||
                state === "nap" ||
                (state === "down" && age >= limit * 0.5) ||
                (state === "up" && age < limit * 0.5)
              ? "sit"
              : "stand";
      const crouch = state === "up" || state === "down" ? pulse(age / limit, 0, 0.49, 0.51, 1) : 0;
      return compose(
        t,
        x,
        mode,
        facing,
        (distance / stride) % 1,
        gazeX,
        gazeY,
        crouch,
        sleeping,
        pulse(t - blinkAt, -0.085, 0, 0.04, 0.135),
        t - heartAt,
        insect(),
      );
    }
    function tick(dt) {
      t += dt;
      age += dt;
      if (state === "nap") afterNap = true;
      if (t >= nextFlight) {
        flight = t;
        flightDir = random() < 0.5 ? -1 : 1;
        nextFlight = t + between(18, 33);
      }
      if (t > blinkAt + 0.15) blinkAt = t + between(1.9, 4.32);
      if (t > nextGlance) {
        glance = between(-0.74, 0.74);
        nextGlance = t + between(1.15, 2.74);
      }
      if (state === "walking") {
        distance = abs(end - start) * travel(age, limit, ramp);
        x = start + facing * distance;
      }
      if (age >= limit) advance();
      sleeping = clamp(sleeping + dt * (state === "nap" ? 0.92 : -2.52));
      const mouse = lookAt && t - contact < 3.2;
      const target = mouse ? lookAt : insect();
      let aim = target ? clamp((target.x - x) / 136, -1, 1) : glance;
      let up = target
        ? clamp((target.y - (state === "sit" ? 181 : 155)) / 132, -1, 1)
        : 0.21 * sin(t * 1.8);
      if (state === "nap") {
        aim = 0;
        up = 0;
      }
      if (state === "down") {
        up = 0.74;
      }
      gazeX += (aim - gazeX) * (1 - Math.exp(-dt * 9));
      gazeY += (up - gazeY) * (1 - Math.exp(-dt * 9));
      // Give a moving pointer a short head start, then approach it once.
      if (
        mouse &&
        t - entered > 0.53 &&
        t - contact < 1.3 &&
        (state === "idle" || (state === "walking" && !summoned && (lookAt.x - x) * facing < 0)) &&
        goal === null &&
        abs(lookAt.x - x) > 182 &&
        t - lastPet > 1.8
      ) {
        brake();
        goal = clamp(lookAt.x + sign(x - lookAt.x) * 64, 110, 790);
        entered = t + 5;
        if (state === "idle") limit = min(limit, age + 0.19);
      }
    }
    function step(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Invalid elapsed time");
      while (dt > 0) {
        const slice = min(dt, 1 / 60);
        tick(slice);
        dt -= slice;
      }
      return snapshot();
    }
    return { step, snapshot, point: notice, leave, tap, pet };
  };
  // A seamless performance for the README. The night cut opens on the pillow.
  globalThis.profileFrame = function (time, night = false) {
    const t = ((time % 24) + (night ? 20.7 : 0)) % 24;
    let x = 450,
      pose = "stand",
      facing = 1,
      phase = 0,
      focusX = 0,
      focusY = 0;
    const f = (...args) => pulse(t, ...args);
    const butterfly = f(0.14, 0.83, 8.62, 9.31);
    const insect =
      butterfly > 0
        ? {
            x: 566 + 251 * smooth(t / 3.02) - 732 * smooth((t - 2.98) / 5.61) + 14 * sin(3.1 * t),
            y: 104 + 26 * cos(3 * t) + 13 * sin(4 * t),
            scale: butterfly,
          }
        : null;
    for (const [a, b, from, to] of [
      [0.99, 3.34, 450, 720],
      [4.63, 8.62, 720, 180],
      [9.7, 12.02, 180, 450],
    ]) {
      if (t < a - 0.26) break;
      facing = sign(to - from);
      const dist = travel(t - a, b - a, 0.31) * abs(to - from);
      x = from + dist * facing;
      if (t < a || (t >= b && t < b + 0.21)) pose = "turn";
      else if (t < b) {
        pose = "walk";
        phase = (dist / stride) % 1;
      } else pose = "stand";
    }
    if (insect) {
      focusX = clamp((insect.x - x) / 90, -1, 1) * butterfly;
      focusY = clamp((insect.y - 158) / 112, -1, 1) * butterfly;
    }
    if (t >= 13 && t < 21.8) pose = "sit";
    const sleep = f(14.61, 15.82, 19.49, 20.27);
    const blink = max(
      ...[0.56, 3.93, 4.59, 9.12, 12.98, 14.32, 20.41, 21.8, 23.65].map((a) =>
        f(a - 0.08, a, a + 0.044, a + 0.132),
      ),
    );
    const crouch = f(12.73, 13, 13.01, 13.31) + f(21.53, 21.79, 21.8, 22.12);
    focusX += 0.68 * f(13.28, 13.92, 14.27, 14.83) + 0.82 * f(20.78, 21.22, 21.58, 21.99);
    focusY += 0.57 * f(12.48, 12.88, 13.33, 13.65) - 0.61 * f(19.91, 20.27, 20.4, 20.7);
    const frame = compose(
      t,
      x,
      pose,
      facing,
      phase,
      focusX,
      focusY,
      crouch,
      sleep,
      blink,
      t - 22.42,
      insect,
    );
    // Pause on the original pillow drawing when her eyes open.
    frame.wake = f(20.18, 20.65, 20.74, 21.33);
    for (const key of ["rock", "nod", "bow", "breath", "hug"]) frame[key] *= 1 - frame.wake;
    return frame;
  };
})();
