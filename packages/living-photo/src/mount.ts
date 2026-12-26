import { CONTEXT_ATTRIBUTES, createLivingPhoto, type Halo } from './renderer';
import {
  breathingTilt,
  clampTilt,
  LEVEL,
  recentre,
  tiltFromDrag,
  tiltFromOrientation,
  tiltFromPointer,
  type Tilt,
} from './tilt';

export interface MountOptions {
  /** The element the photo fills (the canvas covers it): its box is the frame of the pointer. */
  frame: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Same origin, or served with CORS. */
  photoUrl: string;
  depthUrl: string;
  halo: Halo;
  /** Never draw the photo's own background (RendererOptions.cutout). */
  cutout?: boolean | undefined;
  win: Window;
}

export interface MountedLivingPhoto {
  destroy(): void;
  setHalo(halo: Halo): void;
}

/** Without input for this long (ms), the bike breathes. */
export const IDLE_BEFORE_BREATHING_MS = 2000;
/** Device tilt smaller than this (after recentring) does not count as input. */
const ORIENTATION_DEAD_ZONE = 0.04;
const FINE_POINTER_QUERY = '(pointer: fine)';
const MS_PER_S = 1000;

function loadImage(win: Window, url: string): Promise<HTMLImageElement> {
  const image = win.document.createElement('img');
  if (new URL(url, win.location.href).origin !== win.location.origin) {
    image.crossOrigin = 'anonymous';
  }
  image.decoding = 'async';
  image.src = url;
  return image.decode().then(() => image);
}

/**
 * Loads the photo and its depth map, draws the living photo on `canvas` and wires the input: the
 * mouse over the frame (on a `pointer: fine` device), a sideways drag (touch), the device's tilt
 * (`deviceorientation`, when it fires), and a slow breathing after 2 s without input. Stops
 * drawing while the frame is off-screen or the tab hidden. Resolves once the first frame is drawn
 * (the still image may then hide); null on any failure, before wiring anything when WebGL is
 * missing.
 */
export async function mountLivingPhoto(options: MountOptions): Promise<MountedLivingPhoto | null> {
  const { frame, canvas, photoUrl, depthUrl, halo, cutout = false, win } = options;
  try {
    if (canvas.getContext('webgl', CONTEXT_ATTRIBUTES) === null) return null;
    const [photo, depthMap] = await Promise.all([
      loadImage(win, photoUrl),
      loadImage(win, depthUrl),
    ]);
    const renderer = createLivingPhoto(canvas, photo, depthMap, halo, { cutout });
    if (renderer === null) return null;

    let target: Tilt = { ...LEVEL };
    let drag: { pointerId: number; startX: number; base: Tilt } | null = null;
    let orientationRest: Tilt | null = null;
    let orientationTime = 0;
    let idleTimer: number | undefined;
    let breathFrame: number | undefined;
    let breathFrom = 0;
    let onScreen = true;
    let running = false;

    const aim = (tilt: Tilt): void => {
      target = tilt;
      renderer.setTarget(tilt);
    };

    const breathe = (time: number): void => {
      aim(breathingTilt(Math.max(0, time - breathFrom) / MS_PER_S));
      breathFrame = win.requestAnimationFrame(breathe);
    };

    const stopBreathing = (): void => {
      if (breathFrame !== undefined) win.cancelAnimationFrame(breathFrame);
      breathFrame = undefined;
      win.clearTimeout(idleTimer);
      idleTimer = undefined;
    };

    /** Input just happened: breathing stops and starts again after a quiet while. */
    const touched = (): void => {
      stopBreathing();
      if (!running) return;
      idleTimer = win.setTimeout(() => {
        breathFrom = win.performance.now();
        breathFrame = win.requestAnimationFrame(breathe);
      }, IDLE_BEFORE_BREATHING_MS);
    };

    const update = (): void => {
      const visible = onScreen && win.document.visibilityState !== 'hidden';
      if (visible === running) return;
      running = visible;
      if (running) {
        renderer.start();
        touched();
      } else {
        renderer.stop();
        stopBreathing();
      }
    };

    const finePointer = win.matchMedia(FINE_POINTER_QUERY).matches;

    const onPointerDown = (event: PointerEvent): void => {
      if (event.pointerType !== 'touch') return;
      drag = { pointerId: event.pointerId, startX: event.clientX, base: target };
      touched();
    };

    const onPointerMove = (event: PointerEvent): void => {
      if (event.pointerType === 'touch') {
        if (drag === null || drag.pointerId !== event.pointerId) return;
        aim(tiltFromDrag(drag.startX, event.clientX, frame.clientWidth, drag.base));
      } else if (finePointer) {
        aim(tiltFromPointer(event.clientX, event.clientY, frame.getBoundingClientRect()));
      } else {
        return;
      }
      touched();
    };

    const onPointerEnd = (event: PointerEvent): void => {
      if (drag?.pointerId === event.pointerId) drag = null;
    };

    const onPointerLeave = (event: PointerEvent): void => {
      if (event.pointerType === 'touch' || !finePointer) return;
      aim({ ...LEVEL });
      touched();
    };

    const onOrientation = (event: DeviceOrientationEvent): void => {
      const reading = tiltFromOrientation(event.beta, event.gamma);
      if (reading === null) return;
      const now = event.timeStamp;
      orientationRest =
        orientationRest === null
          ? reading
          : recentre(orientationRest, reading, (now - orientationTime) / MS_PER_S);
      orientationTime = now;
      const tilt = clampTilt({
        x: reading.x - orientationRest.x,
        y: reading.y - orientationRest.y,
      });
      if (drag !== null || Math.hypot(tilt.x, tilt.y) < ORIENTATION_DEAD_ZONE) return;
      aim(tilt);
      touched();
    };

    const onVisibility = (): void => update();

    const intersection =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            const last = entries[entries.length - 1];
            if (last !== undefined) onScreen = last.isIntersecting;
            update();
          })
        : null;
    const resizing =
      typeof ResizeObserver === 'function' ? new ResizeObserver(() => renderer.resize()) : null;

    const passive = { passive: true } as const;
    frame.addEventListener('pointerdown', onPointerDown, passive);
    frame.addEventListener('pointermove', onPointerMove, passive);
    frame.addEventListener('pointerup', onPointerEnd, passive);
    frame.addEventListener('pointercancel', onPointerEnd, passive);
    frame.addEventListener('pointerleave', onPointerLeave, passive);
    win.addEventListener('deviceorientation', onOrientation, passive);
    win.document.addEventListener('visibilitychange', onVisibility);
    intersection?.observe(frame);
    resizing?.observe(frame);

    const destroy = (): void => {
      stopBreathing();
      running = false;
      frame.removeEventListener('pointerdown', onPointerDown);
      frame.removeEventListener('pointermove', onPointerMove);
      frame.removeEventListener('pointerup', onPointerEnd);
      frame.removeEventListener('pointercancel', onPointerEnd);
      frame.removeEventListener('pointerleave', onPointerLeave);
      win.removeEventListener('deviceorientation', onOrientation);
      win.document.removeEventListener('visibilitychange', onVisibility);
      intersection?.disconnect();
      resizing?.disconnect();
      renderer.destroy();
    };

    renderer.resize();
    update();
    await renderer.firstFrame;
    return { destroy, setHalo: (value) => renderer.setHalo(value) };
  } catch {
    return null;
  }
}
