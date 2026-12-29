# Pochi's little study

Pochi waves hello, reads a few lines, tracks a butterfly with her eyes, then nods off. The scene loops every 16 seconds. The profile shows the [day](../assets/pochi-day.webp) or [night](../assets/pochi-night.webp) version according to the reader's color scheme. The animation plays inside the README with no script or extension.

## How the puppet works

- `doll.mjs` builds Pochi in Three.js from curved surfaces, swept locks, stitched seams and joint groups. The character needs no imported mesh, photographs or sprite sheets.
- `motion.mjs` sets the timing. The eyes lead the head, the book tilts when a hand leaves it, and the bow lags behind. The feet stay anchored.
- `mesh.mjs` streams the shared geometry and pose transforms to `render.cpp`. This local CPU renderer handles depth, lighting, cloth fibers, shadows and glass highlights. The renderer reads the internal mesh stream from this project.
- `study.py` constructs and lights the miniature set in Blender. Both themes use the same camera.
- `studio.mjs` adds the contact shadows, butterfly, steam and other details. `encode.cjs` exports each 900 × 320 WebP at 20 frames per second.

## Rebuild

The build uses Bash, Node.js 24, npm, a C++17 compiler and Blender 4.3.2 on little-endian Linux. Allow about 1 GB of working disk space. From this directory run

```sh
npm ci
npm test
npm run build
```

Tests use the published images when local exports are absent. The build checks the newly rendered images. Set `JOBS=2` to use two character render workers. For a character-only revision, set `KEEP_SET=1` to reuse the two previously rendered set PNGs.

Review both local WebPs before copying them to the profile's assets directory. The build leaves the live files alone. The earlier study GIFs and desktop companion are independent of these exports.
