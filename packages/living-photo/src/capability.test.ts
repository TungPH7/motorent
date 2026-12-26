import { describe, expect, it } from 'vitest';
import {
  canAnimate,
  readEnvironment,
  WEAK_DEVICE_MEMORY_GB,
  type LivingPhotoEnvironment,
} from './capability';

const capable: LivingPhotoEnvironment = {
  reducedMotion: false,
  saveData: false,
  webgl: true,
  deviceMemoryGb: 8,
};

describe('canAnimate', () => {
  it('animates on a capable device', () => {
    expect(canAnimate(capable)).toBe(true);
  });

  it.each<[string, Partial<LivingPhotoEnvironment>]>([
    ['reduced motion', { reducedMotion: true }],
    ['save data', { saveData: true }],
    ['no webgl', { webgl: false }],
    ['a weak device', { deviceMemoryGb: WEAK_DEVICE_MEMORY_GB }],
  ])('keeps the still photo with %s', (_, change) => {
    expect(canAnimate({ ...capable, ...change })).toBe(false);
  });

  it('weak means 2 GB of memory or less', () => {
    expect(WEAK_DEVICE_MEMORY_GB).toBe(2);
    expect(canAnimate({ ...capable, deviceMemoryGb: 1 })).toBe(false);
    expect(canAnimate({ ...capable, deviceMemoryGb: 4 })).toBe(true);
  });

  it('animates when the browser does not tell the memory', () => {
    expect(canAnimate({ ...capable, deviceMemoryGb: null })).toBe(true);
  });
});

interface FakeWindow {
  matches: Record<string, boolean>;
  navigator: object;
  webgl: boolean;
}

function fakeWindow({ matches, navigator, webgl }: FakeWindow): Window {
  const win = {
    navigator,
    matchMedia: (query: string) => ({ matches: matches[query] ?? false }),
    ...(webgl ? { WebGLRenderingContext: function WebGLRenderingContext() {} } : {}),
  };
  return win as unknown as Window;
}

describe('readEnvironment', () => {
  it('reads reduced motion, save data, webgl and memory from the browser', () => {
    const win = fakeWindow({
      matches: { '(prefers-reduced-motion: reduce)': true },
      navigator: { connection: { saveData: true }, deviceMemory: 4 },
      webgl: true,
    });
    expect(readEnvironment(win)).toEqual({
      reducedMotion: true,
      saveData: true,
      webgl: true,
      deviceMemoryGb: 4,
    });
  });

  it('reads what a browser without the hints gives', () => {
    const win = fakeWindow({ matches: {}, navigator: {}, webgl: false });
    expect(readEnvironment(win)).toEqual({
      reducedMotion: false,
      saveData: false,
      webgl: false,
      deviceMemoryGb: null,
    });
  });
});
