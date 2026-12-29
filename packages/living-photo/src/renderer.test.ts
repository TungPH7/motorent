// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createLivingPhoto, type RendererOptions } from './renderer';

/** A GL object the fake hands out, tagged with the renderer that created it. */
interface FakeObject {
  kind: string;
  owner: string;
  deleted: boolean;
}

/** What a draw call on screen used: the state WebGL would read at that moment. */
interface DrawState {
  program: FakeObject | null;
  positions: FakeObject | null;
  attributeEnabled: boolean;
  textures: (FakeObject | null)[];
  framebuffer: FakeObject | null;
  blend: boolean;
}

const TEXTURE0 = 0x84c0;
const BLEND = 0x0be2;
const FRAME_UNITS = 4;

/**
 * A recording stand-in for WebGLRenderingContext. It keeps the bindings WebGL keeps per context
 * and, like WebGL, clears every binding of an object when that object is deleted.
 */
function fakeGl() {
  const constants = new Map<string, number>([
    ['TEXTURE0', TEXTURE0],
    ['BLEND', BLEND],
  ]);
  const state = {
    owner: '',
    arrayBuffer: null as FakeObject | null,
    positions: null as FakeObject | null,
    attributeEnabled: false,
    unit: 0,
    textures: new Map<number, FakeObject | null>(),
    framebuffer: null as FakeObject | null,
    program: null as FakeObject | null,
    blend: false,
    draws: [] as DrawState[],
    /** Every value `u_backdrop` was set to. */
    backdrops: [] as number[],
    /** Every value `u_thinEdge` was set to. */
    thinEdges: [] as number[],
  };
  const create = (kind: string): FakeObject => ({ kind, owner: state.owner, deleted: false });
  const constant = (name: string): number => {
    const known = constants.get(name);
    if (known !== undefined) return known;
    const value = 0x1000 + constants.size;
    constants.set(name, value);
    return value;
  };
  const methods: Record<string, (...args: never[]) => unknown> = {
    isContextLost: () => false,
    createShader: () => create('shader'),
    createProgram: () => create('program'),
    createBuffer: () => create('buffer'),
    createTexture: () => create('texture'),
    createFramebuffer: () => create('framebuffer'),
    getShaderParameter: () => true,
    getProgramParameter: () => true,
    getParameter: () => 4096,
    getUniformLocation: (_program: never, name: string) => ({ name }),
    uniform1f: (location: { name: string } | null, value: number) => {
      if (location?.name === 'u_backdrop') state.backdrops.push(value);
      if (location?.name === 'u_thinEdge') state.thinEdges.push(value);
    },
    getError: () => constant('NO_ERROR'),
    checkFramebufferStatus: () => constant('FRAMEBUFFER_COMPLETE'),
    bindBuffer: (_target: never, buffer: FakeObject | null) => {
      state.arrayBuffer = buffer;
    },
    enableVertexAttribArray: () => {
      state.attributeEnabled = true;
    },
    disableVertexAttribArray: () => {
      state.attributeEnabled = false;
    },
    vertexAttribPointer: () => {
      state.positions = state.arrayBuffer;
    },
    activeTexture: (unit: number) => {
      state.unit = unit - TEXTURE0;
    },
    bindTexture: (_target: never, texture: FakeObject | null) => {
      state.textures.set(state.unit, texture);
    },
    bindFramebuffer: (_target: never, framebuffer: FakeObject | null) => {
      state.framebuffer = framebuffer;
    },
    useProgram: (program: FakeObject | null) => {
      state.program = program;
    },
    enable: (capability: number) => {
      if (capability === BLEND) state.blend = true;
    },
    disable: (capability: number) => {
      if (capability === BLEND) state.blend = false;
    },
    deleteBuffer: (buffer: FakeObject | null) => {
      if (buffer === null) return;
      buffer.deleted = true;
      if (state.arrayBuffer === buffer) state.arrayBuffer = null;
      if (state.positions === buffer) state.positions = null;
    },
    deleteTexture: (texture: FakeObject | null) => {
      if (texture === null) return;
      texture.deleted = true;
      for (const [unit, bound] of state.textures) {
        if (bound === texture) state.textures.set(unit, null);
      }
    },
    deleteFramebuffer: (framebuffer: FakeObject | null) => {
      if (framebuffer === null) return;
      framebuffer.deleted = true;
      if (state.framebuffer === framebuffer) state.framebuffer = null;
    },
    deleteProgram: (program: FakeObject | null) => {
      if (program !== null) program.deleted = true;
    },
    drawArrays: () => {
      if (state.framebuffer !== null) return; // a field pass, not the screen
      state.draws.push({
        program: state.program,
        positions: state.positions,
        attributeEnabled: state.attributeEnabled,
        textures: Array.from(
          { length: FRAME_UNITS },
          (_, unit) => state.textures.get(unit) ?? null,
        ),
        framebuffer: state.framebuffer,
        blend: state.blend,
      });
    },
  };
  const gl = new Proxy(
    { drawingBufferWidth: 1, drawingBufferHeight: 1 },
    {
      get(target, property) {
        if (typeof property !== 'string') return undefined;
        if (property in target) return target[property as keyof typeof target];
        if (property in methods) return methods[property];
        if (/^[A-Z0-9_]+$/.test(property)) return constant(property);
        return () => undefined;
      },
    },
  );
  return { gl: gl as unknown as WebGLRenderingContext, state };
}

function photoCanvas(): HTMLCanvasElement {
  const photo = document.createElement('canvas');
  photo.width = 4;
  photo.height = 3;
  return photo;
}

describe('createLivingPhoto', () => {
  it('is null when the canvas gives no WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const canvas = document.createElement('canvas');
    const photo = photoCanvas();
    expect(createLivingPhoto(canvas, photo, photo, 'shadow')).toBeNull();
  });

  it('draws with its own buffer and textures after another renderer on the canvas is destroyed', () => {
    const { gl, state } = fakeGl();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const runFrames = (time: number) => frames.splice(0).forEach((callback) => callback(time));
    const canvas = document.createElement('canvas');
    document.body.append(canvas);
    const photo = photoCanvas();

    // B starts first; A (a re-mount still pending, say) sets up after B, so A owns the bindings.
    state.owner = 'B';
    const b = createLivingPhoto(canvas, photo, photo, 'shadow');
    b?.start();
    runFrames(16);
    state.owner = 'A';
    const a = createLivingPhoto(canvas, photo, photo, 'shadow');
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    a?.destroy();

    state.draws.length = 0;
    b?.setTarget({ x: 1, y: 0 });
    runFrames(32);

    const draw = state.draws.at(-1);
    expect(draw).toBeDefined();
    expect(draw?.program).toMatchObject({ owner: 'B', deleted: false });
    expect(draw?.positions).toMatchObject({ kind: 'buffer', owner: 'B', deleted: false });
    expect(draw?.attributeEnabled).toBe(true);
    expect(draw?.textures).toHaveLength(FRAME_UNITS);
    for (const texture of draw?.textures ?? []) {
      expect(texture).toMatchObject({ kind: 'texture', owner: 'B', deleted: false });
    }
    expect(draw?.framebuffer).toBeNull();
    expect(draw?.blend).toBe(false);
    b?.destroy();
    canvas.remove();
  });

  /** What the first two frames of a renderer on a light page set. */
  function lightPageFrames(options: RendererOptions) {
    const { gl, state } = fakeGl();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const canvas = document.createElement('canvas');
    const photo = photoCanvas();
    const renderer = createLivingPhoto(canvas, photo, photo, 'shadow', options);
    renderer?.start();
    frames.splice(0).forEach((callback) => callback(16));
    frames.splice(0).forEach((callback) => callback(400));
    renderer?.destroy();
    return state;
  }

  it('fades the backdrop out on a light page without cutout', () => {
    const { backdrops } = lightPageFrames({ cutout: false });
    expect(backdrops[0]).toBe(1);
    expect(backdrops.at(-1)).toBeLessThan(1);
  });

  it('cutout keeps the backdrop at 0 in light mode', () => {
    const { backdrops } = lightPageFrames({ cutout: true });
    expect(backdrops).not.toHaveLength(0);
    expect(backdrops.every((value) => value === 0)).toBe(true);
  });

  it.each([
    ['the mask as it is, on an island', { cutout: true }, 0],
    ['a thin edge, on a poster', { cutout: true, thinEdge: true }, 1],
  ])('cuts the bike out with %s', (_name, options, expected) => {
    const { thinEdges } = lightPageFrames(options);
    expect(new Set(thinEdges)).toEqual(new Set([expected]));
  });
});
