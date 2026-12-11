// Fails when a service of the compose config (JSON on argv[2]) keeps unbounded Docker logs.
const services = Object.entries(JSON.parse(process.argv[2]).services);
const capped = (service) =>
  service.logging?.driver === 'json-file' &&
  Boolean(service.logging.options?.['max-size']) &&
  Boolean(service.logging.options?.['max-file']);
const uncapped = services.filter(([, service]) => !capped(service)).map(([name]) => name);
if (uncapped.length > 0) {
  console.error(`FAIL logs not capped: ${uncapped.join(', ')}`);
  process.exit(1);
}
console.log(`ok   logs capped for ${services.map(([name]) => name).join(', ')}`);
