import { useUIStore } from '@/stores/uiStore';
import { CheckIcon, XIcon } from '@/components/shared/Icons';

export default function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 max-w-sm">
      {toasts.map((toast) => {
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

        const Icon = toast.type === 'success' ? CheckIcon : toast.type === 'error' ? XIcon : null;

        return (
          <div
            key={toast.id}
            className={`rounded-xl border px-4 py-3 shadow-lg flex items-center gap-3 animate-slide-up ${bgColor}`}
            role="alert"
          >
            {Icon && <Icon className={`w-5 h-5 flex-shrink-0 ${iconColor}`} />}
            <span className={`text-sm font-medium flex-1 ${textColor}`}>
              {toast.message}
            </span>
            <button
              onClick={() => removeToast(toast.id)}
              className={`flex-shrink-0 p-1 hover:bg-white/30 rounded transition-colors ${textColor}`}
              aria-label="Dismiss notification"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

