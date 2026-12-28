import React from 'react';
import { useApp } from '../context/AppContext';

interface LanguageSwitchProps {
  onPrimary?: boolean;
}

export const LanguageSwitch: React.FC<LanguageSwitchProps> = ({ onPrimary = false }) => {
  const { language, setLanguage, t } = useApp();

  return (
    <div
      role="group"
      aria-label={t('language')}
      className={`inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-xs sm:text-sm ${
        onPrimary ? 'bg-white/15 text-white backdrop-blur-sm' : 'bg-[#FDE8EA] text-[#8F111B]'
      }`}
    >
      <button
        type="button"
        onClick={() => setLanguage('bn')}
        aria-pressed={language === 'bn'}
        className={`rounded-full px-2.5 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'bn'
            ? 'font-bold opacity-100'
            : 'font-normal opacity-80 hover:opacity-100'
        }`}
      >
        বাংলা
      </button>
      <span aria-hidden="true" className="opacity-60 select-none">|</span>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`rounded-full px-2.5 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          language === 'en'
            ? 'font-bold opacity-100'
            : 'font-normal opacity-80 hover:opacity-100'
        }`}
      >
        English
      </button>
    </div>
  );
};
