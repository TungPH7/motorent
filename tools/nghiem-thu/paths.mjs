// Where a capture run keeps what it makes. All of it is git-ignored (tools/nghiem-thu/.out/).
import path from 'node:path';

/** Everything a run makes. */
export const OUT = path.join(import.meta.dirname, '.out');
/** The throwaway stack's env file and passwords, made fresh by run.sh on every run. */
export const SECRETS = path.join(OUT, 'secrets');
/** The made-up photos the parts upload (make-photos.mjs). */
export const PHOTOS = path.join(OUT, 'photos');
/** The screenshots as PNG, before to-webp.mjs. */
export const RAW = path.join(OUT, 'raw');
