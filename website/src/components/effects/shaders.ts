import { GLSL_NOISE } from "./gl";

/** The fragment shader for <DitherShader>: a field's tone against a Bayer 8×8 threshold. */
export function ditherFragment(field: string) {
  return `precision highp float;
uniform vec2 u_res; uniform float u_time; uniform float u_aspect; uniform vec2 u_mouse;
uniform vec3 u_inkA; uniform vec3 u_inkB;
${GLSL_NOISE}
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
${field}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 f = field(uv, u_time);
  float tone = clamp(f.x, 0.0, 1.0);
  float threshold = bayer8(gl_FragCoord.xy) + 0.5 / 64.0;
  if (tone < threshold) discard;
  gl_FragColor = vec4(mix(u_inkA, u_inkB, clamp(f.y, 0.0, 1.0)), 1.0);
}`;
}

/** The fragment shader for <GradientField>: domain-warped noise in three colours with grain. */
export const GRADIENT_FRAGMENT = `precision highp float;
uniform vec2 u_res; uniform float u_time; uniform float u_warp; uniform float u_grain; uniform float u_fade;
uniform vec3 u_a; uniform vec3 u_b; uniform vec3 u_c;
${GLSL_NOISE}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = vec2(uv.x * u_res.x / u_res.y, uv.y) * 1.4;
  float t = u_time * 0.06;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3 - t)));
  vec2 r = vec2(fbm(p + 3.0 * u_warp * q + vec2(1.7, 9.2) + t), fbm(p + 3.0 * u_warp * q + vec2(8.3, 2.8) - t));
  float f = fbm(p + 2.5 * u_warp * r);
  vec3 col = mix(u_c, u_b, smoothstep(0.2, 0.75, f));
  col = mix(col, u_a, smoothstep(0.45, 0.95, f * (0.6 + 0.6 * r.x)));
  float g = hash(gl_FragCoord.xy + fract(u_time) * 97.0) - 0.5;
  col += g * u_grain * 0.18;
  float edge = smoothstep(0.0, 0.45, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
  float alpha = mix(1.0, edge, u_fade);
  gl_FragColor = vec4(col, alpha);
}`;
