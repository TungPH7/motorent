import { beforeEach, describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return (await import('./first-interaction')).whenUserInteracts;
}

describe('whenUserInteracts', () => {
  let whenUserInteracts: Awaited<ReturnType<typeof load>>;

  beforeEach(async () => {
    whenUserInteracts = await load();
  });

  it('stays pending until the guest does something, then resolves', async () => {
    let done = false;
    const promise = whenUserInteracts().then(() => {
      done = true;
    });
    await Promise.resolve();
    expect(done).toBe(false);
    window.dispatchEvent(new Event('pointermove'));
    await promise;
    expect(done).toBe(true);
  });

  it('gives every caller the same promise', () => {
    expect(whenUserInteracts()).toBe(whenUserInteracts());
  });

  it('removes its listeners once done', async () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const promise = whenUserInteracts();
    window.dispatchEvent(new Event('keydown'));
    await promise;
    expect(remove).toHaveBeenCalled();
  });
});
