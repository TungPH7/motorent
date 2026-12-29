// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountLivingPhoto, type MountedLivingPhoto } from './mount';
import { createLivingPhoto, type LivingPhotoRenderer } from './renderer';

vi.mock('./renderer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./renderer')>();
  return { ...actual, createLivingPhoto: vi.fn(actual.createLivingPhoto) };
});

describe('mountLivingPhoto', () => {
  it('resolves null and wires nothing when the canvas gives no WebGL', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const frame = document.createElement('div');
    const canvas = document.createElement('canvas');
    frame.append(canvas);
    document.body.append(frame);
    const windowListeners = vi.spyOn(window, 'addEventListener');
    const documentListeners = vi.spyOn(document, 'addEventListener');
    const frameListeners = vi.spyOn(frame, 'addEventListener');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const mounted = await mountLivingPhoto({
      frame,
      canvas,
      photoUrl: '/photos/model.jpg',
      depthUrl: '/photos/model.depth.png',
      halo: 'shadow',
      win: window,
    });

    expect(mounted).toBeNull();
    expect(windowListeners).not.toHaveBeenCalled();
    expect(documentListeners).not.toHaveBeenCalled();
    expect(frameListeners).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    frame.remove();
  });

  it.each([{ cutout: true }, { cutout: true, thinEdge: true }])(
    'passes %o to the renderer',
    async (options) => {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        {} as unknown as RenderingContext,
      );
      // jsdom loads no image: decoding succeeds at once.
      Object.defineProperty(HTMLImageElement.prototype, 'decode', {
        configurable: true,
        value: () => Promise.resolve(),
      });
      vi.mocked(createLivingPhoto).mockReset().mockReturnValue(null);
      const canvas = document.createElement('canvas');

      await mountLivingPhoto({
        frame: document.createElement('div'),
        canvas,
        photoUrl: '/photos/model.jpg',
        depthUrl: '/photos/model.depth.png',
        halo: 'shadow',
        ...options,
        win: window,
      });

      expect(createLivingPhoto).toHaveBeenCalledExactlyOnceWith(
        canvas,
        expect.any(HTMLImageElement),
        expect.any(HTMLImageElement),
        'shadow',
        options,
      );
      Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
    },
  );
});

/**
 * iOS 13+ sends `deviceorientation` only after `DeviceOrientationEvent.requestPermission()`, called
 * from a tap, says 'granted'. No browser here has it: a stub stands in.
 */
describe('the permission to read the phone\u2019s tilt', () => {
  const setTarget = vi.fn();
  const renderer = {
    setTarget,
    setHalo: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    resize: vi.fn(),
    destroy: vi.fn(),
    firstFrame: Promise.resolve(),
  } satisfies LivingPhotoRenderer;
  let mounted: MountedLivingPhoto[] = [];

  /** The module anew, as on a new page view: whether the guest was asked lives with the page. */
  async function openPage() {
    vi.resetModules();
    const { createLivingPhoto: create } = await import('./renderer');
    vi.mocked(create).mockReturnValue(renderer);
    const { mountLivingPhoto: mount } = await import('./mount');
    return async () => {
      const frame = document.createElement('div');
      const canvas = document.createElement('canvas');
      frame.append(canvas);
      const photo = await mount({
        frame,
        canvas,
        photoUrl: '/photos/model.jpg',
        depthUrl: '/photos/model.depth.png',
        halo: 'shadow',
        win: window,
      });
      if (photo === null) throw new Error('did not mount');
      mounted.push(photo);
      return { photo, canvas };
    };
  }

  function stubPermission(ask: (() => Promise<PermissionState>) | undefined) {
    vi.stubGlobal('DeviceOrientationEvent', ask ? { requestPermission: ask } : {});
  }

  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  /** Two readings: the first is the phone at rest, the second turns it. */
  function tiltPhone() {
    for (const gamma of [0, 20]) {
      const event = new Event('deviceorientation');
      Object.assign(event, { beta: 45, gamma });
      window.dispatchEvent(event);
    }
  }

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as unknown as RenderingContext,
    );
    Object.defineProperty(HTMLImageElement.prototype, 'decode', {
      configurable: true,
      value: () => Promise.resolve(),
    });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    setTarget.mockClear();
  });

  afterEach(() => {
    for (const photo of mounted) photo.destroy();
    mounted = [];
    Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is asked on the first tap, not on load, and once', async () => {
    const ask = vi.fn(() => Promise.resolve<PermissionState>('granted'));
    stubPermission(ask);
    const mount = await openPage();
    const { canvas } = await mount();
    await settle();
    expect(ask).not.toHaveBeenCalled();
    canvas.click();
    // In the tap itself: iOS refuses a question that comes later.
    expect(ask).toHaveBeenCalledTimes(1);
    await settle();
    canvas.click();
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('once granted, lets the phone turn the bike: listens again from then on', async () => {
    stubPermission(() => Promise.resolve('granted'));
    const mount = await openPage();
    const { canvas } = await mount();
    const listen = vi.spyOn(window, 'addEventListener');
    canvas.click();
    await settle();
    expect(listen.mock.calls.map(([type]) => type)).toEqual(['deviceorientation']);
    setTarget.mockClear();
    tiltPhone();
    // Once: the listener is there one time only.
    expect(setTarget).toHaveBeenCalledTimes(1);
  });

  it('does not listen for a bike that went away while the guest was answering', async () => {
    let answer: (state: PermissionState) => void = () => undefined;
    stubPermission(() => new Promise((resolve) => (answer = resolve)));
    const mount = await openPage();
    const { photo, canvas } = await mount();
    canvas.click();
    photo.destroy();
    answer('granted');
    await settle();
    setTarget.mockClear();
    tiltPhone();
    expect(setTarget).not.toHaveBeenCalled();
  });

  it.each([
    ['a refusal', () => Promise.resolve<PermissionState>('denied')],
    ['a question that fails', () => Promise.reject(new Error('NotAllowedError'))],
  ])(
    'is not asked again after %s, on the next bike neither; a drag still turns it',
    async (_, reply) => {
      const ask = vi.fn(reply);
      stubPermission(ask);
      const mount = await openPage();
      const first = await mount();
      first.canvas.click();
      await settle();
      first.canvas.click();
      const second = await mount();
      second.canvas.click();
      await settle();
      expect(ask).toHaveBeenCalledTimes(1);
      setTarget.mockClear();
      for (const [type, clientX] of [
        ['pointerdown', 0],
        ['pointermove', 40],
      ] as const) {
        const event = new Event(type, { bubbles: true });
        Object.assign(event, { pointerType: 'touch', pointerId: 1, clientX });
        second.canvas.dispatchEvent(event);
      }
      expect(setTarget).toHaveBeenCalled();
    },
  );

  it.each([
    ['no such question (Android)', () => stubPermission(undefined)],
    ['no device orientation at all', () => vi.stubGlobal('DeviceOrientationEvent', undefined)],
  ])('changes nothing where there is %s', async (_, stub) => {
    stub();
    const mount = await openPage();
    const { canvas } = await mount();
    canvas.click();
    await settle();
    setTarget.mockClear();
    tiltPhone();
    expect(setTarget).toHaveBeenCalledTimes(1);
  });
});
