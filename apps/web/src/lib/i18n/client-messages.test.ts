// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MESSAGES } from '~/testing/render';
import { CLIENT_NAMESPACES, clientMessages } from './client-messages';

const SRC = join(import.meta.dirname, '../..');

/** Every source file under src, tests left out. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('clientMessages', () => {
  it('sends the client only what its components translate', () => {
    const sent = clientMessages(MESSAGES.en);
    expect(Object.keys(sent).sort()).toEqual(['chat', 'consent', 'error', 'language', 'theme']);
    expect(sent.chat).toBe(MESSAGES.en.chat);
  });

  it('covers every namespace a client component translates', () => {
    const used = new Set<string>();
    for (const file of sourceFiles(SRC)) {
      const code = readFileSync(file, 'utf8');
      if (!/^['"]use client['"]/m.test(code)) continue;
      for (const [, namespace = ''] of code.matchAll(/useTranslations\('([\w]+)/g)) {
        used.add(namespace);
      }
    }
    expect([...used].sort()).toEqual([...CLIENT_NAMESPACES].sort());
  });
});
