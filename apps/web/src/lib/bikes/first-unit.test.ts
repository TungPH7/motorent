import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { firstUnit } from './first-unit';
import type { UnitView } from './unit-view';

const PHOTO = { src: '/photos/a.jpg', depthSrc: null, width: null, height: null, color: null };

const view = (gone: boolean, withPhoto: boolean): UnitView => ({
  key: '43T1-000.01',
  color: 'RED',
  colorName: 'Red',
  year: '2025',
  title: 'Red, 2025',
  line: 'Red, 2025. Free today',
  label: 'Red, 2025, 43T1-000.01, free today',
  plate: '43T1-000.01',
  plateLines: ['43-T1', '000.01'],
  status: 'Free today',
  shortStatus: 'Free today',
  gone,
  mark: null,
  photo: withPhoto ? PHOTO : null,
  box: null,
  ask: 'Ask for the red Evo',
  message: 'Hello!',
});

describe('firstUnit', () => {
  it('is the first free bike with a photo', () => {
    expect(firstUnit([view(true, true), view(false, false), view(false, true)])).toBe(2);
  });

  it('is the first free bike when none that is free has a photo', () => {
    expect(firstUnit([view(true, true), view(false, false), view(false, false)])).toBe(1);
  });

  it('is the first bike when none is free, and 0 for no bikes', () => {
    expect(firstUnit([view(true, false), view(true, true)])).toBe(0);
    expect(firstUnit([])).toBe(0);
  });

  it('takes types alone from other files, so a client component may use it', () => {
    const source = readFileSync(join(import.meta.dirname, 'first-unit.ts'), 'utf8');
    expect(source.match(/^import (?!type )/gm)).toBeNull();
  });
});
