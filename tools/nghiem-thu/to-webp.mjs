// Converts the raw screenshots to WebP, by default into the guide's images (docs/nghiem-thu/anh).
// Usage: node tools/nghiem-thu/to-webp.mjs [output folder]
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { RAW } from './paths.mjs';

const repo = path.resolve(import.meta.dirname, '..', '..');
const OUT = path.resolve(process.argv[2] ?? path.join(repo, 'docs/nghiem-thu/anh'));
mkdirSync(OUT, { recursive: true });
let total = 0;
for (const name of readdirSync(RAW)
  .filter((f) => f.endsWith('.png'))
  .sort()) {
  const target = path.join(OUT, name.replace(/\.png$/, '.webp'));
  const meta = await sharp(path.join(RAW, name)).metadata();
  await sharp(path.join(RAW, name)).webp({ quality: 78, effort: 6 }).toFile(target);
  const size = statSync(target).size;
  total += size;
  console.log(name, `${meta.width}x${meta.height}`, Math.round(size / 1024) + 'KB');
}
console.log('total', Math.round(total / 1024) + 'KB');
