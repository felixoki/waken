import { NOISE } from "./common";

export const getQuakeFrag = (): string => `
precision highp float;

uniform vec2 resolution;
uniform float uTime;
uniform float uSeed;
uniform float uRadius;
uniform float uMark;
uniform float uCrack;
uniform float uWave;
uniform float uFade;

varying vec2 fragCoord;
${NOISE}
const float TAU = 6.2831853;
const float SQUASH = 0.60;
const float SECTORS = 6.0;
const float REACH = 1.5;
const vec3 ABYSS = vec3(0.030, 0.024, 0.050);
const vec3 DEEP = vec3(0.100, 0.227, 0.459);
const vec3 BLUE = vec3(0.220, 0.522, 0.769);
const vec3 GLOW = vec3(0.290, 0.780, 0.949);
const vec3 PALE = vec3(0.780, 0.930, 1.000);

void over(inout vec3 col, inout float alpha, vec3 c, float a) {
  col = col * (1.0 - a) + c * a;
  alpha = alpha * (1.0 - a) + a;
}

float web(vec2 q) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 cell = vec2(mod(i.x + o.x, SECTORS), i.y + o.y);
      vec2 pt = o + 0.08 + 0.84 * vec2(hash(cell + uSeed), hash(cell + uSeed + 7.3)) - f;
      float d = dot(pt, pt);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return sqrt(d2) - sqrt(d1);
}

void main(void) {
  vec2 p = fragCoord - resolution * 0.5;
  vec2 e = vec2(p.x, p.y / SQUASH);
  float rad = length(e);
  float rn = rad / uRadius;
  float ang = atan(e.y, e.x);
  vec2 dir = vec2(cos(ang), sin(ang));
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (uMark > 0.001) {
    float wob = (noise(dir * 1.7 + uSeed) - 0.5) * 0.26 + (noise(dir * 5.3 - uSeed) - 0.5) * 0.08;
    float edge = 0.55 + 0.45 * uMark + wob;
    over(col, alpha, ABYSS, smoothstep(edge, edge * 0.2, rn) * uMark * 0.22);
    float rim = smoothstep(4.0, 0.0, abs(rn - edge) * uRadius);
    float broken = smoothstep(0.30, 0.60, noise(dir * 3.3 + uSeed + 4.0));
    float pulse = 0.75 + 0.25 * sin(uTime * 9.0 + noise(dir * 2.0 + uSeed) * 4.0);
    col += mix(DEEP, BLUE, broken) * rim * (0.1 + 0.9 * broken) * uMark * pulse * 0.30;
  }

  float glow = 1.0 - smoothstep(0.0, 0.55, uFade);
  float stay = 1.0 - smoothstep(0.35, 1.0, uFade);

  if (uCrack > 0.001) {
    over(col, alpha, ABYSS, smoothstep(0.9, 0.0, rn + (noise(e * 0.05 + uSeed) - 0.5) * 0.4) * uCrack * 0.40 * stay);

    float turn = (ang + 3.14159265) / TAU;
    float kink = (noise(dir * 1.2 + rn * 0.9 + uSeed) - 0.5) * 0.14;
    float bend = (noise(dir * 2.6 + rn * 1.6 - uSeed) - 0.5) * 0.06;
    vec2 q = vec2(turn * SECTORS + kink + bend, log(max(rn, 0.02)) * 0.5 + kink * 0.4 + uSeed);
    float span = rn * uRadius * (TAU / SECTORS);
    float d = web(q) * span * 0.5;

    float front = uCrack * REACH;
    float grown = smoothstep(front, front - 0.25, rn);
    float gaps = smoothstep(0.30, 0.42, noise(e * 0.090 + uSeed * 2.0)) * smoothstep(0.20, 0.30, noise(e * 0.240 - uSeed));
    float keep = grown * gaps * smoothstep(0.10, 0.20, rn) * smoothstep(REACH, REACH * 0.7, rn);
    float rough = noise(e * 0.200 + uSeed * 3.0);
    float width = (0.35 + 1.30 * rough * rough) * mix(1.0, 0.45, smoothstep(0.3, REACH, rn));
    float line = smoothstep(width, width * 0.25, d) * keep;

    over(col, alpha, ABYSS * 0.5, line * 0.85 * stay);

    float flick = noise(vec2(rn * 6.0 + turn * 20.0, uTime * 1.5 + uSeed));
    vec3 hue = mix(DEEP, BLUE, flick);
    hue = mix(hue, GLOW, smoothstep(0.9, 0.2, rn) * 0.5);
    col += hue * line * glow * (0.45 + 0.35 * flick);
    col += DEEP * exp(-d / 2.5) * keep * glow * 0.12;
  }

  for (int i = 0; i < 2; i++) {
    float k = float(i);
    float w = clamp(uWave * 1.3 - k * 0.3, 0.0, 1.0);
    if (w <= 0.0 || w >= 1.0) continue;

    float size = uRadius * (0.35 + 1.9 * (1.0 - pow(1.0 - w, 2.5)));
    float wander = ((noise(dir * 2.3 + uSeed + k * 5.0) - 0.5) * 0.16 + (noise(dir * 6.1 - uSeed + k * 2.0) - 0.5) * 0.06) * size;
    float d = abs(rad - size - wander);
    float thick = (1.5 + 3.0 * noise(dir * 3.1 + uSeed + k)) * (1.0 - w * 0.5);
    float power = pow(1.0 - w, 1.5) * (1.0 - k * 0.45);
    float broken = 0.08 + 0.92 * smoothstep(0.35, 0.62, noise(dir * 4.0 + uSeed + k * 9.0));
    float ring = smoothstep(thick, 0.0, d) * broken * power;
    vec3 tone = mix(BLUE, PALE, smoothstep(0.45, 0.85, noise(dir * 5.0 + k * 3.0 + uSeed)) * 0.6);
    col += tone * ring * 0.38;
    alpha = max(alpha, ring * 0.10);

    float wake = smoothstep(size + wander, size * 0.65, rad) * smoothstep(size * 0.35, size * 0.75, rad) * power;
    over(col, alpha, ABYSS, wake * 0.14 * (0.6 + 0.4 * noise(e * 0.06 + uSeed + k)));
  }

  vec2 m = min(fragCoord, resolution - fragCoord);
  gl_FragColor = vec4(col, alpha) * smoothstep(0.0, 24.0, min(m.x, m.y));
}
`;
