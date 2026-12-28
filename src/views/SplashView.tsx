import React from 'react';
import { useApp } from '../context/AppContext';
import crimsonDropArt from '../assets/images/crimson_drop_art_1798487075508.jpg';

export const SplashView: React.FC = () => {
  const { t } = useApp();

  return (
    <div className="min-h-screen crimson-hero-bg text-white flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Subtle sweeping lifeline pulse */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 120"
        fill="none"
        className="w-full max-w-xl h-20 absolute top-1/2 -translate-y-1/2 opacity-30 pointer-events-none"
      >
        <path
          d="M0 64 H190 L215 64 L232 30 L254 96 L276 20 L296 82 L314 64 H600"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-lifeline"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center animate-soft-scale">
        <div className="w-28 h-28 rounded-[28px] overflow-hidden shadow-[0_20px_50px_rgba(40,0,5,0.45)] ring-2 ring-white/25 mb-6 animate-gentle-float bg-[#8F111B]">
          <img
            src={crimsonDropArt}
            alt={t('app_name')}
            className="w-full h-full object-cover"
          />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-center leading-tight">
          {t('app_name')}
        </h1>
        <p className="text-white/90 text-sm md:text-base mt-2 text-center font-medium">
          {t('tagline')}
        </p>
        <p className="text-white/70 text-xs mt-1.5 text-center tracking-wide">
          {t('org_location')}
        </p>
      </div>
    </div>
  );
};
