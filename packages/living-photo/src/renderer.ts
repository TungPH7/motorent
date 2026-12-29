import { coverUv, type UvTransform } from './cover-fit';
import { parseCssColor, type Rgba } from './css-color';
import { footprintFromMask, type Footprint } from './footprint';
import {
  FIELD_FRAGMENT_SHADER,
  FIELD_LONG_EDGE,
  GROUND_SHIFT,
  LIGHT_REST,
  LIGHT_SWING,
  PHOTO_FRAGMENT_SHADER,
  SPECULAR,
  STRENGTH,
  VERTEX_SHADER,
  VERTICAL_SHARE,
} from './shaders';
import { stepSpring, type SpringState } from './spring';
import { clampTilt, LEVEL, type Tilt } from './tilt';

/** What sits under the bike: a grey shadow on a light page, a red halo on a dark one. */
export type Halo = 'shadow' | 'red';

export interface LivingPhotoRenderer {
  /** Where to look from; the view follows through a spring. */
  setTarget(tilt: Tilt): void;
  setHalo(halo: Halo): void;
  /** Call when the canvas's CSS size or the screen's pixel density changes. */
  resize(): void;
  start(): void;
  stop(): void;
  destroy(): void;
  /** Resolves once the first frame is drawn: it matches the still image, which may then hide. */
  readonly firstFrame: Promise<void>;
}

export interface RendererOptions {
  /**
   * The bike stands on whatever is behind the canvas: the photo's own background is never drawn,
   * whatever the halo (an island section, in both colour modes).
   */
  cutout?: boolean | undefined;
  /**
   * The bike is cut out with mask × mask: its solid parts stay and its soft edge gets thinner. For a
   * still image that the page cuts out with the map laid twice, so nothing jumps at the swap.
   */
  thinEdge?: boolean | undefined;
}

export type PhotoSource = TexImageSource & { width: number; height: number };

/** The canvas is drawn at the screen's pixel density, at most this (a 3× phone draws at 2×). */
export const MAX_DEVICE_PIXEL_RATIO = 2;

/** CSS custom properties (hex or rgb()/rgba()) the page sets for the ellipse under the bike. */
export const GROUND_COLOR_TOKENS: Record<Halo, string> = {
  shadow: '--color-living-photo-shadow',
  red: '--color-living-photo-halo',
};

/** After the first frame (the still image, unchanged), the effects fade in over this long (s). */
export const REVEAL_S = 0.8;

/** The one WebGL context of the canvas; `mountLivingPhoto` probes with the same attributes. */
export const CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  preserveDrawingBuffer: false,
  powerPreference: 'low-power',
};

/** The ellipse relative to the bike's footprint: width, height / width, share raised under it. */
const GROUND_SHAPES: Record<Halo, { spread: number; flatten: number; lift: number }> = {
  shadow: { spread: 1.05, flatten: 0.1, lift: 0.35 },
  red: { spread: 1.3, flatten: 0.2, lift: 0.3 },
};

const UNITS = { photo: 0, depth: 1, field: 2, slopes: 3, scratch: 4 } as const;
const POSITION = 0;
const NOMINAL_FRAME_S = 1 / 60;
const SETTLED = 1e-4;
const MS_PER_S = 1000;
const TRANSPARENT: Rgba = [0, 0, 0, 0];

const PHOTO_UNIFORMS = [
  'u_flipY',
  'u_photo',
  'u_depth',
  'u_field',
  'u_slopes',
  'u_fieldTexel',
  'u_uvScale',
  'u_uvOffset',
  'u_shift',
  'u_light',
  'u_specular',
  'u_ground',
  'u_groundCentre',
  'u_groundRadius',
  'u_backdrop',
  'u_thinEdge',
] as const;
type PhotoUniforms = Record<(typeof PHOTO_UNIFORMS)[number], WebGLUniformLocation | null>;

interface Scene {
  program: WebGLProgram;
  buffer: WebGLBuffer;
  /** The frame's textures and the unit each is read from (photo, depth, field, slopes). */
  textures: readonly { unit: number; texture: WebGLTexture }[];
  uniforms: PhotoUniforms;
  footprint: Footprint | null;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (shader === null) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  const compiled: unknown = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (compiled === true) return shader;
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGLRenderingContext, fragmentSource: string): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex !== null && fragment !== null ? gl.createProgram() : null;
  if (program !== null && vertex !== null && fragment !== null) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, POSITION, 'a_position');
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (program === null) return null;
  const linked: unknown = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (linked === true) return program;
  gl.deleteProgram(program);
  return null;
}

/** A texture on `unit`, clamped and linearly filtered (WebGL 1 allows any size that way). */
function createTexture(gl: WebGLRenderingContext, unit: number): WebGLTexture | null {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/** The image's bytes as they are: no premultiplied alpha (the depth hides under A = 0), no ICC. */
function imageTexture(
  gl: WebGLRenderingContext,
  unit: number,
  source: TexImageSource,
): WebGLTexture | null {
  const texture = createTexture(gl, unit);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  return texture;
}

function fieldSize(photo: PhotoSource): { width: number; height: number } {
  const scale = Math.min(1, FIELD_LONG_EDGE / Math.max(photo.width, photo.height));
  return {
    width: Math.max(1, Math.round(photo.width * scale)),
    height: Math.max(1, Math.round(photo.height * scale)),
  };
}

/** An empty RGBA texture of `size` on `unit`, to draw a pass into. */
function targetTexture(
  gl: WebGLRenderingContext,
  unit: number,
  size: { width: number; height: number },
): WebGLTexture | null {
  const texture = createTexture(gl, unit);
  const { width, height } = size;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return texture;
}

interface Field {
  field: WebGLTexture;
  slopes: WebGLTexture;
  footprint: Footprint | null;
}

/** `u_mode` of FIELD_FRAGMENT_SHADER. */
const FIELD_PASS = { reduce: 0, blur: 1, slopes: 2 } as const;

/** Runs the one-off passes (reduce, blur ×2, slopes) and measures the footprint. */
function buildField(
  gl: WebGLRenderingContext,
  size: { width: number; height: number },
): Field | null {
  const { width, height } = size;
  const program = link(gl, FIELD_FRAGMENT_SHADER);
  const framebuffer = gl.createFramebuffer();
  const scratch = targetTexture(gl, UNITS.scratch, size);
  const field = targetTexture(gl, UNITS.field, size);
  const slopes = targetTexture(gl, UNITS.slopes, size);
  const release = (): void => {
    gl.deleteTexture(field);
    gl.deleteTexture(slopes);
  };
  try {
    if (program === null || field === null || slopes === null) {
      release();
      return null;
    }
    gl.useProgram(program);
    gl.uniform1f(gl.getUniformLocation(program, 'u_flipY'), 1);
    const source = gl.getUniformLocation(program, 'u_source');
    const step = gl.getUniformLocation(program, 'u_step');
    const mode = gl.getUniformLocation(program, 'u_mode');
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, width, height);
    const pass = (
      target: WebGLTexture | null,
      unit: number,
      along: [number, number],
      index: number,
    ) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false;
      gl.uniform1i(source, unit);
      gl.uniform2f(step, along[0], along[1]);
      gl.uniform1f(mode, index);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    };
    // Ping-pong: reduce into the field, blur sideways into scratch, then down back into the field.
    const texel: [number, number] = [1 / width, 1 / height];
    if (
      !pass(field, UNITS.depth, texel, FIELD_PASS.reduce) ||
      !pass(scratch, UNITS.field, [texel[0], 0], FIELD_PASS.blur) ||
      !pass(field, UNITS.scratch, [0, texel[1]], FIELD_PASS.blur)
    ) {
      release();
      return null;
    }
    // The field is still attached: its alpha (the blurred mask) gives the footprint.
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    if (!pass(slopes, UNITS.field, texel, FIELD_PASS.slopes)) {
      release();
      return null;
    }
    return { field, slopes, footprint: footprintFromMask(pixels, width, height) };
  } finally {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(scratch);
    gl.deleteProgram(program);
  }
}

function deleteResources(
  gl: WebGLRenderingContext,
  program: WebGLProgram | null,
  buffer: WebGLBuffer | null,
  textures: Scene['textures'],
): void {
  for (const { texture } of textures) gl.deleteTexture(texture);
  gl.deleteBuffer(buffer);
  gl.deleteProgram(program);
}

/** Uploads the images, builds the field and the frame program; null if the GPU refuses any step. */
function setup(
  gl: WebGLRenderingContext,
  photo: PhotoSource,
  depthMap: TexImageSource,
): Scene | null {
  const maxSize: unknown = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (typeof maxSize !== 'number' || Math.max(photo.width, photo.height) > maxSize) return null;
  const program = link(gl, PHOTO_FRAGMENT_SHADER);
  const buffer = gl.createBuffer();
  if (program === null || buffer === null) {
    deleteResources(gl, program, buffer, []);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(POSITION);
  gl.vertexAttribPointer(POSITION, 2, gl.FLOAT, false, 0, 0);

  const photoTexture = imageTexture(gl, UNITS.photo, photo);
  const depthTexture = imageTexture(gl, UNITS.depth, depthMap);
  const size = fieldSize(photo);
  const field = buildField(gl, size);
  const bindings = [
    [UNITS.photo, photoTexture],
    [UNITS.depth, depthTexture],
    [UNITS.field, field?.field ?? null],
    [UNITS.slopes, field?.slopes ?? null],
  ] as const;
  const textures = bindings.flatMap(([unit, texture]) =>
    texture === null ? [] : [{ unit, texture }],
  );
  if (field === null || textures.length !== bindings.length || gl.getError() !== gl.NO_ERROR) {
    deleteResources(gl, program, buffer, textures);
    return null;
  }

  gl.useProgram(program);
  const uniforms = Object.fromEntries(
    PHOTO_UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as PhotoUniforms;
  gl.uniform1f(uniforms.u_flipY, -1);
  gl.uniform1i(uniforms.u_photo, UNITS.photo);
  gl.uniform1i(uniforms.u_depth, UNITS.depth);
  gl.uniform1i(uniforms.u_field, UNITS.field);
  gl.uniform1i(uniforms.u_slopes, UNITS.slopes);
  gl.uniform2f(uniforms.u_fieldTexel, 1 / size.width, 1 / size.height);
  return { program, buffer, textures, uniforms, footprint: field.footprint };
}

/**
 * Binds all the GL state a frame reads. Several renderers can share the canvas's one context (a
 * re-mount while the previous mount is pending, React StrictMode), so a frame never relies on what
 * setup, or another renderer, last bound.
 */
function bindScene(gl: WebGLRenderingContext, scene: Scene): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.disable(gl.BLEND);
  gl.useProgram(scene.program);
  gl.bindBuffer(gl.ARRAY_BUFFER, scene.buffer);
  gl.enableVertexAttribArray(POSITION);
  gl.vertexAttribPointer(POSITION, 2, gl.FLOAT, false, 0, 0);
  for (const { unit, texture } of scene.textures) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  }
}

function isSettled(spring: SpringState, target: number): boolean {
  return Math.abs(spring.value - target) < SETTLED && Math.abs(spring.velocity) < SETTLED;
}

function normalize(x: number, y: number, z: number): [number, number, number] {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/**
 * Draws `photo` on `canvas` as a living photo: moved by `depthMap` (R = depth, near = bright;
 * A = bike mask), with a light band and a shadow or halo. Null when WebGL or a shader fails; the
 * still image then stays.
 */
export function createLivingPhoto(
  canvas: HTMLCanvasElement,
  photo: PhotoSource,
  depthMap: TexImageSource,
  halo: Halo,
  { cutout = false, thinEdge = false }: RendererOptions = {},
): LivingPhotoRenderer | null {
  const win = canvas.ownerDocument.defaultView;
  const gl = canvas.getContext('webgl', CONTEXT_ATTRIBUTES);
  if (win === null || gl === null || gl.isContextLost() || photo.width <= 0 || photo.height <= 0) {
    return null;
  }
  const scene = trySetup(gl, photo, depthMap);
  return scene === null
    ? null
    : animate({ canvas, gl, win, photo, depthMap, halo, cutout, thinEdge, scene });
}

/** Setup, with a thrown error (a cross-origin image without CORS: SecurityError) as null. */
function trySetup(
  gl: WebGLRenderingContext,
  photo: PhotoSource,
  depthMap: TexImageSource,
): Scene | null {
  try {
    return setup(gl, photo, depthMap);
  } catch {
    return null;
  }
}

interface AnimateOptions {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  win: Window;
  photo: PhotoSource;
  depthMap: TexImageSource;
  halo: Halo;
  cutout: boolean;
  thinEdge: boolean;
  scene: Scene;
}

/** The frame loop: spring, reveal, drawing on demand, resizing and context loss. */
function animate(options: AnimateOptions): LivingPhotoRenderer {
  const { canvas, gl, win, photo, depthMap, halo, cutout, thinEdge } = options;
  let scene: Scene | null = options.scene;
  let target: Tilt = { ...LEVEL };
  let springX: SpringState = { value: 0, velocity: 0 };
  let springY: SpringState = { value: 0, velocity: 0 };
  let currentHalo = halo;
  const readGround = (value: Halo): Rgba =>
    parseCssColor(win.getComputedStyle(canvas).getPropertyValue(GROUND_COLOR_TOKENS[value])) ??
    TRANSPARENT;
  let groundColour = readGround(halo);
  // On a light page the still image shows the photo's own background; fade it out after the swap. A
  // cut-out still image shows none.
  const backdrop = !cutout && halo === 'shadow' ? 1 : 0;
  let cover: UvTransform = coverUv({ width: 1, height: 1 }, photo);
  let aspect = 1;
  let running = false;
  let frameId: number | null = null;
  let lastTime: number | null = null;
  let revealFrom: number | null = null;
  let reveal = 0;
  let drawn = false;
  let resolveFirstFrame: () => void = () => undefined;
  const firstFrame = new Promise<void>((resolve) => {
    resolveFirstFrame = resolve;
  });

  function draw(): void {
    if (scene === null) return;
    const { uniforms: u, footprint } = scene;
    const tilt = { x: springX.value, y: springY.value };
    const [scaleX, scaleY] = cover.scale;
    const vertical = VERTICAL_SHARE * aspect;
    bindScene(gl, scene);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(u.u_uvScale, scaleX, scaleY);
    gl.uniform2f(u.u_uvOffset, cover.offset[0], cover.offset[1]);
    gl.uniform2f(u.u_shift, tilt.x * STRENGTH * scaleX, tilt.y * STRENGTH * vertical * scaleY);
    gl.uniform3f(
      u.u_light,
      ...normalize(tilt.x * LIGHT_SWING + LIGHT_REST[0], tilt.y * LIGHT_SWING + LIGHT_REST[1], 1),
    );
    gl.uniform1f(u.u_specular, SPECULAR * reveal);
    const [red, green, blue, alpha] = groundColour;
    const opacity = footprint === null ? 0 : alpha * reveal;
    gl.uniform4f(u.u_ground, red * opacity, green * opacity, blue * opacity, opacity);
    if (footprint !== null) {
      const shape = GROUND_SHAPES[currentHalo];
      const radiusX = footprint.halfWidth * shape.spread;
      const radiusY = radiusX * shape.flatten * (photo.width / photo.height);
      gl.uniform2f(
        u.u_groundCentre,
        footprint.centreX - tilt.x * GROUND_SHIFT * scaleX,
        footprint.groundY - radiusY * shape.lift - tilt.y * GROUND_SHIFT * vertical * scaleY,
      );
      gl.uniform2f(u.u_groundRadius, radiusX, radiusY);
    } else {
      gl.uniform2f(u.u_groundRadius, 1, 1);
    }
    gl.uniform1f(u.u_backdrop, backdrop * (1 - reveal));
    gl.uniform1f(u.u_thinEdge, thinEdge ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(time: number): void {
    frameId = null;
    const dt = lastTime === null ? NOMINAL_FRAME_S : (time - lastTime) / MS_PER_S;
    lastTime = time;
    springX = stepSpring(springX, target.x, dt);
    springY = stepSpring(springY, target.y, dt);
    revealFrom ??= time;
    const progress = Math.min(1, (time - revealFrom) / MS_PER_S / REVEAL_S);
    reveal = 1 - (1 - progress) ** 3;
    draw();
    if (!drawn) {
      drawn = true;
      resolveFirstFrame();
    }
    const still = progress >= 1 && isSettled(springX, target.x) && isSettled(springY, target.y);
    if (!still) schedule();
  }

  function schedule(): void {
    if (running && frameId === null && scene !== null) {
      frameId = win.requestAnimationFrame(frame);
    }
  }

  /** Restarts a sleeping loop; its first step counts as one nominal frame. */
  function wake(): void {
    if (frameId === null) lastTime = null;
    schedule();
  }

  function cancel(): void {
    if (frameId !== null) win.cancelAnimationFrame(frameId);
    frameId = null;
  }

  function resize(): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const density = Math.min(win.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
    const pixelWidth = Math.max(1, Math.round(width * density));
    const pixelHeight = Math.max(1, Math.round(height * density));
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    cover = coverUv({ width, height }, photo);
    aspect = height > 0 ? width / height : 1;
    // A new size clears the canvas: draw now, not at the next frame, so it never blinks.
    if (drawn) draw();
    wake();
  }

  function onContextLost(event: Event): void {
    event.preventDefault();
    cancel();
    scene = null;
  }

  function onContextRestored(): void {
    scene = trySetup(gl, photo, depthMap);
    if (drawn) draw();
    wake();
  }

  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  resize();

  return {
    firstFrame,
    setTarget(tilt) {
      const next = clampTilt(tilt);
      if (next.x === target.x && next.y === target.y) return;
      target = next;
      wake();
    },
    setHalo(value) {
      currentHalo = value;
      groundColour = readGround(value);
      wake();
    },
    resize,
    start() {
      running = true;
      wake();
    },
    stop() {
      running = false;
      cancel();
    },
    destroy() {
      running = false;
      cancel();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (scene !== null) deleteResources(gl, scene.program, scene.buffer, scene.textures);
      scene = null;
    },
  };
}
