import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { claimMaker, releaseMaker, useMakingPhotoId } from './maker-lock';

const runs: AbortController[] = [];

function newRun(): AbortController {
  const run = new AbortController();
  runs.push(run);
  return run;
}

afterEach(() => {
  for (const run of runs.splice(0)) releaseMaker(run);
});

describe('maker lock', () => {
  it('lets one run make a living photo at a time', () => {
    const first = newRun();
    expect(claimMaker('photo-1', first)).toBe(true);
    expect(claimMaker('photo-2', newRun())).toBe(false);
    releaseMaker(first);
    expect(claimMaker('photo-2', newRun())).toBe(true);
  });

  it('ignores a release from a run that no longer holds it', () => {
    const cancelled = newRun();
    expect(claimMaker('photo-1', cancelled)).toBe(true);
    releaseMaker(cancelled);
    // The same photo started again before the cancelled run settled.
    expect(claimMaker('photo-1', newRun())).toBe(true);
    releaseMaker(cancelled);
    expect(claimMaker('photo-2', newRun())).toBe(false);
  });

  it('tells every screen which photo is being made', () => {
    const { result } = renderHook(() => useMakingPhotoId());
    expect(result.current).toBeNull();
    const run = newRun();
    act(() => {
      claimMaker('photo-1', run);
    });
    expect(result.current).toBe('photo-1');
    act(() => releaseMaker(run));
    expect(result.current).toBeNull();
  });
});
