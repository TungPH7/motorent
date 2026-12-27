import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MOTION_EVENTS,
  QUIET_MOTION_EVENTS_SCRIPT,
  quietMotionEvents,
} from './quiet-motion-events-script';

const cleanups: (() => void)[] = [];

/** A listener where React has its own (above the element, both phases), and an element to fire on. */
function page(type: string) {
  const heard = vi.fn();
  const element = document.createElement('div');
  document.body.append(element);
  document.addEventListener(type, heard, true);
  document.addEventListener(type, heard);
  cleanups.push(() => {
    document.removeEventListener(type, heard, true);
    document.removeEventListener(type, heard);
    element.remove();
  });
  return { heard, element };
}

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

describe('quietMotionEvents', () => {
  it.each(MOTION_EVENTS)('keeps %s from the listeners below the window', (type) => {
    const { heard, element } = page(type);
    element.dispatchEvent(new Event(type, { bubbles: true }));
    expect(heard).toHaveBeenCalledTimes(2);

    quietMotionEvents([type]);
    element.dispatchEvent(new Event(type, { bubbles: true }));
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('lets every other event through', () => {
    quietMotionEvents(MOTION_EVENTS);
    const { heard, element } = page('click');
    element.click();
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('ships as one self-contained script with no closing tag inside', () => {
    expect(QUIET_MOTION_EVENTS_SCRIPT).not.toMatch(/<\/script/i);
    // A page of its own: the script runs there as it does in the site's <head>, with nothing of
    // this module in reach, and no listener of the tests above.
    const frame = document.createElement('iframe');
    document.body.append(frame);
    cleanups.push(() => frame.remove());
    const inside = frame.contentDocument;
    if (inside === null) throw new Error('The frame has no document.');
    const heard: string[] = [];
    for (const type of [...MOTION_EVENTS, 'click']) {
      inside.addEventListener(type, () => heard.push(type));
    }
    const fireAll = () => {
      for (const type of [...MOTION_EVENTS, 'click']) {
        const event = inside.createEvent('Event');
        event.initEvent(type, true);
        inside.body.dispatchEvent(event);
      }
    };
    fireAll();
    expect(heard).toEqual([...MOTION_EVENTS, 'click']);

    heard.length = 0;
    const script = inside.createElement('script');
    script.textContent = QUIET_MOTION_EVENTS_SCRIPT;
    inside.head.append(script);
    fireAll();
    expect(heard).toEqual(['click']);
  });
});
