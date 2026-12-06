// GLSL fields for <DitherShader>. Each defines `vec2 field(vec2 uv, float t)`:
// x = tone (0 paper → 1 solid), y = mix between ink A and ink B.

/** A planet's lit rim rising over the bottom of the hero, with a slow aurora shimmer. */
export const HORIZON = `
vec2 field(vec2 uv, float t) {
  vec2 p = vec2((uv.x - 0.5) * u_aspect, uv.y);
  vec2 c = vec2(0.0, -2.35);
  float r = length(p - c);
  float edge = r - 2.62;                 // < 0 inside the planet
  float wobble = fbm(vec2(p.x * 1.6 + t * 0.05, t * 0.08)) - 0.5;
  float above = max(edge + wobble * 0.05, 0.0);
  float glow = exp(-above * 7.5) * step(0.0, edge + wobble * 0.05);
  float shimmer = 0.75 + 0.25 * sin(p.x * 9.0 - t * 0.6 + fbm(p * 3.0 + t * 0.1) * 6.0);
  float rim = (1.0 - smoothstep(0.0, 0.03, abs(edge))) * 0.9;
  float inside = step(edge, 0.0) * (0.06 + 0.1 * fbm(p * 2.5 + vec2(t * 0.02, 0.0))) * smoothstep(-0.6, 0.0, edge);
  // pointer leans the light a little
  float dx = (uv.x - u_mouse.x) * 2.2;
  float lean = exp(-dx * dx) * 0.18 * glow;
  float tone = glow * shimmer * 0.95 + rim + inside + lean;
  float hue = 0.5 + 0.5 * sin(p.x * 1.3 + t * 0.15);
  return vec2(tone, hue);
}
`;

/** Curtains of light that sway, for the closing section. */
export const AURORA = `
vec2 field(vec2 uv, float t) {
  float tone = 0.0; float hue = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float x = uv.x * u_aspect * 0.9;
    float sway = sin(x * (1.2 + fi * 0.35) + t * (0.18 + fi * 0.05) + fi * 2.1) * 0.12
               + (fbm(vec2(x * 1.5 + fi * 7.0, t * 0.07)) - 0.5) * 0.18;
    float centre = 0.52 + fi * 0.07 + sway;
    float dy = (uv.y - centre) * (9.0 - fi);
    float band = exp(-dy * dy);
    float rays = 0.6 + 0.4 * noise(vec2(x * 22.0, t * 0.4 + fi));
    float tail = (1.0 - smoothstep(centre - 0.05, centre + 0.25, uv.y)) * smoothstep(centre - 0.45, centre - 0.05, uv.y);
    float k = (band * 0.75 + tail * 0.35) * rays * (0.7 - fi * 0.12);
    tone += k; hue += k * (fi / 3.0);
  }
  tone *= smoothstep(0.0, 0.25, uv.y);
  return vec2(tone, tone > 0.0 ? hue / tone : 0.0);
}
`;

/** A soft dithered spotlight from the top, for cards. */
export const CORNER_GLOW = `
vec2 field(vec2 uv, float t) {
  vec2 p = vec2((uv.x - 0.85) * u_aspect, uv.y - 1.05);
  float d = length(p);
  float breathe = 0.92 + 0.08 * sin(t * 0.7);
  float tone = exp(-d * 3.2) * breathe * (0.85 + 0.15 * fbm(uv * 6.0 + t * 0.1));
  return vec2(tone, uv.x);
}
`;

/** Contour lines over drifting hills: a topographic map, quiet enough to read over. */
export const CONTOURS = `
vec2 field(vec2 uv, float t) {
  vec2 p = vec2(uv.x * u_aspect, uv.y) * 2.2;
  float h = fbm(p + vec2(t * 0.03, -t * 0.02));
  float lines = abs(fract(h * 9.0) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.07, lines);
  float index = (1.0 - smoothstep(0.0, 0.05, abs(fract(h * 1.8) - 0.5))) * 0.5;
  float vignette = smoothstep(0.0, 0.35, uv.y) * (1.0 - smoothstep(0.6, 1.0, uv.y));
  return vec2((line * 0.55 + index * 0.4 + h * 0.06) * vignette, h);
}
`;
