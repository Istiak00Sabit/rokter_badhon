import React, { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { formatCount } from '../lib/dateFormatter';
import type { DonorModel } from '../types/models';

export const RanklistView: React.FC = () => {
  const { donors, t, language } = useApp();

  const ranked = useMemo(
    () =>
      donors
        .filter((d) => d.active)
        .sort((a, b) => b.totalDonations - a.totalDonations)
        .slice(0, 50),
    [donors],
  );

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={t('ranklist')} showBack />

      <main className="w-full max-w-3xl mx-auto px-4 lg:px-8 py-5 space-y-4">
        {ranked.length === 0 ? (
          <div className="py-20 text-center">
            <Trophy className="w-16 h-16 text-[#BDBDBD] mx-auto mb-3" />
            <p className="text-base text-[#757575]">{t('ranklist_empty')}</p>
          </div>
        ) : (
          <>
            {ranked.length >= 3 && (
              <div className="rounded-2xl bg-gradient-to-br from-[#E53935] to-[#B71C1C] p-5 text-white shadow-md">
                <p className="text-center text-base font-bold mb-5">{t('top_donors')}</p>
                <div className="flex items-end justify-center gap-4 sm:gap-8">
                  <PodiumSlot donor={ranked[1]} rank={2} heightClass="h-20" />
                  <PodiumSlot donor={ranked[0]} rank={1} heightClass="h-28" />
                  <PodiumSlot donor={ranked[2]} rank={3} heightClass="h-16" />
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {ranked.slice(ranked.length >= 3 ? 3 : 0).map((donor, idx) => {
                const rank = (ranked.length >= 3 ? 4 : 1) + idx;
                return (
                  <article
                    key={donor.id}
                    className="bg-white rounded-xl px-4 py-3 shadow-[0_2px_6px_rgba(0,0,0,0.04)] border border-black/5 flex items-center gap-3"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#FAFAFA] border border-[#BDBDBD] flex items-center justify-center text-[13px] font-bold text-[#757575] tabular-nums shrink-0">
                      {formatCount(rank, language)}
                    </div>
                    <div className="w-10 h-10 rounded-full bg-[#FFCDD2] text-[#E53935] text-xs font-bold flex items-center justify-center shrink-0">
                      {donor.bloodGroup}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#212121] truncate">{donor.name}</p>
                      {donor.union && (
                        <p className="text-xs text-[#757575] truncate">{donor.union}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-bold text-[#E53935] leading-none tabular-nums">
                        {formatCount(donor.totalDonations, language)}
                      </p>
                      <p className="text-[11px] text-[#757575] mt-0.5">{t('times')}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

const PodiumSlot: React.FC<{ donor: DonorModel; rank: 1 | 2 | 3; heightClass: string }> = ({
  donor,
  rank,
  heightClass,
}) => {
  const { t, language } = useApp();
  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';
  const shortName = donor.name.split(' ').slice(0, 2).join(' ');

  return (
    <div className="flex flex-col items-center w-24">
      <span className="text-2xl mb-1" aria-label={`Rank ${rank}`}>
        {medal}
      </span>
      <p className="text-xs font-bold text-center truncate w-full">{shortName}</p>
      <p className="text-[11px] text-white/80 mb-1.5">{donor.bloodGroup}</p>
      <div
        className={`w-[72px] ${heightClass} rounded-t-lg bg-white/20 flex flex-col items-center justify-center`}
      >
        <span className="text-2xl font-bold leading-none tabular-nums">
          {formatCount(donor.totalDonations, language)}
        </span>
        <span className="text-[10px] text-white/90 mt-0.5">{t('times')}</span>
      </div>
    </div>
  );
};
