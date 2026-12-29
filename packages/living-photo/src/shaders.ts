// WebGL 1 (GLSL ES 1.00) shaders of the living photo, and the numbers that tune its look.
//
// Inputs: the photo (RGB) and its depth map (R = depth, near = bright; A = bike mask). One-off
// passes first build a small "field" and the slopes of the depth from the depth map (see
// FIELD_FRAGMENT_SHADER); every frame then draws the photo moved by depth, with a light band on the
// bike and a soft ellipse under it.

/** Parallax: the nearest and the farthest point drift apart by this share of the frame's width. */
export const STRENGTH = 0.03;
/** Vertical parallax, as a share of the horizontal one (a bike reads best turning sideways). */
export const VERTICAL_SHARE = 0.5;

/** Long edge of the field, in texels. */
export const FIELD_LONG_EDGE = 256;
/** Field passes reach this many texels each side. */
const FIELD_RADIUS = 16;
/**
 * The displacement depth falls by at most this much per field texel. With STRENGTH × 256 ≈ 7.7
 * texels of drift at full tilt, the parallax search is a contraction (≈ 0.5 sideways, ≈ 0.7 on a
 * diagonal), so it never folds the photo nor leaves a copy of an edge.
 */
const FIELD_SLOPE = 1 / FIELD_RADIUS;
/** Blur of the depth that gives the light band its normals (gaussian sigma, field texels). */
const FIELD_SIGMA = 4;

/** Light band: how much the depth's slope (per two field texels) bends the normals. */
const RELIEF = 30;
/** Slopes are stored as slope × this + 0.5 (16 bits): ±0.33 of depth per two texels fits. */
const SLOPE_SCALE = 1.5;
/**
 * Light band: tightness (Blinn-Phong exponent). What a flat, front-facing surface would get is
 * taken away, so the band lives only on curves turned toward the light and never washes a panel.
 */
const SHININESS = 24;
/** Light band: brightness added at its peak (0..1). */
export const SPECULAR = 0.28;
/** The light follows the pointer this far, and rests up and to the left of the viewer. */
export const LIGHT_SWING = 0.9;
export const LIGHT_REST: readonly [number, number] = [-0.35, -0.55];

/** Ground: falloff of the ellipse (alpha at its radius = e^-falloff). */
const GROUND_FALLOFF = 2.4;
/** Ground: slides opposite the tilt by this share of the frame's width at full tilt. */
export const GROUND_SHIFT = 0.03;

/** 8-bit channel levels: smooth values are stored on two channels for 16-bit precision. */
const LEVELS = 255;

/** A number as a GLSL float literal. */
function glsl(value: number): string {
  return Number.isInteger(value) ? value.toFixed(1) : String(value);
}

const PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;

/** One triangle covering the viewport; `u_flipY` -1 on screen (UV from the top), 1 into a texture. */
export const VERTEX_SHADER = `
attribute vec2 a_position;
uniform float u_flipY;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_position.x, a_position.y * u_flipY) * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

/**
 * The one-off passes (`u_mode`), each drawn into a small texture of the field's size:
 * 0. reduce: averages depth × mask and mask over each field texel of the depth map (a 4 × 4 grid of
 *    filtered taps, so the depth map's 8-bit steps do not alias into stripes);
 * 1. blur, along u_step: run sideways on the reduced map, then down. Their output, the field:
 *    - R: displacement depth, the smallest FIELD_SLOPE-Lipschitz function above depth × mask. Near
 *      parts keep their depth; around them it falls off gently, so edges move cleanly (no tearing).
 *    - G + B / 255: depth × mask blurred (16 bits over two channels).
 *    - A: mask blurred, to keep the light band off the silhouette and to measure the footprint.
 * 2. slopes, from the field: the blurred depth's slope across two texels, x on R + G / 255, y on
 *    B + A / 255. Interpolating slopes (not differentiating an interpolated depth) keeps the light
 *    band free of the field's texel grid.
 */
export const FIELD_FRAGMENT_SHADER = `${PRECISION}
uniform sampler2D u_source;
uniform vec2 u_step;
uniform float u_mode;
varying vec2 v_uv;
const int RADIUS = ${FIELD_RADIUS};
const float SLOPE = ${glsl(FIELD_SLOPE)};
const float TWO_SIGMA2 = ${glsl(2 * FIELD_SIGMA * FIELD_SIGMA)};
const float LEVELS = ${glsl(LEVELS)};
const float SLOPE_SCALE = ${glsl(SLOPE_SCALE)};

// A value in [0, 1) on two 8-bit channels.
vec2 pack(float value) {
  float scaled = clamp(value, 0.0, 1.0) * LEVELS;
  float high = floor(scaled);
  return vec2(high / LEVELS, scaled - high);
}

// (envelope input, depth, mask) of a reduced or blurred texel.
vec3 tap(vec2 uv) {
  vec4 texel = texture2D(u_source, uv);
  return vec3(texel.r, texel.g + texel.b / LEVELS, texel.a);
}

void main() {
  if (u_mode < 0.5) {
    float masked = 0.0;
    float mask = 0.0;
    for (int y = 0; y < 4; y++) {
      for (int x = 0; x < 4; x++) {
        vec2 offset = (vec2(float(x), float(y)) - 1.5) * 0.25;
        vec4 texel = texture2D(u_source, v_uv + offset * u_step);
        masked += texel.r * texel.a;
        mask += texel.a;
      }
    }
    gl_FragColor = vec4(masked / 16.0, pack(masked / 16.0), mask / 16.0);
    return;
  }
  if (u_mode > 1.5) {
    vec2 dx = vec2(u_step.x, 0.0);
    vec2 dy = vec2(0.0, u_step.y);
    vec2 slope = vec2(tap(v_uv + dx).y - tap(v_uv - dx).y, tap(v_uv + dy).y - tap(v_uv - dy).y);
    vec2 stored = slope * SLOPE_SCALE + 0.5;
    gl_FragColor = vec4(pack(stored.x), pack(stored.y));
    return;
  }
  float envelope = 0.0;
  float depth = 0.0;
  float mask = 0.0;
  float total = 0.0;
  for (int i = -RADIUS; i <= RADIUS; i++) {
    float offset = float(i);
    vec3 tapped = tap(v_uv + offset * u_step);
    envelope = max(envelope, tapped.x - abs(offset) * SLOPE);
    float weight = exp(-offset * offset / TWO_SIGMA2);
    depth += tapped.y * weight;
    mask += tapped.z * weight;
    total += weight;
  }
  gl_FragColor = vec4(envelope, pack(depth / total), mask / total);
}
`;

/**
 * Every frame. Output is premultiplied alpha over a transparent canvas: the bike (photo × mask),
 * a light band on it, and under it the ground ellipse (shadow or halo). `u_backdrop` keeps the
 * photo's own background at the swap (the still image shows it) and fades it out. `u_thinEdge` 1
 * cuts with mask × mask, 0 with the mask.
 */
export const PHOTO_FRAGMENT_SHADER = `${PRECISION}
uniform sampler2D u_photo;
uniform sampler2D u_depth;
uniform sampler2D u_field;
uniform sampler2D u_slopes;
uniform vec2 u_fieldTexel;
uniform vec2 u_uvScale;
uniform vec2 u_uvOffset;
uniform vec2 u_shift;
uniform vec3 u_light;
uniform float u_specular;
uniform vec4 u_ground;
uniform vec2 u_groundCentre;
uniform vec2 u_groundRadius;
uniform float u_backdrop;
uniform float u_thinEdge;
varying vec2 v_uv;
const float LEVELS = ${glsl(LEVELS)};
const float RELIEF = ${glsl(RELIEF)};
const float SHININESS = ${glsl(SHININESS)};
const float SLOPE_SCALE = ${glsl(SLOPE_SCALE)};
const float GROUND_FALLOFF = ${glsl(GROUND_FALLOFF)};

float displacement(vec2 uv) {
  return texture2D(u_field, uv).r - 0.5;
}

// Four taps half a texel apart: a box filter over the bilinear slopes makes them smooth (C1), so
// the band shows no texel grid.
vec2 slopeAt(vec2 uv) {
  vec2 nudge = 0.5 * u_fieldTexel;
  vec4 texel = 0.25 * (
    texture2D(u_slopes, uv - nudge) + texture2D(u_slopes, uv + nudge) +
    texture2D(u_slopes, uv + vec2(nudge.x, -nudge.y)) + texture2D(u_slopes, uv + vec2(-nudge.x, nudge.y)));
  return (vec2(texel.r, texel.b) + vec2(texel.g, texel.a) / LEVELS - 0.5) / SLOPE_SCALE;
}

void main() {
  vec2 uv = u_uvOffset + v_uv * u_uvScale;

  // Parallax: the photo point that lands here moved by its depth; one guess, two refinements.
  vec2 source = uv + u_shift * displacement(uv);
  source = uv + u_shift * displacement(source);
  source = clamp(uv + u_shift * displacement(source), 0.0, 1.0);

  vec3 photo = texture2D(u_photo, source).rgb;
  float mask = texture2D(u_depth, source).a;
  mask *= mix(1.0, mask, u_thinEdge);

  // Light band: Blinn-Phong on normals from the depth's slopes, only inside the bike, minus what a
  // flat surface facing the viewer would get.
  vec3 normal = normalize(vec3(-slopeAt(source) * RELIEF, 1.0));
  vec3 halfway = normalize(u_light + vec3(0.0, 0.0, 1.0));
  float inside = smoothstep(0.75, 1.0, texture2D(u_field, source).a);
  float luma = dot(photo, vec3(0.2126, 0.7152, 0.0722));
  float facing = pow(halfway.z, SHININESS);
  float lit = max(pow(max(dot(normal, halfway), 0.0), SHININESS) - facing, 0.0)
    / max(1.0 - facing, 0.001);
  float band = lit * u_specular * inside * mix(0.35, 1.0, smoothstep(0.03, 0.16, luma));
  vec3 bike = min(photo + band, 1.0);

  // Ground: a soft, flat ellipse under the bike (premultiplied colour).
  vec2 ellipse = (uv - u_groundCentre) / u_groundRadius;
  vec4 ground = u_ground * exp(-GROUND_FALLOFF * dot(ellipse, ellipse));
  vec4 behind = mix(ground, vec4(photo, 1.0), u_backdrop);

  gl_FragColor = vec4(bike * mask, mask) + behind * (1.0 - mask);
}
`;
