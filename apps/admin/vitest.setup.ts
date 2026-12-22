import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { z } from 'zod';
import { createZodErrorMap } from '~/i18n/zod-error-map';
import { installLayoutStubs } from '~/testing/layout-stubs';
import { mswServer } from '~/testing/msw/server';
import { translateVi } from '~/testing/translate-vi';

// findBy… and waitFor wait for a screen that loads its data; on a busy machine that takes over 1 s.
configure({ asyncUtilTimeout: 5_000 });

// Same error messages as the app (main.tsx installs the same map).
z.config({ customError: createZodErrorMap(translateVi) });

beforeAll(() => mswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  mswServer.resetHandlers();
  localStorage.clear();
  // A fresh browser database (the photo queue) for the next test.
  globalThis.indexedDB = new IDBFactory();
});
afterAll(() => mswServer.close());

// jsdom has no matchMedia: answer as a phone that asks for reduced motion, so counted figures show
// their value at once and filters stay folded.
if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// jsdom has <dialog> but not its modal methods: open and close it as a browser would.
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

// ProseMirror (the article editor) asks for the position of text, which jsdom cannot answer.
installLayoutStubs();
