/**
 * Four ways to draw the same line, one per century. A line can be part way between two of them,
 * so a brass circle turns into an ink one as it slides across, starting from the planet.
 *
 * Each style takes: off, distance from the middle of the line in pixels; side, the same but
 * negative on the inside; turn, how far round from 0 to 1; perPixel, how much turn one pixel
 * covers; near, a little over 1 for the closer parts; from, how late a new style gets here.
 */
export const STYLES = /* glsl */ `
  uniform vec4 uStyle;
  uniform float uPixelRatio;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float line(float off, float halfWidth) {
    float soft = 0.6 / uPixelRatio;
    return 1.0 - smoothstep(halfWidth - soft, halfWidth + soft, off);
  }
  // Marks repeated round the circle. Returns the distance in pixels to the nearest one.
  float toMark(float turn, float count, float perPixel) {
    float f = fract(turn * count + 0.5) - 0.5;
    return abs(f) / max(count * perPixel, 0.00001);
  }
  float spacing(float count, float perPixel) { return 1.0 / max(count * perPixel, 0.00001); }

  const vec3 BRASS_DARK = vec3(0.50, 0.35, 0.14);
  const vec3 BRASS_LIGHT = vec3(0.97, 0.82, 0.50);
  const vec3 INK = vec3(0.91, 0.86, 0.74);
  const vec3 PLATE = vec3(0.76, 0.79, 0.75);
  const vec3 COLD = vec3(0.66, 0.82, 0.92);

  vec3 brassColour(float turn) {
    float sheen = 0.5 + 0.5 * cos(turn * 12.566 + 0.8);
    return mix(BRASS_DARK, BRASS_LIGHT, 0.35 + 0.65 * sheen * sheen);
  }

  // A graduated brass ring, like the rim of an astrolabe.
  vec3 brassRing(float off, float side, float turn, float perPixel, float near) {
    float w = 4.4 * near;
    float rails = max(line(abs(side + w), 0.75), line(abs(side - w), 0.45));
    float inside = step(off, w);
    float fine = line(toMark(turn, 72.0, perPixel), 0.35) * step(side, 0.0)
      * smoothstep(3.0, 6.0, spacing(72.0, perPixel));
    float bold = line(toMark(turn, 12.0, perPixel), 0.6) * smoothstep(5.0, 10.0, spacing(12.0, perPixel));
    float ink = max(rails, inside * max(0.13, max(fine * 0.75, bold)));
    return brassColour(turn) * ink;
  }

  // Cut with a knife: uneven width, small skips, and short shading strokes on one side.
  vec3 inkRing(float off, float side, float turn, float perPixel, float near) {
    float wobble = noise(vec2(turn * 130.0, 3.0));
    float rough = noise(vec2(turn / max(perPixel, 0.00001) * 0.55, side * 0.8));
    float w = near * (1.0 + 1.0 * wobble) + 0.55 * (rough - 0.5);
    float cut = line(off, w) * smoothstep(0.10, 0.26, noise(vec2(turn * 210.0, side * 0.5 + 9.0)));
    float reach = 3.0 + 4.5 * near * noise(vec2(turn * 60.0, 1.0));
    float shade = line(toMark(turn, 180.0, perPixel), 0.45) * step(1.5, side) * step(side, reach)
      * smoothstep(3.0, 5.0, spacing(180.0, perPixel)) * smoothstep(-0.1, 0.5, sin(turn * 6.283 + 0.6));
    return INK * max(cut, shade * 0.6);
  }

  // Copperplate: one swelling line between two hairlines.
  vec3 engravedRing(float off, float side, float turn, float perPixel, float near) {
    float swell = 0.35 + 0.45 * near * (0.5 + 0.5 * sin(turn * 18.85));
    float hair = max(line(abs(side - 2.7), 0.28), line(abs(side + 2.7), 0.28));
    float broken = smoothstep(0.12, 0.3, toMark(turn, 120.0, perPixel) * 120.0 * perPixel);
    return PLATE * max(line(off, swell), hair * broken * 0.55);
  }

  // Almost nothing: a thread of light.
  vec3 lightRing(float off, float near) {
    return COLD * (line(off, 0.32) * 0.5 + 0.10 * exp(-off / 2.0));
  }

  // A new style does not fade in everywhere at once. It runs along the line, starting where
  // from is 0 and arriving where it is 1, so each part is always cleanly one or the other.
  vec4 styleAt(float from) {
    float place = dot(uStyle, vec4(0.0, 1.0, 2.0, 3.0));
    float before = min(floor(place), 2.0);
    float changed = clamp(((place - before) * 1.2 - from) / 0.2, 0.0, 1.0);
    vec4 which = vec4(0.0, 1.0, 2.0, 3.0) - before;
    return vec4(equal(which, vec4(0.0))) * (1.0 - changed) + vec4(equal(which, vec4(1.0))) * changed;
  }

  vec3 styledRing(float off, float side, float turn, float ticks, float perPixel, float near, float from) {
    vec4 style = styleAt(from);
    vec3 sum = vec3(0.0);
    if (style.x > 0.0) sum += style.x * brassRing(off, side, ticks, perPixel, near);
    if (style.y > 0.0) sum += style.y * inkRing(off, side, turn, perPixel, near);
    if (style.z > 0.0) sum += style.z * engravedRing(off, side, turn, perPixel, near);
    if (style.w > 0.0) sum += style.w * lightRing(off, near);
    return sum;
  }

  // The straight arms: a brass rod, an ink stroke, an engraved double line.
  vec3 styledRod(float off, float side, float along, float near, float from) {
    vec4 style = styleAt(from);
    float brass = max(line(off, 0.5), max(line(abs(off - 2.1 * near), 0.4), 0.28 * line(off, 2.1 * near)));
    float rough = noise(vec2(along * 0.12, 5.0)) * 0.9 + noise(vec2(along * 0.6, side)) * 0.5;
    float ink = line(off, near * (0.7 + rough * 0.8));
    float plate = max(line(abs(side - 1.2), 0.32), line(abs(side + 1.2), 0.32));
    return style.x * mix(BRASS_DARK, BRASS_LIGHT, 0.75) * brass
      + style.y * INK * ink
      + style.z * PLATE * plate
      + style.w * COLD * line(off, 0.3) * 0.5;
  }

  vec3 styleColour() {
    return uStyle.x * mix(BRASS_DARK, BRASS_LIGHT, 0.8) + uStyle.y * INK + uStyle.z * PLATE + uStyle.w * COLD;
  }
`;
