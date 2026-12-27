/**
 * A function as an inline script, called with its arguments. It runs on its own in the page, so it
 * uses nothing from outside its parameters; `<` is escaped in the arguments so no tag can close.
 */
export function inlineScript<Args extends unknown[]>(
  run: (...args: Args) => void,
  args: Readonly<Args>,
): string {
  const list = JSON.stringify(args).slice(1, -1).replace(/</g, '\\u003c');
  return `(${run.toString()})(${list})`;
}
