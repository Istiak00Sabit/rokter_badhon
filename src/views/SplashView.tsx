import React from 'react';
import { Droplet } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SplashView: React.FC = () => {
  const { t } = useApp();

  return (
    <div className="min-h-screen bg-[#E53935] text-white flex flex-col items-center justify-center px-6">
      <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center mb-5 shadow-md">
        <Droplet className="w-14 h-14 text-white fill-white" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-center">{t('app_name')}</h1>
      <p className="text-white/90 text-sm mt-2 text-center">{t('tagline')}</p>
      <p className="text-white/75 text-xs mt-1 text-center">{t('org_location')}</p>
    </div>
  );
};
