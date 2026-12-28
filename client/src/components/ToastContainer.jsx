import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-20 left-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-blue-500" />
          );

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-xs items-center gap-2.5 rounded-xl border border-slate-900/10 bg-white/92 px-3.5 py-2.5 text-xs font-medium text-slate-800 shadow-lg backdrop-blur-md"
          >
            {icon}
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="ml-auto cursor-pointer rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
