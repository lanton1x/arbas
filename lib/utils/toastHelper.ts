import { toast } from 'sonner';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastOptions {
  title?: string;
  description?: string;
  duration?: number; // ms
}

export function showToast(type: ToastType, options: ToastOptions) {
  const { title, description, duration } = options;

  switch (type) {
    case 'success':
      toast.success(title ?? 'Success', {
        description,
        duration: duration ?? 3000,
      });
      break;
    case 'error':
      toast.error(title ?? 'Error', {
        description,
        duration: duration ?? 5000,
      });
      break;
    case 'info':
      toast(title ?? 'Info', {
        description,
        duration: duration ?? 4000,
      });
      break;
    case 'warning':
      toast.warning?.(title ?? 'Warning', {
        description,
        duration: duration ?? 4000,
      });
      break;
    default:
      toast(title ?? '', { description, duration });
  }
}
