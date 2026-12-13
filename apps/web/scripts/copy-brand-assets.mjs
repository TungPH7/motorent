// Copies the brand's logo from @motorent/brand (its only home, §6.9) into public/brand/, which is
// git-ignored: the site serves it as /brand/logo-mark.svg (header logo, favicon).
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const target = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'brand');
mkdirSync(target, { recursive: true });
copyFileSync(require.resolve('@motorent/brand/logo/logo-mark.svg'), join(target, 'logo-mark.svg'));
