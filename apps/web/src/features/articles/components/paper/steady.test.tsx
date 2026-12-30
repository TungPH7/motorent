import { render, screen } from '@testing-library/react';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readCss, rulesOf } from '~/testing/css-blocks';
import { Steady } from './steady';

describe('Steady', () => {
  it('says its words once, and hands them to the twin that holds their room', () => {
    const { container } = render(<Steady words="Home" />);
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(container).toHaveTextContent(/^Home$/);
    expect(container.firstElementChild).toHaveAttribute('data-words', 'Home');
  });

  it('draws richer words than the twin has', () => {
    render(
      <Steady words="By An, Motorent">
        By <strong>An</strong>, Motorent
      </Steady>,
    );
    expect(screen.getByText('An').tagName).toBe('STRONG');
  });

  it('has a twin nobody sees, in the faces of the device before and after the brand face', () => {
    const css = readCss(join(import.meta.dirname, 'paper-type.module.css'));
    const twin = rulesOf(css, '.steady::after');
    expect(twin).toContain('content: attr(data-words)');
    expect(twin).toContain('visibility: hidden');
    expect(twin).toContain('font-family: var(--paper-font-stand-in), var(--paper-font-device)');
    // Both lie in one cell: the taller of the two says how much room there is.
    expect(twin).toContain('grid-area: 1 / 1');
    expect(rulesOf(css, '.steady > *')).toContain('grid-area: 1 / 1');
  });
});
