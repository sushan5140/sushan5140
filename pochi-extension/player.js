// No network service or visitor data. Resolve the drawings relative to this site
// or to Chrome's extension package. Returns a cleanup hook for Turbo navigation.
(() => {
  "use strict";
  const makeCanvas = (width, height) =>
    Object.assign(document.createElement("canvas"), { width, height });
  globalThis.mountPochi = async function (canvas, baseURL) {
    const images = {};
    await Promise.all(
      globalThis.pochiArt.map(async (name) => {
        const image = new Image();
        image.src = new URL("sprites/" + name, baseURL).href;
        await image.decode();
        images[name] = image;
      }),
    );
    const room = globalThis.makeRoom(images, makeCanvas, Path2D);
    const pet = globalThis.createPet();
    const g = canvas.getContext("2d");
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const events = new AbortController();
    const on = (target, name, listener) =>
      target.addEventListener(name, listener, { signal: events.signal });
    let visible = true,
      request = 0,
      last = 0,
      model = pet.snapshot(),
      tapStart = null,
      stillTimer;
    const night = () => (canvas.dataset.theme ? canvas.dataset.theme === "night" : dark.matches);
    const paused = () =>
      canvas.dataset.paused === "true" || (reduce.matches && canvas.dataset.paused !== "false");
    function paint() {
      const width = Math.round(
        Math.min(1800, Math.max(900, canvas.clientWidth * (window.devicePixelRatio || 1))),
      );
      if (canvas.width !== width || canvas.height !== Math.round((width * 320) / 900)) {
        canvas.width = width;
        canvas.height = Math.round((width * 320) / 900);
      }
      g.setTransform(canvas.width / 900, 0, 0, canvas.height / 320, 0, 0);
      g.imageSmoothingQuality = "high";
      room.render(g, model, night());
    }
    function frame(now) {
      if (!last) last = now;
      const elapsed = (now - last) / 1000;
      if (elapsed >= 1 / 60 - 0.001) {
        model = pet.step(Math.min(elapsed, 0.1));
        last = now;
        paint();
      }
      request = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(request);
      last = 0;
      clearTimeout(stillTimer);
      if (document.hidden || !visible) {
        pet.leave();
        return;
      }
      if (!paused()) request = requestAnimationFrame(frame);
      else if (reduce.matches) model = globalThis.profileFrame(0, night());
      paint();
    }
    function point(e) {
      const b = canvas.getBoundingClientRect();
      return [((e.clientX - b.left) * 900) / b.width, ((e.clientY - b.top) * 320) / b.height];
    }
    function activate(pos) {
      if (paused()) {
        if (!reduce.matches) return;
        const s = globalThis.profileFrame(0, night());
        room.render(g, { ...s, blink: 1, smile: 1, heart: 0.39 }, night());
        clearTimeout(stillTimer);
        stillTimer = setTimeout(paint, 900);
      } else if (pos) pet.tap(...pos);
      else pet.pet();
    }
    on(canvas, "pointermove", (e) => {
      if (!e.isPrimary || paused()) return;
      pet.point(...point(e));
      if (tapStart && Math.hypot(tapStart.x - e.clientX, tapStart.y - e.clientY) > 9) tapStart = null;
    });
    on(canvas, "pointerenter", (e) => {
      if (!paused() && e.pointerType === "mouse") pet.point(...point(e));
    });
    on(canvas, "pointerleave", () => {
      pet.leave();
      tapStart = null;
    });
    on(canvas, "pointercancel", () => {
      pet.leave();
      tapStart = null;
    });
    on(canvas, "pointerdown", (e) => {
      if (e.isPrimary && e.button === 0) tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(canvas, "pointerup", (e) => {
      if (tapStart?.id === e.pointerId) activate(point(e));
      tapStart = null;
      if (e.pointerType === "touch") pet.leave();
    });
    on(canvas, "click", (e) => {
      if (e.detail === 0) activate();
    });
    on(canvas, "keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!e.repeat) activate();
      }
    });
    on(document, "visibilitychange", sync);
    on(dark, "change", sync);
    on(reduce, "change", sync);
    const options = new MutationObserver(sync);
    options.observe(canvas, { attributes: true, attributeFilter: ["data-theme", "data-paused"] });
    const resize = new ResizeObserver(paint);
    resize.observe(canvas);
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    viewport.observe(canvas);
    sync();
    return () => {
      cancelAnimationFrame(request);
      clearTimeout(stillTimer);
      options.disconnect();
      resize.disconnect();
      viewport.disconnect();
      events.abort();
    };
  };
})();
