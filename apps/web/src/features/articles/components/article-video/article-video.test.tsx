import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '~/testing/render';
import { ArticleVideo } from './article-video';

const VIDEO = {
  type: 'video' as const,
  attrs: { provider: 'youtube' as const, videoId: 'dQw4w9WgXcQ', title: 'Hai Van Pass' },
};

function render(prioritize = false) {
  return renderWithIntl(
    <ArticleVideo video={VIDEO} playLabel="Play the video: Hai Van Pass" prioritize={prioritize} />,
  );
}

describe('ArticleVideo', () => {
  it('links to YouTube until it is played', () => {
    const { container } = render();
    expect(screen.getByRole('link', { name: 'Play the video: Hai Van Pass' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    );
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.getByText('Hai Van Pass')).toBeInTheDocument();
  });

  it('plays in place', async () => {
    const { container, user } = render();
    await user.click(screen.getByRole('link', { name: 'Play the video: Hai Van Pass' }));
    const frame = container.querySelector('iframe');
    expect(frame).toHaveAttribute('title', 'Hai Van Pass');
    expect(frame?.getAttribute('src')).toMatch(
      /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/,
    );
    expect(frame).toHaveFocus();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('leaves a modified click to the browser', () => {
    const { container } = render();
    const link = screen.getByRole('link', { name: 'Play the video: Hai Van Pass' });
    // A bubbling listener sees the click after the component did; it then stops jsdom from
    // trying to follow the link.
    let defaultPreventedByComponent = true;
    container.addEventListener('click', (event) => {
      defaultPreventedByComponent = event.defaultPrevented;
      event.preventDefault();
    });
    fireEvent.click(link, { ctrlKey: true });
    expect(defaultPreventedByComponent).toBe(false);
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('fetches the cover at once only when it is prioritized', () => {
    const { container, unmount } = render(true);
    expect(container.querySelector('img')).toHaveAttribute('fetchpriority', 'high');
    unmount();
    const lazy = render(false).container.querySelector('img');
    expect(lazy).toHaveAttribute('loading', 'lazy');
  });
});
