// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createLivingPhoto } from './renderer';

describe('createLivingPhoto', () => {
  it('is null when the canvas gives no WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const canvas = document.createElement('canvas');
    const photo = document.createElement('canvas');
    photo.width = 4;
    photo.height = 3;
    expect(createLivingPhoto(canvas, photo, photo, 'shadow')).toBeNull();
  });
});
