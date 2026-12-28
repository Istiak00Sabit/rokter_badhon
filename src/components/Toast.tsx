import React from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const icon =
    toast.variant === 'success' ? (
      <CheckCircle2 className="h-5 w-5 shrink-0 text-white" />
    ) : toast.variant === 'error' ? (
      <AlertCircle className="h-5 w-5 shrink-0 text-white" />
    ) : (
      <Info className="h-5 w-5 shrink-0 text-white" />
    );

  const bg =
    toast.variant === 'success'
      ? 'bg-[#43A047]'
      : toast.variant === 'error'
        ? 'bg-[#B71C1C]'
        : 'bg-[#E53935]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md pointer-events-auto"
    >
      <div
        className={`${bg} text-white rounded-xl px-4 py-3 shadow-lg flex items-start gap-3 transition-all`}
      >
        <div className="pt-0.5">{icon}</div>
        <div className="flex-1 min-w-0">
          {toast.title && <p className="font-bold text-sm leading-tight">{toast.title}</p>}
          <p className="text-sm leading-snug break-words">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Close"
          className="text-white/80 hover:text-white p-0.5 shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
