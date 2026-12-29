# Pochi’s little study

[Visit Pochi](https://pochi-study.susan5140s.chatgpt.site/) · [Daytime](../assets/pochi-room-day.webp) · [Nighttime](../assets/pochi-room-night.webp) · [Chrome and Edge](../pochi-extension/)

Move the pointer inside the room. Pochi looks up, follows a moving hand and turns if she walks under it. Stroke her head or tap her to say hello. Tap the rug to call her over. With the study focused, Space or Enter gives her a pat. When left alone she chooses destinations, pauses, sits with her pillow and takes a nap. The live room can switch lighting or pause.

## What runs where

- GitHub renders a 24-second WebP at 20 frames per second in a 700-pixel-wide picture. Both color schemes show her whole routine. Reduced motion selects a still. The image links to the public interactive room.
- The public room and the optional extension use the same canvas renderer and live controller. The extension places that canvas inside the profile box for its user. When loading fails the GitHub preview remains available. The older roaming companion is available in the extension settings.
- The controller keeps its state in memory. It pauses out of view, supports pointer and touch input, and uses no analytics or external animation libraries.

## The drawings

The day and night views share a window, a sofa and a clear path across the rug. The renderer animates petals behind the window panes and steam above the tea. It projects a shadow from the current pose and applies light from the window and lamp in a separate pass. The original PNGs stay unchanged.

The six original PNGs in [sprites](../pochi-extension/sprites/) have their SHA-256 digests pinned in [character.mjs](character.mjs). The [desktop artwork](https://github.com/sushan5140/Pochi/tree/fa0bbf8c8676580e3afbbd0c30688a5180827bbf/assets) supplies her front, three-quarter and pillow views and three walk frames.

[Drawing](../pochi-extension/drawing.js) projects the head and sleeve pivots directly onto the canvas. The eyes, sprout and pillow move in their own layers. [Stride](../pochi-extension/stride.js) plants alternate feet with 108 room pixels per full cycle, moving the backpack and sleeves in time with her steps. [Pet](../pochi-extension/pet.js) contains the live state machine and the deterministic profile cut. [Player](../pochi-extension/player.js) manages visibility, input and scaling.

## Rebuild

From this folder with Node.js 24, npm and Bash installed, run

~~~sh
npm ci
npm test
npm run build
~~~

The build separates the day and night views in [the illustrated study](study-panels.png) and exports the backgrounds to the extension. It then renders the two profile animations and the reduced-motion stills. Set KEEP_SET=1 to reuse the prepared backgrounds. The earlier Blender script remains available for the previous 3D room. Run the following commands from the repository root to rebuild the unpacked extension archive.

~~~sh
(cd pochi-extension && zip -X -r ../assets/pochi-in-the-box.zip *.js *.json *.html README.md sprites)
~~~

The tests compare the original drawings with both neutral poses, check timing and movement, and simulate strokes, direction changes, naps and wake-ups. [The earlier standing and pillow version](https://github.com/sushan5140/sushan5140/tree/f6e1263e071534335da90b72b833203958c97f24/pochi-study) remains available.
