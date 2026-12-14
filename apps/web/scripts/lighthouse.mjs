// Runs Lighthouse CI twice, mobile then desktop (lighthouserc.cjs), and fails if either fails.
// LHCI_BASE_URL points it at the site (default http://127.0.0.1:3000).
import { spawnSync } from 'node:child_process';

let failed = false;
for (const formFactor of ['mobile', 'desktop']) {
  console.log(`\nLighthouse CI, ${formFactor}`);
  const run = spawnSync('lhci', ['autorun', '--config=./lighthouserc.cjs'], {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, LHCI_FORM_FACTOR: formFactor },
  });
  if (run.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
