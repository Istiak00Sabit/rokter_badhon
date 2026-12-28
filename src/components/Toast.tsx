import React from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const icon =
    toast.variant === 'success' ? (
      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#4ADE80]" />
    ) : toast.variant === 'error' ? (
      <AlertCircle className="h-5 w-5 shrink-0 text-[#FCA5A5]" />
    ) : (
      <Info className="h-5 w-5 shrink-0 text-[#F9CFD3]" />
    );

  const ring =
    toast.variant === 'success'
      ? 'border-[#15803D]/40'
      : toast.variant === 'error'
        ? 'border-[#C81E2B]/50'
        : 'border-white/15';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md pointer-events-auto animate-fade-up"
    >
      <div
        className={`bg-[#181314]/95 backdrop-blur-md text-white rounded-2xl border ${ring} px-4 py-3.5 shadow-[0_18px_40px_-10px_rgba(24,19,20,0.45)] flex items-start gap-3`}
      >
        <div className="pt-0.5">{icon}</div>
        <div className="flex-1 min-w-0">
          {toast.title && <p className="font-bold text-sm leading-tight">{toast.title}</p>}
          <p className="text-sm leading-snug text-white/90 break-words">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Close"
          className="text-white/65 hover:text-white p-1 -m-1 rounded-lg shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
