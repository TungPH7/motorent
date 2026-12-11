import { z } from 'zod';

// Imported first by main.tsx: zod decides at schema construction (module load of
// @motorent/contracts) whether to compile parsers with `new Function`. The CSP
// (script-src 'self') blocks that probe and reports a violation on every page load.
z.config({ jitless: true });
