import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TOAST_DURATION_MS } from '~/config/app-config';
import type { ToastApi, ToastTone } from './toast-context';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

/** The visible toasts; each one leaves after TOAST_DURATION_MS. */
export function useToastQueue(): { items: ToastItem[]; api: ToastApi } {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  const show = useCallback((message: string, tone: ToastTone) => {
    nextId.current += 1;
    const id = nextId.current;
    setItems((current) => [...current, { id, message, tone }]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setItems((current) => current.filter((item) => item.id !== id));
    }, TOAST_DURATION_MS);
    timers.current.add(timer);
  }, []);

  const api = useMemo(() => ({ show }), [show]);
  return { items, api };
}
