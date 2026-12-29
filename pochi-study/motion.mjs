// A closed sixteen-second performance. A glance precedes every head turn.
const { PI, sin, cos, min, max } = Math;
export const duration = 16,
  fps = 20,
  frames = fps * duration;
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const between = (t, a, b) => smooth((t - a) / (b - a));
const pulse = (t, a, b, c, d) => between(t, a, b) - between(t, c, d);
export function routine(t) {
  const f = (a, b, c, d) => pulse(t, a, b, c, d);
  const wave = f(0.55, 1.07, 2.07, 2.62);
  const beat = (t - 1.04) * PI * 3.75;
  const joy = f(0.92, 1.09, 1.84, 2.01) + f(10.25, 10.49, 11.04, 11.24);
  const read = f(3.1, 3.91, 6.44, 7.12);
  const down = f(2.95, 3.35, 6.35, 6.65);
  const look = f(6.63, 7.36, 9.68, 10.6);
  const glance = f(6.4, 6.91, 9.5, 10.24);
  const left = f(10.56, 11.39, 11.65, 12.38);
  const sleep = f(12.42, 13.43, 14.83, 15.47);
  const drowse = f(12.14, 12.6, 12.8, 13.32);
  const blink = max(
    ...[0.31, 2.86, 4.43, 6.7, 9.79, 11.94, 15.68].map((a) => f(a - 0.1, a, a + 0.058, a + 0.17)),
    f(12.45, 12.79, 14.85, 15.14),
    0.52 * drowse,
  );
  const page = between(t, 4.83, 5.59);
  const roll = sin(PI * page);
  const track = sin((PI * 2 * (t - 3.29)) / 1.61);
  const weight = sin((2 * PI * t) / duration),
    flutter =
      wave * sin(beat - 0.36) * 0.22 +
      sin((2 * PI * t * 12) / duration) * 0.45 +
      roll * 0.19 +
      0.48 * f(14.79, 15.11, 15.18, 15.48);
  return {
    t,
    yaw:
      0.025 * weight -
      0.097 * wave +
      read * (0.115 * track - 0.045) -
      0.17 * roll +
      look * (0.32 + 0.067 * sin(4.8 * t)) -
      0.23 * left -
      0.12 * sleep,
    pitch:
      -0.035 * wave +
      0.202 * read -
      0.106 * look +
      0.046 * cos(4 * t) * look -
      0.174 * left +
      0.204 * sleep +
      0.108 * drowse -
      0.072 * f(14.92, 15.28, 15.3, 15.65),
    tilt:
      -0.078 +
      0.198 * wave +
      0.023 * wave * sin(beat - 0.56) +
      0.061 * read +
      0.057 * read * track +
      0.16 * look -
      0.065 * left -
      0.112 * sleep +
      0.021 * weight,
    blink,
    joy,
    wave,
    beat,
    flutter,
    read,
    roll,
    page,
    sleep,
    gazeX:
      0.87 * glance -
      0.65 * f(10.36, 10.96, 11.57, 12.08) +
      0.83 * down * sin((2 * PI * (t - 3.08)) / 1.61),
    gazeY: -0.94 * down + glance * (0.62 + 0.35 * sin(t * 4)) + 0.78 * left,
  };
}
