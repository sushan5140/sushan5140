import assert from "node:assert/strict";
import { test } from "node:test";
import "../pochi-extension/pet.js";

// Drive the actual browser controller on a virtual clock. No real-time waits.
function companion(seed = 5140) {
  return globalThis.createPet(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
}

function* run(pet, seconds, fps = 60) {
  let { x, y, phase, pose } = pet.snapshot();
  for (let i = 0; i < Math.ceil(seconds * fps); ++i) {
    const s = pet.step(1 / fps);
    // 900 × 320 stage, allowing for the hair, shoes and pillow.
    assert.ok(s.x >= 110 && s.x <= 790, "Pochi must fit between the walls");
    assert.ok(s.y >= 280 && s.y <= 294, "Pochi must stay on the floor");
    assert.ok(
      Math.hypot(s.x - x, s.y - y) <= 250 / fps + 1,
      `Position jumped at frame ${i}, ${fps} fps`,
    );
    assert.ok(Math.abs(s.focusX) <= 1 && Math.abs(s.focusY) <= 1);
    assert.ok(s.sleep >= 0 && s.sleep <= 1);
    assert.ok(s.blink >= 0 && s.blink <= 1);
    if (pose === "walk" && s.pose === "walk") {
      // stride.js plants a foot for half a 108 px cycle. Acceleration and
      // braking must use the same distance clock or the foot will slide.
      const step = ((s.phase - phase + 1) % 1) * 108;
      assert.ok(Math.abs(step - Math.abs(s.x - x)) < 1e-5, "Walk cycle drifted");
      assert.ok((s.x - x) * s.facing >= 0, "Pochi walked backwards");
    }
    x = s.x;
    y = s.y;
    phase = s.phase;
    pose = s.pose;
    yield s;
  }
}

function waitFor(pet, matches, seconds, message) {
  for (const s of run(pet, seconds)) if (matches(s)) return s;
  assert.fail(message);
}

for (const fps of [60, 15]) {
  test(`Pochi explores both ways, settles, naps and wakes unaided at ${fps} fps`, () => {
    const pet = companion();
    let x = pet.snapshot().x,
      left = 0,
      right = 0,
      awakeSeat = false,
      nap = false,
      woke = false;
    for (const s of run(pet, 90, fps)) {
      if (s.pose === "walk") {
        assert.ok(Number.isFinite(s.phase));
        left += Math.max(0, x - s.x);
        right += Math.max(0, s.x - x);
      }
      if (s.pose === "sit" && s.sleep < 0.1) awakeSeat = true;
      if (awakeSeat && s.sleep > 0.95) {
        assert.equal(s.pose, "sit");
        assert.equal(s.blink, 1, "Her eyes should be closed while asleep");
        assert.equal(x, s.x, "Her pillow should stay put");
        nap = true;
      }
      if (nap && s.sleep < 0.1 && s.pose === "walk") woke = true;
      x = s.x;
    }
    assert.ok(left > 150 && right > 150, "Expected meaningful travel in both directions");
    assert.ok(awakeSeat && nap && woke, "Expected sitting, a full nap and a return to walking");
  });
}

test("Eyes track the pointer in both axes and let go when it leaves", () => {
  const pet = companion();
  pet.point(20, 15);
  waitFor(pet, (s) => s.focusX < -0.25 && s.focusY < -0.25, 0.5, "Look up and left");
  pet.point(880, 305);
  waitFor(pet, (s) => s.focusX > 0.25 && s.focusY > 0.25, 0.5, "Look down and right");
  pet.leave();
  waitFor(pet, (s) => s.focusX < 0.2 && s.focusY < 0.2, 2, "Release the pointer");
});

test("Pochi approaches a moving pointer with room to spare", () => {
  const pet = companion();
  for (let frame = 0; frame < 60; ++frame) {
    pet.point(50 + 15 * Math.sin(frame / 30), 120);
    pet.step(1 / 30);
  }
  waitFor(pet, (s) => s.pose === "stand" && s.x < 180, 3, "She ignored the pointer");
});

test("Moving the cursor close to her pillow wakes her without a tap", () => {
  const pet = companion(7);
  const resting = waitFor(pet, (s) => s.sleep > 0.95, 60, "No nap");
  pet.point(resting.x + 100, resting.y - 100);
  waitFor(
    pet,
    (s) => s.sleep === 0 && s.blink < 0.1 && s.focusX > 0.25,
    1,
    "Pochi did not wake and look towards the cursor",
  );
});

test("Petting Pochi wakes her and produces a short-lived happy reaction", () => {
  const pet = companion();
  const resting = waitFor(pet, (s) => s.sleep > 0.95, 60, "No nap");
  pet.tap(resting.x, resting.y - 115);
  waitFor(
    pet,
    (s) => s.sleep < 0.2 && s.smile > 0.5 && s.heart >= 0 && s.heart < 1.5,
    1.5,
    "Expected a smile and a heart",
  );
  waitFor(
    pet,
    (s) => s.smile < 0.1 && !(s.heart >= 0 && s.heart < 1.5),
    3,
    "Reaction did not clear",
  );
});

test("A stroke over her head earns a smile without a click", () => {
  const pet = companion();
  const { x, y } = pet.snapshot();
  for (const dx of [-48, -24, 0, 24, 48]) {
    pet.point(x + dx, y - 170);
    pet.step(1 / 30);
  }
  waitFor(pet, (s) => s.smile > 0.5 && s.lift > 0.5, 0.5, "No greeting");
});

test("A tap elsewhere calls her over on foot", () => {
  const pet = companion();
  const { x } = pet.snapshot();
  const target = x < 450 ? 730 : 170;
  pet.tap(target, 286);
  assert.equal(pet.snapshot().x, x);
  let walked = false;
  waitFor(
    pet,
    (s) => {
      if (s.pose === "walk") walked = true;
      return walked && Math.abs(s.x - target) < 30;
    },
    8,
    "Did not walk to the tapped spot",
  );
});

test("A new destination interrupts an earlier trip", () => {
  const pet = companion();
  pet.tap(890, 286);
  waitFor(pet, (s) => s.pose === "walk" && s.x > 500, 2, "Never started walking right");
  pet.tap(10, 286);
  waitFor(pet, (s) => s.pose === "walk" && s.facing < 0, 1.5, "Failed to turn back");
  waitFor(pet, (s) => s.pose === "stand" && s.x <= 135, 5, "Did not settle at the left edge");
});

test("Rapidly changing targets at the corners never pull Pochi out of the box", () => {
  const pet = companion(42);
  for (let i = 0; i < 20; ++i) {
    const x = i % 2 ? 900 : 0,
      y = i % 4 < 2 ? 320 : 0;
    pet.point(x, y);
    pet.tap(x, y);
    for (const _ of run(pet, 0.6, 15)) {
      /* check bounds and speed */
    }
  }
  pet.leave();
  for (const _ of run(pet, 10, 15)) {
    /* finish the last trip */
  }
});
