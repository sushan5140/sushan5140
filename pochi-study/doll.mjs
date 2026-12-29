import * as T from "three";
const { sin, cos, abs, PI, pow, max } = Math;
// Local material IDs correspond to render.cpp: felt, skin, knit, glass,
// catchlight, smooth, brass, hair, and short pile. Coordinates use +Y up.
const world = new T.Scene(),
  cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 36, 26),
  small = new T.SphereGeometry(1, 20, 14);
const V = (...a) => new T.Vector3(...a),
  xyz = (o, x, y, z) => o.position.set(x, y, z);
const group = (p, ...pos) => {
  const o = new T.Group();
  p.add(o);
  xyz(o, ...pos);
  return o;
};
function form(p, geo, c, k, x = 0, y = 0, z = 0, rx = 1, ry = 1, rz = 1) {
  let o = new T.Mesh(geo);
  o.userData = { c, k };
  p.add(o);
  xyz(o, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}
function egg(p, c, k, ...a) {
  return form(p, a[3] < 7 ? small : sphere, c, k, ...a);
}
function thread(p, c, k, r, pts) {
  const cur = new T.CatmullRomCurve3(pts.map((v) => V(...v)));
  return form(p, new T.TubeGeometry(cur, max(12, pts.length * 4), r, 9, false), c, k);
}
function sculpt(fn, m = 40, n = 30) {
  let arr = [],
    idx = [],
    g = new T.BufferGeometry();
  for (let j = 0; j <= n; j++)
    for (let i = 0; i < m; i++) {
      arr.push(...fn((i * PI * 2) / m, j / n));
      let k = j * m + i,
        b = j * m + ((i + 1) % m);
      if (j < n) idx.push(k, b, k + m, b, b + m, k + m);
    }
  g.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// A swept tuft with a narrow root and softly rounded end.
function lock(p, col, k, rows) {
  const curve = (indices) =>
    new T.CatmullRomCurve3(rows.map((r) => V(...indices.map((a) => r[a] || 0))));
  let center = curve([0, 1, 2]),
    size = curve([3, 4, 5]);
  const mesh = sculpt(
    (a, t) => {
      let v = center.getPoint(t),
        s = size.getPoint(t);
      return [v.x + s.x * cos(a), v.y + s.z * cos(a), v.z + s.y * sin(a)];
    },
    26,
    22,
  );
  return form(p, mesh, col, k);
}
function signed(x, h) {
  return Math.sign(x) * pow(abs(x), h);
}
const pillow = sculpt(
  (a, t) => {
    const b = PI * (0.5 - t),
      r = signed(cos(b), 0.8);
    return [signed(cos(a), 0.82) * r, signed(sin(b), 0.8), signed(sin(a), 0.82) * r];
  },
  64,
  48,
);
const skin = 0xffdfbc,
  hair = 0x302d29,
  ink = 0x332420,
  trim = 0x818d38,
  wool = 0xfff1cf,
  cream = 0xffe9ba;
const rig = group(world, 0, 0, 0);
rig.rotation.x = 0.102;
const torso = group(rig, 0, 0, 0),
  neck = group(torso, 0, 100, 6),
  head = group(neck, 0, 55, 0);
const face = form(head, pillow, skin, 1, 0, -6, 0, 80, 65, 66);
const bob = form(head, pillow, hair, 7, 0, 9, -20, 95, 79, 76);
const eyes = [],
  locks = [],
  sprout = group(head, 0, 86, 31);
for (let d of [-1, 1]) {
  // Ears, collar-length side locks, carved tips
  egg(head, skin, 1, 76 * d, -29, 15, 11, 17, 10);
  let side = group(head, 0, 70, 0);
  locks.push([side, d]);
  lock(side, 0x292623, 7, [
    [d * 39, 4, -3, 1, 1],
    [d * 67, -13, -1, 19, 26],
    [d * 81, -54, -7, 18, 47],
    [d * 87, -104, -9, 18, 40],
    [d * 79, -127, -10, 11, 25],
    [d * 58, -138, -8, 0.4, 0.4],
  ]);
  lock(side, 0x34312c, 7, [
    [d * 46, 3, 7, 2, 2],
    [d * 70, -16, 17, 14, 19],
    [d * 82, -56, 20, 17, 28],
    [d * 94, -93, 14, 14, 27],
    [d * 109, -99, 2, 0.2, 0.2],
  ]);
  lock(side, hair, 7, [
    [d * 32, 8, 25, 1, 1],
    [d * 58, -16, 40, 17, 15],
    [d * 70, -55, 39, 15, 19],
    [d * 73, -88, 32, 9, 19],
    [d * 69, -116, 39, 7, 11],
    [d * 73, -130, 35, 0.5, 0.5],
  ]);
  // A small bead eye set into the wool face
  let root = group(head, d * 33, -19, 61);
  root.rotation.y = d * 0.28;
  const eye = group(root, 0, 0, 0),
    iris = group(eye, 0, 0, 0),
    lid = group(root, 0, 0, 0);
  egg(iris, 0x34231c, 3, 0, 0, 0, 12.2, 14.9, 6.2);
  egg(iris, 0x98742c, 3, 0, -3, 0.65, 10.35, 10.7, 5.95);
  egg(iris, 0x211812, 3, 0, 1, 1.1, 9.85, 11.4, 6.55);
  egg(iris, 0x171517, 3, 0, 2, 1.6, 8.25, 9.8, 6.6);
  egg(iris, 0xfffdf0, 4, -3.4, 6.9, 7.6, 3.45, 3.65, 1);
  egg(iris, 0xfffced, 4, 3.7, 4.1, 8.1, 1.35, 1.35, 1);
  egg(iris, 0xffeaa8, 4, 4.8, -7.5, 6, 1.1, 1.2, 1);
  thread(iris, 0x2c201d, 5, 1.44, [
    [-10 * d, 7, 3],
    [-5 * d, 12.4, 3],
    [2 * d, 13.3, 2],
    [9 * d, 10, 1],
    [13 * d, 10, 0.7],
  ]);
  thread(lid, ink, 5, 1.95, [
    [-10, 0, 2],
    [-5, 3.7, 4],
    [1, 4.6, 4],
    [6, 3.4, 4],
    [10, 0, 2],
  ]);
  thread(root, 0x66412b, 8, 1.45, [
    [-7 * d, 22, 3],
    [-2 * d, 24, 3],
    [5 * d, 24, 2],
    [9 * d, 22, 1],
  ]);
  eyes.push({ root, eye, iris, lid, d });
}
const mouth = group(head, 0, -34, 62);
thread(mouth, 0x773b28, 5, 1.36, [
  [-6, 1.7, 0.6],
  [-3, -1, 0.3],
  [0, -1.7, 0.15],
  [3, -1, 0.3],
  [6, 1.7, 0.6],
]);
egg(mouth, 0x85452a, 5, -6, 1.7, 0.6, 1.33, 1.33, 1.33);
egg(mouth, 0x85452a, 5, 6, 1.7, 0.6, 1.33, 1.33, 1.33);
// Fringe follows the curvature of the forehead, with individually shaped tips.
for (let [x, end, slant, c] of [
  [-55, 4, 2, 0x34302b],
  [-38, 10, 5, hair],
  [-18, 7, -1, 0x312e29],
  [2, 8, 5, hair],
  [23, 12, 3, 0x34312b],
  [44, 7, 1, hair],
  [57, 0, 4, 0x312e29],
]) {
  let z = 65 - abs(x) ** 2 * 0.0056;
  lock(head, c, 7, [
    [x * 0.41, 81, 10, 2, 1],
    [x * 0.71, 68, 38 - abs(x) * 0.19, 19, 12],
    [x * 0.87, 41, z - 5, 19, 13],
    [x, 15, z, 14, 10],
    [x + slant, end + 3, z + 2, 10, 7],
    [x + slant + 4, end, z + 1, 1, 0.2],
  ]);
}
lock(sprout, hair, 7, [
  [23, 27, -2, 0.2, 0.2],
  [18, 25, -2, 8, 7],
  [9, 17, 2, 8, 7],
  [2, 3, 2, 4, 4],
  [-1, -3, 2, 0.1, 0.1],
]);
for (let d of [-1, 1]) {
  const flap = group(sprout, 13 * d, 1, 22);
  flap.rotation.z = d * 0.39;
  form(flap, pillow, 0x93ad37, 8, 0, 0, 0, 16, 13, 9);
  thread(flap, 0x668325, 5, 1.1, [
    [d * -9, 0, 8],
    [0, 0, 9.25],
    [d * 6, 1.7, 8.6],
  ]);
}
egg(sprout, 0xc0c940, 8, 0, -4, 29, 6.9, 7.5, 7.1);
// Rounded linen satchel
const bag = group(torso, -46, 48, -28);
bag.rotation.y = -0.95;
bag.rotation.z = 0.1;
form(bag, pillow, 0x9a5627, 0, 0, 0, 0, 36, 46, 23);
form(bag, pillow, 0xc47e3a, 0, 0, 8, 35, 43, 22);
form(bag, pillow, 0xb46731, 0, 0, 3, 19, 27, 30, 16);
thread(bag, 0xb77031, 8, 4, [
  [-18, 32, 0],
  [-14, 49, 0],
  [1, 54, 0],
  [14, 48, 0],
  [19, 33, 0],
]);
form(bag, pillow, 0xd48e45, 8, 0, 15, 24, 27, 16, 14);
form(bag, pillow, 0x6f3924, 8, 0, 0, 38, 5.6, 13, 2);
form(bag, pillow, 0xf1ab50, 6, 0, 1, 40, 6, 5, 2);
for (let i = -5; i <= 5; i++)
  egg(bag, 0xffca8b, 5, i * 4, 5, 35 - Math.pow(i * 0.395, 2), 1.4, 0.8, 1);
// Sweater, olive rompers, hood
egg(torso, 0x586026, 0, 0, 31, 3, 57, 31, 51);
egg(torso, wool, 2, 0, 65, 2, 54, 52, 48);
egg(torso, 0x79883b, 0, 0, 43, 13, 53, 34, 46);
for (let d of [-1, 1]) {
  const strap = [
    [d * 40, 90, -23],
    [d * 37, 103, 12],
    [d * 34, 91, 36],
    [d * 29, 58, 49],
  ];
  thread(torso, 0xb57633, 0, 5.5, strap);
  thread(torso, trim, 0, 6, [
    [d * 24, 94, 33],
    [d * 24, 85, 39],
    [d * 22, 62, 51],
  ]);
  egg(torso, 0xe3a543, 6, 22 * d, 62, 56, 4.4, 4.4, 2.1);
  egg(torso, wool, 2, d * 29, 94, 5, 34, 17, 43).rotation.z = 0.22 * d;
  thread(torso, 0xffeac8, 2, 7.5, [
    [d * 56, 99, 24],
    [d * 31, 94, 41],
    [d * 16, 89, 44],
    [0, 85, 44],
  ]);
}
// Socks, turned-out shoes and embroidered soles
const feet = [];
for (let d of [-1, 1]) {
  const leg = group(rig, 43 * d, 25, 52);
  leg.rotation.y = 0.23 * d;
  egg(leg, 0x6d752d, 0, -3 * d, 0, -20, 25, 23, 36);
  egg(leg, cream, 2, 0, 0, 6, 20, 20, 20);
  const foot = group(leg, 0, 0, 19);
  feet.push([foot, d]);
  foot.name = d < 0 ? "left foot" : "right foot";
  egg(foot, 0x413124, 0, 0, 0, 0, 20, 24, 16);
  form(foot, pillow, 0x65462d, 0, 0, -1, 8, 18, 21, 11);
  form(foot, pillow, 0xb77643, 8, 0, 0, 12, 15.5, 18.6, 9);
  for (let i = 0; i < 20; i++) {
    let a = (PI * i) / 10;
    let sew = egg(foot, 0xf9cd8b, 5, 12 * cos(a), 15 * sin(a), 20.25, 1.42, 0.54, 0.7);
    sew.rotation.z = a + PI / 2;
  }
}
// Little forest journal
const book = group(torso, 0, 55, 73);
book.name = "journal";
for (let d of [-1, 1]) {
  const cover = group(book, 0, 0, 0);
  cover.rotation.y = d * 0.41;
  form(cover, pillow, 0xffe8b6, 5, d * 19.25, 4, -6.5, 18.9, 21, 6.85);
  for (let k of [-10, -6, -2])
    thread(cover, 0xfff4d0, 5, 0.9, [
      [0, 23, k],
      [d * 10, 25, k],
      [d * 26, 25, k],
      [d * 37, 24, k],
    ]);
  form(cover, cube, 0x34614f, 0, d * 20, 0, 1, 40, 40, 2.5);
  for (let j of [-1, 1])
    thread(cover, 0x4c785f, 8, 1.3, [
      [0, j * 20, 1],
      [d * 40, j * 20, 1],
    ]);
  thread(cover, 0x3f6953, 8, 1.3, [
    [d * 40, -20, 1],
    [d * 40, 20, 1],
  ]);
  if (d === 1) {
    for (let j of [-1, 1])
      thread(cover, 0xdbae51, 6, 0.43, [
        [4, j * 16, 2.51],
        [d * 35, j * 16, 2.51],
      ]);
    for (let i of [-1, 1])
      egg(cover, 0xf1bf5a, 6, 21 + 3 * i, 3, 2.6, 2.9, 6.4, 1.45).rotation.z = -i * 0.76;
    thread(cover, 0xffd477, 6, 0.7, [
      [21, -5, 3],
      [21, 1, 3],
    ]);
  }
}
thread(book, 0x28443d, 0, 2.7, [
  [0, -20, 0],
  [0, 20, 0],
]);
// A curved page lifted at the outer edge, hinged on the spine.
const paper = group(book, 0, 1, -3);
const leaf = new T.PlaneGeometry(37, 45, 24, 3);
leaf.translate(18.5, 0, 0);
const pos = leaf.getAttribute("position");
for (let i = 0; i < pos.count; i++) pos.setZ(i, -3.8 * Math.sin((pos.getX(i) * Math.PI) / 37));
leaf.computeVertexNormals();
form(paper, leaf, 0xffedc2, 5);
const arms = [];
for (let d of [-1, 1]) {
  const elbow = group(torso, 46 * d, 80, 7);
  egg(elbow, wool, 2, 0, -17, 0, 18.5, 29, 20);
  let wrist = group(torso, 0, 0, 0);
  egg(wrist, wool, 2, 0, -17, 0, 18, 28, 19);
  egg(wrist, trim, 2, 0, -34, 0, 16, 6, 17);
  egg(wrist, skin, 0, 0, -46, 0, 13.5, 13, 14.5);
  egg(wrist, skin, 0, -d * 10, -42, 3, 6, 8, 7);
  arms.push({ d, wrist, elbow });
}
const vecDown = V(0, -1, 0);
function bone(obj, a, b, len) {
  let dir = b.clone().sub(a);
  obj.position.copy(a);
  obj.quaternion.setFromUnitVectors(vecDown, dir.clone().normalize());
  obj.scale.y = dir.length() / len;
}
export function pose({
  t = 0,
  yaw = 0,
  pitch = 0,
  tilt = 0,
  blink = 0,
  joy = 0,
  wave = 0,
  gazeX = 0,
  gazeY = 0,
  flutter = 0,
  read = 0,
  beat = 0,
  roll = 0,
  page = 0,
  sleep = 0,
} = {}) {
  let phase = (t * PI) / 8,
    breath = sin(phase * 5),
    lift = breath * 1.7 + joy * 3 - 3 * sleep;
  torso.position.y = lift;
  neck.rotation.set(pitch + 0.018 * sin(phase * 5 + 0.7), yaw, tilt, "YXZ");
  sprout.rotation.z = -0.14 + 0.045 * sin(phase * 6) + 0.21 * flutter;
  for (let [o, d] of locks) o.rotation.z = 0.013 * sin(phase * 6) + 0.035 * flutter;
  for (let { d, eye, lid, iris, root } of eyes) {
    const closed = max(blink, joy);
    eye.scale.y = max(0.08, 1 - closed * closed);
    eye.visible = closed < 0.75;
    lid.visible = !eye.visible;
    lid.scale.y = 0.45 + 0.56 * joy;
    iris.position.x = 3.4 * gazeX;
    iris.position.y = 3 * gazeY;
    lid.rotation.z = d * joy * 0.06;
  }
  mouth.scale.set(1 + 0.24 * joy, 1 + joy * 0.65, 1);
  paper.rotation.y = 0.31 + page * (PI - 0.62);
  paper.visible = roll > 0.01;
  paper.rotation.z = 0.31 * roll;
  paper.rotation.order = "YXZ";
  book.position.y = 56 + 3 * read + sin(phase * 5 + 0.67) - 9 * wave - 6 * sleep;
  book.rotation.set(0.14 + 0.06 * read, -0.11 * wave, 0.05 * read - 0.16 * wave);
  for (let [f, d] of feet) {
    f.rotation.z = -0.33 * d;
    f.rotation.x = -0.28 + 0.07 * sin(t * 2.2 + d) * joy;
  }
  for (let { d, wrist, elbow } of arms) {
    const w = d > 0 ? wave : 0;
    const hand = V(d * 40, book.position.y - 3, 75);
    if (d < 0) hand.y += 6 * wave;
    if (d > 0) {
      hand.y += 19 * roll;
      hand.x -= 12 * roll;
      hand.z += 7 * roll;
    }
    const joint = V(d * 60, 50 + 3 * read, 35);
    joint.lerp(V(d * 76, 72, 49), w);
    hand.lerp(V(96 + 11 * sin(beat), 112 - 4 * cos(beat), 65), w);
    hand.x += 13 * sin(PI * w);
    hand.z += 9 * sin(PI * w);
    bone(elbow, elbow.position, joint, 37);
    bone(wrist, joint, hand, 46);
  }
  world.updateMatrixWorld();
}
export { world };
