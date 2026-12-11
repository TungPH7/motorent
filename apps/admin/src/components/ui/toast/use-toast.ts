import { useContext } from 'react';
import { ToastContext, type ToastApi } from './toast-context';

/** Shows a short message at the edge of the screen. Needs <ToastProvider> above. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast needs a <ToastProvider> above it.');
  return api;
}
