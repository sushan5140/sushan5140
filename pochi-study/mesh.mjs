import { world, pose } from "./doll.mjs";
import { spawn } from "node:child_process";
const geos = new Map();
world.traverse((o) => {
  if (o.isMesh && !geos.has(o.geometry)) geos.set(o.geometry, geos.size);
});
const u32 = (a) => Buffer.from(Uint32Array.from(a).buffer),
  floats = (a) => Buffer.from(Float32Array.from(a).buffer);
// Send shared vertex buffers once. Each following frame carries only the
// visible mesh IDs, material data and 3x4 transforms, in traversal order.
function header(scale) {
  let chunks = [u32([scale, geos.size])];
  for (let g of geos.keys()) {
    let p = g.attributes.position,
      n = g.attributes.normal;
    chunks.push(
      u32([p.count]),
      floats(p.array),
      u32([n.count]),
      floats(n.array),
      u32([g.index.count]),
      u32(g.index.array),
    );
  }
  return Buffer.concat(chunks);
}
function frame(key) {
  pose(key);
  let meshes = [];
  world.traverseVisible((o) => {
    if (!o.isMesh) return;
    const { k, c } = o.userData,
      m = o.matrixWorld.elements;
    const buf = Buffer.alloc(68);
    buf.writeInt32LE(geos.get(o.geometry), 0);
    buf.writeInt32LE(k, 4);
    floats([c >> 16, (c >> 8) & 255, c & 255, ...m.filter((v, i) => i % 4 !== 3)]).copy(buf, 8);
    meshes.push(buf);
  });
  return Buffer.concat([u32([meshes.length]), ...meshes]);
}
export async function render(scale, keys, cb) {
  if (!keys.length) return;
  if (!Number.isInteger(scale) || scale < 1 || scale > 5) throw Error("Invalid supersampling");
  const child = spawn("./felt", [], { stdio: ["pipe", "pipe", "inherit"] });
  const size = 352 * 320 * scale * scale * 4;
  child.stdin.write(header(scale));
  let n = 0;
  child.stdin.write(frame(keys[n]));
  let image = Buffer.allocUnsafe(size),
    offset = 0;
  for await (const chunk of child.stdout) {
    chunk.copy(image, offset);
    offset += chunk.length;
    if (offset === size) {
      n++;
      if (n < keys.length) child.stdin.write(frame(keys[n]));
      else child.stdin.end(u32([0]));
      await cb(n - 1, image);
      image = Buffer.allocUnsafe(size);
      offset = 0;
    }
  }
  if (n !== keys.length) throw Error("Short render");
}
