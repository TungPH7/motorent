import { describe, expect, it } from 'vitest';
import { inlineScript } from './inline-script';

describe('inlineScript', () => {
  it('calls the function with its arguments', () => {
    const script = inlineScript(
      (name: string, values: readonly number[]) => {
        document.documentElement.setAttribute(name, values.join('+'));
      },
      ['data-inline-script', [1, 2]],
    );
    const element = document.createElement('script');
    element.textContent = script;
    document.head.append(element);
    expect(document.documentElement).toHaveAttribute('data-inline-script', '1+2');
    element.remove();
    document.documentElement.removeAttribute('data-inline-script');
  });

  it('lets no argument close the script', () => {
    const script = inlineScript((text: string) => void text, ['</script><script>']);
    expect(script).not.toMatch(/<\/script/i);
    expect(script).toContain('\\u003c/script>');
  });
});
