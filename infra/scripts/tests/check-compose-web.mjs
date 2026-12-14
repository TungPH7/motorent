// Fails unless the web service of the compose config (JSON on argv[2]) is set up for the VPS:
// capped logs, a memory limit, a healthcheck, the api by its alias, and its own alias on the edge.
const config = JSON.parse(process.argv[2]);
const web = config.services.web;
const problems = [];
if (!web) problems.push('no web service');
else {
  if (web.logging?.driver !== 'json-file' || !web.logging.options?.['max-size'])
    problems.push('logs not capped');
  if (!web.mem_limit) problems.push('no memory limit');
  if (!web.healthcheck?.test) problems.push('no healthcheck');
  if (web.environment?.API_URL !== 'http://motorent-api:3000')
    problems.push(`API_URL is ${web.environment?.API_URL}`);
  if (!web.environment?.SITE_URL) problems.push('no SITE_URL');
  if (!('SITE_INDEXING' in (web.environment ?? {}))) problems.push('no SITE_INDEXING');
  if (!('S3_PUBLIC_BASE_URL' in (web.environment ?? {}))) problems.push('no S3_PUBLIC_BASE_URL');
  if (!('INDEXNOW_KEY' in (web.environment ?? {}))) problems.push('no INDEXNOW_KEY');
  if ('PHOTO_ORIGINS' in (web.environment ?? {})) problems.push('PHOTO_ORIGINS is not used by web');
  if (!web.networks?.edge?.aliases?.includes('motorent-web'))
    problems.push('no motorent-web alias on edge');
  if (web.env_file) problems.push('env_file would hand it the database password');
}
if (problems.length > 0) {
  console.error(`FAIL web: ${problems.join(', ')}`);
  process.exit(1);
}
console.log('ok   web has logging, a memory limit, a healthcheck and the api url');
