/** Reads a variable the e2e run cannot do without, with a clear message when it is missing. */
export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Set ${name} before running the e2e tests.`);
  }
  return value;
}
