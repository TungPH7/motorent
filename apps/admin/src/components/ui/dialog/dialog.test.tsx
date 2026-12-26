import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';

function cancel(dialog: HTMLElement): boolean {
  // fireEvent returns false when a listener called preventDefault.
  return fireEvent(dialog, createEvent('cancel', dialog, { cancelable: true }));
}

describe('Dialog', () => {
  it('lets Escape close it by default', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Hỏi">
        <p>Nội dung</p>
      </Dialog>,
    );
    expect(cancel(screen.getByRole('dialog'))).toBe(true);
  });

  it('keeps Escape from closing it when it is not dismissible', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Hỏi" dismissible={false}>
        <p>Nội dung</p>
      </Dialog>,
    );
    expect(cancel(screen.getByRole('dialog'))).toBe(false);
  });

  it('widens for a large picture when asked', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Xem thử" wide>
        <p>Ảnh</p>
      </Dialog>,
    );
    expect(screen.getByRole('dialog')).toHaveClass('wide');
  });
});
