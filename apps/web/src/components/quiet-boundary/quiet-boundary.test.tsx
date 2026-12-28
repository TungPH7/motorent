import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuietBoundary } from './quiet-boundary';

function Story(): never {
  throw new Error('Loading chunk 1n_loo7bmloz9 failed.');
}

describe('QuietBoundary', () => {
  it('a story that throws renders nothing, not the error page', () => {
    // React reports the error it caught; the page itself goes on.
    const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <main>
        <h1>Motorbike rental in Da Nang</h1>
        <QuietBoundary>
          <p>Before the story</p>
          <Story />
        </QuietBoundary>
      </main>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('main').childElementCount).toBe(1);
    expect(screen.queryByText('Before the story')).not.toBeInTheDocument();
    expect(reported).toHaveBeenCalled();
  });

  it('renders its children while none throws', () => {
    render(
      <QuietBoundary>
        <p>The story</p>
      </QuietBoundary>,
    );
    expect(screen.getByText('The story')).toBeInTheDocument();
  });
});
