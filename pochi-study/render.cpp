// Small orthographic renderer for Three.js meshes. Input uses world units in
// CSS pixels. Retain geometry across poses and shade only the closest sample.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
using U = uint32_t;
struct V {
  float x, y, z;
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(float b) const { return {x * b, y * b, z * b}; }
  V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
  float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  V unit() const { return *this * (1.f / sqrtf(dot(*this) + 1.e-14f)); }
  V cross(V b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
};
struct Mat {
  V x, y, z, pos;
  V apply(V p) const { return x * p.x + y * p.y + z * p.z; }
  Mat normal() const { return {y.cross(z), z.cross(x), x.cross(y), {}}; }
};
float sat(float a) { return min(1.f, max(0.f, a)); }
V mix(V a, V b, float t) { return a + (b - a) * t; }
U hash32(U i) {
  i ^= i >> 16;
  i *= 0x7feb352du;
  i ^= i >> 15;
  i *= 0x846ca68bu;
  i ^= i >> 16;
  return i;
}
float rnd(U &s) {
  s = s * 1664525u + 1013904223u;
  return (s >> 8) * 5.960464478e-8f;
}
void readblock(void *p, size_t len) {
  if (len && fread(p, 1, len, stdin) != len)
    exit(2);
}
int integer() {
  int t;
  readblock(&t, 4);
  return t;
}
template <class T> void take(vector<T> &v) {
  int count = integer();
  if (count < 0 || count > 4000000)
    exit(3);
  v.resize(count);
  readblock(v.data(), v.size() * sizeof(T));
}
struct Geo {
  vector<V> pos, n;
  vector<U> tri;
};
struct Piece {
  int geom, kind;
  V rgb;
  Mat matrix;
};
static_assert(sizeof(Piece) == 68 && sizeof(V) == 12, "Mesh stream requires 32-bit fields");
struct Pixel {
  float z;
  V n, local;
  int id;
};
struct TV {
  V w, n, s;
};
vector<Geo> model;
vector<Piece> items;
vector<TV> vs;
vector<Pixel> surface;
vector<float> shadow;
vector<unsigned char> out;
int S, W, H;
const int M = 768;
V light = V{-.64, .84, .83}.unit(), right = V{light.z, 0, -light.x}.unit(), up = light.cross(right),
  halfV = (V{0, 0, 1} + light).unit();
V project(V v) { return {W * .5f + S * v.x, S * (289.f - v.y), v.z}; }
V sun(V v) {
  v.y -= 135;
  return {384 + right.dot(v) * 2, 384 + up.dot(v) * 2, light.dot(v)};
}
template <bool depth> void tri(int id, const Geo &g, int a, int b, int c) {
  auto &i = vs[a], &j = vs[b], &k = vs[c];
  V o = depth ? i.s : i.w, e = (depth ? j.s : j.w) - o, f = (depth ? k.s : k.w) - o;
  float det = e.x * f.y - e.y * f.x;
  if (fabsf(det) < .00001f)
    return;
  int x0 = max(0, (int)ceilf(o.x + min(0.f, min(e.x, f.x)))),
      y0 = max(0, (int)ceilf(o.y + min(0.f, min(e.y, f.y))));
  int stride = depth ? M : W;
  int x1 = min(stride - 1, (int)floorf(o.x + max(0.f, max(e.x, f.x)))),
      y1 = min((depth ? M : H) - 1, (int)floorf(o.y + max(0.f, max(e.y, f.y))));
  if (x1 < x0 || y1 < y0)
    return;
  float inv = 1 / det;
  for (int y = y0; y <= y1; y++) {
    for (int x = x0; x <= x1; x++) {
      float s = ((x - o.x) * f.y - (y - o.y) * f.x) * inv,
            t = ((y - o.y) * e.x - (x - o.x) * e.y) * inv;
      if (s < -.0002f || t < -.0002f || s + t > 1.0002f)
        continue;
      int l = y * stride + x;
      float z = o.z + e.z * s + f.z * t;
      if (depth) {
        shadow[l] = max(shadow[l], z);
        continue;
      }
      auto &q = surface[l];
      if (z <= q.z)
        continue;
      q = {z, (i.n * (1 - s - t) + j.n * s + k.n * t).unit(),
           g.pos[a] * (1 - s - t) + g.pos[b] * s + g.pos[c] * t, id};
    }
  }
}
struct Tap {
  int x, y;
  float w;
};
vector<Tap> ao, pcf;
void init() {
  for (int j = 0; j < 32; j++) {
    float a = j * 2.399963f, r = 1.25f * powf(1.112f, j);
    ao.push_back({int(roundf(r * S * cosf(a))), int(roundf(r * S * sinf(a))), 1.f / r});
    float w = 8.f * sqrtf((j + .5f) / 32.f);
    pcf.push_back({int(roundf(w * cosf(a))), int(roundf(w * sinf(a))), 1});
  }
}
float exposure(int x, int y, const Pixel &p) {
  float a = 0;
  for (auto d : ao) {
    int xx = x + d.x, yy = y + d.y;
    if (unsigned(xx) >= unsigned(W) || unsigned(yy) >= unsigned(H))
      continue;
    float dz = surface[yy * W + xx].z - p.z;
    if (dz < -35 || dz > 100)
      continue;
    V v{(float)d.x / S, -(float)d.y / S, dz};
    a += sat(p.n.dot(v.unit()) - .045f) * sat(1 - v.dot(v) * .00029f);
  }
  return max(.34f, 1 - 2.0f * a / ao.size());
}
float illumination(V pos, V n, float nl) {
  if (nl < .005f)
    return 0;
  V c = sun(pos + n * .85f);
  int x = int(c.x + .5f), y = int(c.y + .5f);
  if (x < 10 || x >= M - 10 || y < 10 || y >= M - 10)
    return 1;
  float total = 0;
  float dx = -n.dot(right) * .5f, dy = -n.dot(up) * .5f;
  for (auto t : pcf) {
    float delta = shadow[(y + t.y) * M + x + t.x] - c.z;
    float slope = dx * (x + t.x - c.x) + dy * (y + t.y - c.y);
    total += sat((delta * nl - slope - .2f) * 1.6f) * sat(delta * .38f);
  }
  return 1 - total / pcf.size();
}
float noise(V p) {
  U x = (int)floorf(p.x), y = (int)floorf(p.y), z = (int)floorf(p.z);
  return (hash32(x * 2747636419u ^ y * 19349663u ^ z * 83492791u) >> 8) * 5.960464478e-8f - .5f;
}
void store(int j, V rgb, float alpha = 255) {
  auto d = &out[j * 4];
  d[0] = clamp(rgb.x, 0.f, 255.f);
  d[1] = clamp(rgb.y, 0.f, 255.f);
  d[2] = clamp(rgb.z, 0.f, 255.f);
  d[3] = alpha;
}
void lighting(int x, int y) {
  int ind = y * W + x;
  auto &p = surface[ind];
  if (p.id < 0)
    return;
  auto &m = items[p.id];
  V n = p.n, uv = p.local, base = m.rgb, pos{(x - W * .5f) / S, 289 - (float)y / S, p.z};
  float occ = exposure(x, y, p), nl = max(0.f, n.dot(light)), direct = illumination(pos, n, nl);
  float grain = noise(uv * 157.f) * .22f + noise(uv * 45.f) * .12f + noise(uv * 19.f) * .05f;
  float sheen = powf(sat(1 - n.z), 2.5f);
  V rim{1.f, .86f, .66f};
  float fill = .785f + .092f * n.y + .06f * n.z;
  V intensity = V{1, .97f, .956f} * fill + V{1.f, .979f, .91f} * (.305f * nl * direct) +
                V{.108f, .117f, .138f} * sat(n.x * .78f + n.y * .52f - .2f);
  V shine = rim * (sheen * 22.f) + V{1, .87f, .7f} * (7 * nl * direct);
  switch (m.kind) {
  case 1: { // Skin. A diffuse dyed blush in face coordinates.
    float xx = (abs(uv.x) - .62f) * 5.5f, yy = (uv.y + .39f) * 6.7f;
    base = mix(base, {255, 121, 113}, .63f * expf(-xx * xx - yy * yy) * sat(uv.z * 3));
    grain *= .29f;
    shine = shine * .52f;
    break;
  }
  case 2: { // Ribbed knitted fabric
    float a = atan2f(uv.z, uv.x) * 51.f;
    float b = uv.y * 113.f + 2.3f * cosf(a * .5f);
    grain += .098f * cosf(a) + .11f * sinf(b) * (.65f + .35f * sinf(a));
    break;
  }
  case 3: { // Glass
    float v = powf(sat(n.dot(halfV)), 45.f);
    grain = 0;
    shine = V{1, .95f, .89f} * (v * 116 + sheen * 48 + 33 * sat((n.y - .23f) * 3));
    occ = .91f + .09f * occ;
    break;
  }
  case 4:
    store(ind, base);
    return;
  case 5:
    grain *= .26f;
    shine = shine * .4f;
    break;
  case 6:
    grain *= .2f;
    shine = shine + rim * (120 * powf(sat(n.dot(halfV)), 16));
    break;
  case 7:
    grain *= 1.3;
    shine = shine + rim * (15 * powf(sat(n.dot(halfV)), 4) * direct);
    break;
  case 8:
    grain *= .7f;
    break;
  }
  grain *= .61f;
  float bounce = sat((9.f - pos.y - pos.z * .075f) * .055f);
  V lit = base * intensity * (1 + grain) + shine;
  lit = lit * (V{occ, .96f * occ + .04f * occ * occ, .86f * occ + .14f * occ * occ} *
               (1 - .22f * bounce));
  store(ind, lit);
}
// Short felt filaments follow the object's surface and stay attached between poses.
void fuzz(int id, const Geo &g, int a, int b, int c, U seed) {
  int kind = items[id].kind;
  if (kind >= 3 && kind <= 6)
    return;
  auto i = vs[a], j = vs[b], k = vs[c];
  V e = j.w - i.w, f = k.w - i.w;
  e.z *= S;
  f.z *= S;
  V cross = e.cross(f);
  if (i.n.z + j.n.z + k.n.z < -.7f)
    return;
  float area = .5f * sqrtf(cross.dot(cross)) / (S * S);
  int count = int((kind == 1 ? 2 : 5) * area + rnd(seed));
  float length = (kind == 1 ? .52f : kind == 7 ? 1.42f : kind == 8 ? .7f : 1.1f) * S;
  for (int l = 0; l < count; l++) {
    float s = rnd(seed), t = rnd(seed);
    if (s + t > 1) {
      s = 1 - s;
      t = 1 - t;
    }
    V p = i.w * (1 - s - t) + j.w * s + k.w * t;
    V n = i.n * (1 - s - t) + j.n * s + k.n * t;
    float dx = rnd(seed) - .5f, dy = rnd(seed) - .5f, L = length * (.55f + rnd(seed) * .76f),
          tone = .82f + rnd(seed) * .43f;
    int x = int(p.x + .5f), y = int(p.y + .5f);
    if (x < 1 || x >= W - 1 || y < 1 || y >= H - 1)
      continue;
    int u = x + y * W;
    if (n.z < -.18f || surface[u].z > p.z + 1.25f)
      continue;
    auto src = &out[4 * u];
    V col = src[3] && surface[u].id == id ? V{float(src[0]), float(src[1]), float(src[2])}
                                          : items[id].rgb;
    col = col * tone + V{5, 4, 3};
    for (int m = 1; m <= int(L); m++) {
      int r = int(p.x + (n.x + dx * 1.45f) * m + .5f), q = int(p.y + (-n.y + dy * 1.45f) * m + .5f);
      if (unsigned(r) >= unsigned(W) || unsigned(q) >= unsigned(H))
        break;
      int idx = r + W * q;
      if (surface[idx].z > p.z + 2)
        break;
      auto d = &out[4 * idx];
      float w = .39f - .23f * m / L;
      if (!d[3])
        store(idx, col, 255 * w);
      else
        store(idx, mix({float(d[0]), float(d[1]), float(d[2])}, col, w), d[3] + (255 - d[3]) * w);
    }
  }
}
int main() {
  S = integer();
  if (S < 1 || S > 5)
    return 3;
  W = S * 352;
  H = S * 320;
  init();
  int total = integer();
  if (total < 1 || total > 4096)
    return 3;
  model.resize(total);
  for (auto &g : model) {
    take(g.pos);
    take(g.n);
    take(g.tri);
    if (g.pos.size() != g.n.size() || g.tri.size() % 3 != 0)
      return 3;
    for (U i : g.tri)
      if (i >= g.pos.size())
        return 3;
  }
  while (true) {
    take(items);
    if (items.empty())
      break;
    for (auto &obj : items)
      if (unsigned(obj.geom) >= model.size())
        return 3;
    surface.assign(W * H, {-999, {}, {}, -1});
    shadow.assign(M * M, -999);
    out.assign(4 * W * H, 0);
    for (int pass = 0; pass < 2; pass++) {
      if (pass)
        for (int y = 0; y < H; y++)
          for (int x = 0; x < W; x++)
            lighting(x, y);
      for (int id = 0; id < (int)items.size(); id++) {
        auto &ob = items[id];
        auto &g = model[ob.geom];
        vs.resize(g.pos.size());
        Mat nm = ob.matrix.normal();
        for (int k = 0; k < (int)vs.size(); k++) {
          V w = ob.matrix.apply(g.pos[k]) + ob.matrix.pos;
          vs[k] = {project(w), nm.apply(g.n[k]).unit(), sun(w)};
        }
        for (int k = 0; k < (int)g.tri.size(); k += 3) {
          int a = g.tri[k], b = g.tri[k + 1], c = g.tri[k + 2];
          if (pass)
            fuzz(id, g, a, b, c, hash32(ob.geom * 173 + k));
          else {
            tri<true>(id, g, a, b, c);
            tri<false>(id, g, a, b, c);
          }
        }
      }
    }
    if (fwrite(out.data(), 1, out.size(), stdout) != out.size())
      return 2;
    fflush(stdout);
  }
}
