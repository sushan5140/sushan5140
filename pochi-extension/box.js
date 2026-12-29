// The README image and its link stay in the light DOM. Swapping out a slot
// hides them only once the first interactive frame is ready.
(() => {
  "use strict";
  const selector = [
    'img[alt^="Pochi in her little study"]',
    'img[src*="/pochi-room-day.webp"]',
    'img[src*="/pochi-room-night.webp"]',
  ].join(",");
  const overview = () => {
    const tab = new URL(location.href).searchParams.get("tab");
    return !tab || tab === "overview";
  };

  function attach(img, roam) {
    const picture = img.closest("picture") || img;
    const link = picture.closest("a");
    const original = roam ? picture : link || picture;
    const host = document.createElement("span");
    host.id = "pochi-study";
    host.style.cssText =
      "display:inline-block;position:relative;vertical-align:middle;" +
      "max-width:100%;line-height:0;aspect-ratio:900/320";
    host.style.width = (parseInt(img.getAttribute("width"), 10) || 700) + "px";
    const shadow = host.attachShadow({ mode: "open" });
    const slot = document.createElement("slot");
    const view = document.createElement(roam ? "picture" : "canvas");
    const style = document.createElement("style");
    style.textContent = `
      canvas, picture, img { width:100%; height:100%; display:block; }
      canvas, picture { position:absolute; inset:0; border-radius:2.333% / 6.563%;
        overflow:hidden; visibility:hidden; }
      canvas { touch-action:pan-y; cursor:pointer; user-select:none; }
      canvas:focus-visible { outline:3px solid #568442; outline-offset:2px; }
    `;
    shadow.append(style, slot, view);
    original.before(host);
    host.append(original);
    let disposed = false;
    let release;

    async function start() {
      if (roam) {
        // Leave the link usable but park an empty room behind the roaming pet.
        const source = document.createElement("source");
        source.media = "(prefers-color-scheme: dark)";
        source.srcset = chrome.runtime.getURL("sprites/night.webp");
        const set = new Image();
        set.alt = "Pochi’s study";
        set.src = chrome.runtime.getURL("sprites/day.webp");
        view.append(source, set);
        await set.decode();
      } else {
        view.width = 900;
        view.height = 320;
        view.tabIndex = 0;
        view.setAttribute("role", "button");
        view.setAttribute("aria-label", "Pet Pochi in her study");
        // Resolve the origin from an exposed file to support Chrome's dynamic URLs.
        const base = new URL("../", chrome.runtime.getURL("sprites/day.webp")).href;
        release = await globalThis.mountPochi(view, base);
      }
      if (disposed) {
        release?.();
        return;
      }
      slot.remove();
      view.style.visibility = "visible";
    }
    start().catch(() => {
      // A missing sprite must leave GitHub's own preview and link usable.
      view.remove();
    });
    return {
      connected: () => host.isConnected && host.contains(img),
      destroy() {
        disposed = true;
        release?.();
        // Also restore detached Turbo snapshots before they can be reused.
        if (original.parentNode === host) host.replaceWith(original);
        else host.remove();
      },
    };
  }

  globalThis.watchPochiStudy = function (roam) {
    let box;
    function refresh() {
      if (box?.connected()) return;
      box?.destroy();
      const img = overview() && document.querySelector(selector);
      box = img ? attach(img, roam) : null;
    }
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { childList: true, subtree: true });
    refresh();
    return () => {
      observer.disconnect();
      box?.destroy();
    };
  };
})();
