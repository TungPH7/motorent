import type { Rollup, UserConfig } from 'vite';
import { describe, expect, it, vi } from 'vitest';
import { appBuild } from './app-build';

describe('appBuild', () => {
  it('emits version.json with the build id and defines it for the code', () => {
    const plugin = appBuild('b-1');
    if (typeof plugin.config !== 'function' || typeof plugin.generateBundle !== 'function') {
      throw new Error('appBuild needs config and generateBundle hooks');
    }
    const config = plugin.config.call(
      {} as never,
      {},
      { command: 'build', mode: 'production' },
    ) as UserConfig;
    expect(config.define).toEqual({ __APP_BUILD_ID__: '"b-1"' });
    const emitFile = vi.fn();
    void plugin.generateBundle.call(
      { emitFile } as unknown as Rollup.PluginContext,
      {} as never,
      {},
      true,
    );
    expect(emitFile).toHaveBeenCalledWith({
      type: 'asset',
      fileName: 'version.json',
      source: '{"build":"b-1"}',
    });
  });
});
