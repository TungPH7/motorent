import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScrollRoad } from './scroll-road';

const SPRITE = '/story-objects.svg?v=0123abcd';

describe('ScrollRoad', () => {
  it('draws the scooter from the sprite and is hidden from screen readers', () => {
    const { container } = render(<ScrollRoad spriteUrl={SPRITE} />);
    const road = container.firstElementChild;
    expect(road).toHaveAttribute('aria-hidden', 'true');
    expect(road?.querySelectorAll('use')).toHaveLength(1);
    expect(road?.querySelector('use')).toHaveAttribute('href', `${SPRITE}#scooter`);
    expect(road?.querySelector('svg')).toHaveAttribute('focusable', 'false');
    // Nothing on the road takes focus or reads out.
    expect(road?.querySelector('a, button, [tabindex]')).toBeNull();
    expect(road?.textContent).toBe('');
  });
});

describe('the scroll road styles', () => {
  const css = readFileSync(join(import.meta.dirname, 'scroll-road.module.css'), 'utf8').replace(
    /\/\*[\s\S]*?\*\//g,
    '',
  );
  const GATE = '@supports (animation-timeline: scroll())';
  const MOTION = '@media (prefers-reduced-motion: no-preference)';

  /** The text inside the braces of the block that `header` opens. */
  function block(text: string, header: string): string {
    const start = text.indexOf(header);
    if (start < 0) return '';
    const open = text.indexOf('{', start);
    let depth = 0;
    for (let at = open; at < text.length; at += 1) {
      if (text[at] === '{') depth += 1;
      if (text[at] === '}') depth -= 1;
      if (depth === 0) return text.slice(open + 1, at);
    }
    return '';
  }
  /** The declarations of the rule whose selector is exactly `selector`, at the top of `text`. */
  const rule = (text: string, selector: string) =>
    new RegExp(`(?:^|})\\s*${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(text)?.[1] ?? '';

  const gate = block(css, GATE);
  const shown = block(gate, MOTION);
  /** The sheet without the gate: its header (which names a property itself) and its block. */
  const outside = css.replace(gate, '').replace(GATE, '');
  /** The sheet's rules and keyframes, the gate's header left out. */
  const rules = css.replace(GATE, '');

  it('the road is hidden unless scroll timelines exist and motion is allowed', () => {
    expect(rule(outside, '.road')).toMatch(/display:\s*none;/);
    expect(shown).not.toBe('');
    expect(rule(shown, '.road')).toMatch(/display:\s*grid;/);
    // Nothing outside the gate shows the road or ties anything to the scroll.
    expect(rule(outside, '.road').match(/display:\s*[\w-]+/g)).toEqual(['display: none']);
    expect(outside).not.toMatch(/animation/);
    // Inside the gate, the motion waits for the reader's consent too.
    expect(gate.replace(block(gate, MOTION), '')).not.toMatch(/animation|display/);
  });

  it('it animates transform and opacity only, along the root scroller', () => {
    const keyframes = [...css.matchAll(/@keyframes\s+[\w-]+\s*\{/g)].map((match) =>
      block(css.slice(match.index), match[0]),
    );
    expect(keyframes.length).toBeGreaterThan(0);
    const properties = new Set(
      keyframes.flatMap((body) => [...body.matchAll(/([\w-]+)\s*:/g)].map(([, name]) => name)),
    );
    expect([...properties].sort()).toEqual(['opacity', 'transform']);
    const timelines = [...rules.matchAll(/animation-timeline:\s*([^;]+);/g)].map(
      ([, value]) => value,
    );
    expect(timelines.length).toBeGreaterThan(0);
    expect(new Set(timelines)).toEqual(new Set(['scroll(root block)']));
  });

  it('is invisible at the top of the page, so the first paint never changes', () => {
    const show = block(css, '@keyframes road-show');
    expect(show).toMatch(/from\s*\{\s*opacity:\s*0;\s*\}/);
    expect(show).toMatch(/3%\s*\{\s*opacity:\s*1;\s*\}/);
    expect(rule(shown, '.road')).toMatch(/animation:\s*road-show linear both;/);
  });

  it('sits along the bottom edge, above the safe area, under the dock', () => {
    const road = rule(outside, '.road');
    expect(road).toMatch(/position:\s*fixed;/);
    expect(road).toMatch(/inset-block-end:\s*env\(safe-area-inset-bottom\);/);
    expect(road).toMatch(/z-index:\s*var\(--z-story-road\);/);
    expect(road).toMatch(/pointer-events:\s*none;/);
  });
});
