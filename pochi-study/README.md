# Pochi's study

[Day · standing](../assets/pochi-original-day.webp) · [Night · pillow](../assets/pochi-original-night.webp)

The two profile animations use Pochi's original drawings. Their source hashes are pinned in [character.mjs](character.mjs).

- [front.png](front.png) is the unmodified [desktop front view](https://github.com/sushan5140/Pochi/blob/fa0bbf8c8676580e3afbbd0c30688a5180827bbf/assets/turnaround/front.png).
- The [pillow pose](../pochi-extension/sprites/sleeping_pillow.png) comes directly from the profile extension. It matches the [desktop pillow drawing](https://github.com/sushan5140/Pochi/blob/fa0bbf8c8676580e3afbbd0c30688a5180827bbf/assets/poses/sleeping_pillow.png).

The portrait sheets supply Pochi's face, silhouette and clothes. Three.js sets the pivots for head, sprout and sleeves. Canvas draws the inked layers from the source each frame, backs the white gaps in the night sprite's eyes, and adds eyelids and small movements. The daytime hop and nighttime pillow squeeze each have a separate motion track. Blender renders the empty room in two lighting conditions. The profile displays a 16-second animated WebP that follows the reader's color scheme.

## Rebuild

From this directory with Node.js 24, npm, Bash and Blender 4.3.2 available, run

```sh
npm ci
npm test
npm run build
```

The build renders both sets locally. With existing day.png and night.png, run `KEEP_SET=1 npm run build` to update the animation alone. The local exports stay in this folder until you copy them to the repository's assets directory. Tests check the source hashes, opening silhouette and color agreement, pose limits, loop continuity and animation timing. With no local exports they check the committed WebPs.

The [previous plush experiment](https://github.com/sushan5140/sushan5140/tree/3e377cbc2f4cc2dc1dd50128a9e0a0d2a546ceae/pochi-study) is available in the project history.
