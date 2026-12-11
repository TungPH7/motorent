import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOAST_DURATION_MS } from '~/config/app-config';
import { ToastProvider } from './toast-provider';
import { useToast } from './use-toast';

function Trigger({ tone }: { tone: 'info' | 'error' }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.show('Đã lưu.', tone)}>
      go
    </button>
  );
}

describe('Toast', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('announces a message, then removes it after TOAST_DURATION_MS', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger tone="info" />
      </ToastProvider>,
    );
    act(() => screen.getByRole('button', { name: 'go' }).click());
    expect(screen.getByRole('status')).toHaveTextContent('Đã lưu.');
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS);
    });
    expect(screen.getByRole('status')).not.toHaveTextContent('Đã lưu.');
  });

  it('uses an alert for errors', () => {
    render(
      <ToastProvider>
        <Trigger tone="error" />
      </ToastProvider>,
    );
    act(() => screen.getByRole('button', { name: 'go' }).click());
    expect(screen.getByRole('alert')).toHaveTextContent('Đã lưu.');
  });
});
