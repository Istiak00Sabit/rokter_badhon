import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface PageHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  showBack = false,
  onBack,
  right,
}) => {
  const { goBack, t } = useApp();

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#E53935] text-white px-4 flex items-center justify-between gap-3 shadow-sm shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {showBack && (
          <button
            type="button"
            onClick={onBack ?? goBack}
            aria-label={t('back')}
            className="h-10 w-10 -ml-2 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <h1 className="text-lg md:text-xl font-bold truncate">{title}</h1>
      </div>
      {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
    </header>
  );
};
