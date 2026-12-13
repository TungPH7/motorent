import { randomUUID } from 'node:crypto';
import type { Plugin } from 'vite';

const VERSION_PATH = '/version.json';

/**
 * Gives each build an id: the code reads it as `__APP_BUILD_ID__`, and /version.json serves it, so
 * a page left open sees that a newer build was deployed. `APP_BUILD_ID` may set it (a commit sha);
 * otherwise every build gets a new one.
 */
export function appBuild(buildId?: string): Plugin {
  const id = buildId ?? process.env.APP_BUILD_ID ?? randomUUID();
  const versionFile = JSON.stringify({ build: id });
  return {
    name: 'motorent-app-build',
    config() {
      return { define: { __APP_BUILD_ID__: JSON.stringify(id) } };
    },
    configureServer(server) {
      server.middlewares.use(VERSION_PATH, (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(versionFile);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: VERSION_PATH.slice(1), source: versionFile });
    },
  };
}
