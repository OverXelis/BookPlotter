import { useEffect } from 'react';
import type { Toast } from '@/stores/uiStore';
import { CheckIcon, XIcon } from '@/components/shared/Icons';

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(() => {
        onDismiss(toast.id);
      }, toast.duration);
      return () => clearTimeout(timer);
    }
  }, [toast.id, toast.duration, onDismiss]);

  const bgColor = {
    success: 'bg-emerald-50 border-emerald-200',
    error: 'bg-red-50 border-red-200',
    info: 'bg-blue-50 border-blue-200',
    warning: 'bg-amber-50 border-amber-200',
  }[toast.type];

  const iconColor = {
    success: 'text-emerald-600',
    error: 'text-red-600',
    info: 'text-blue-600',
    warning: 'text-amber-600',
  }[toast.type];

  const textColor = {
    success: 'text-emerald-900',
    error: 'text-red-900',
    info: 'text-blue-900',
    warning: 'text-amber-900',
  }[toast.type];

  const Icon =
    toast.type === 'success' ? CheckIcon : toast.type === 'error' ? XIcon : null;

  return (
    <div
      className={`rounded-xl border px-4 py-3 shadow-lg flex items-center gap-3 animate-slide-up ${bgColor}`}
      role="alert"
    >
      {Icon && (
        <Icon className={`w-5 h-5 flex-shrink-0 ${iconColor}`} />
      )}
      <span className={`text-sm font-medium ${textColor}`}>{toast.message}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        className={`ml-auto flex-shrink-0 p-1 hover:bg-white/50 rounded transition-colors ${textColor}`}
        aria-label="Dismiss notification"
      >
        <XIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  // Note: This component would need to use useUIStore to access toasts and removeToast
  // Import it in your App.tsx and pass the necessary props
  return null;
}

export { ToastItem };

