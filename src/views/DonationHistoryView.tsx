import React, { useState } from 'react';
import { ChevronDown, ChevronUp, History } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { formatShortDate } from '../lib/dateFormatter';
import { canViewDonationHistory } from '../lib/constants';

export const DonationHistoryView: React.FC = () => {
  const { donations, currentUser, t, language } = useApp();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!canViewDonationHistory(currentUser?.accessRole)) {
    return (
      <div className="flex flex-col min-h-full">
        <PageHeader title={t('donation_history')} showBack />
        <div className="p-10 text-center text-sm text-[#757575]">{t('permission_denied')}</div>
      </div>
    );
  }

  const ordered = [...donations].sort(
    (a, b) => new Date(b.donationDate).getTime() - new Date(a.donationDate).getTime(),
  );

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader title={t('donation_history')} showBack />

      <main className="w-full max-w-3xl mx-auto px-4 lg:px-8 py-5 space-y-2.5">
        {ordered.length === 0 ? (
          <div className="py-16 text-center">
            <History className="w-12 h-12 text-[#757575] mx-auto mb-2" />
            <p className="text-sm text-[#757575]">{t('no_donation_history')}</p>
          </div>
        ) : (
          ordered.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white rounded-[18px] border border-[#E53935]/10 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : item.id)}
                  className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-[#FFCDD2] text-[#E53935] text-sm font-bold flex items-center justify-center shrink-0">
                    {item.bloodGroupSnapshot}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#212121] truncate">
                      {item.donorNameSnapshot}
                    </p>
                    <p className="text-xs text-[#757575] mt-0.5">
                      {formatShortDate(item.donationDate, language)}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="w-5 h-5 text-[#757575] shrink-0" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#757575] shrink-0" />
                  )}
                </button>

                {expanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-black/5 text-sm text-[#212121] space-y-1">
                    {item.hospital && (
                      <p>
                        <span className="text-[#757575]">{t('hospital')}: </span>
                        {item.hospital}
                      </p>
                    )}
                    {item.location && (
                      <p>
                        <span className="text-[#757575]">{t('location')}: </span>
                        {item.location}
                      </p>
                    )}
                    {item.recipientName && (
                      <p>
                        <span className="text-[#757575]">{t('recipient')}: </span>
                        {item.recipientName}
                      </p>
                    )}
                    {item.recipientContact && (
                      <p>
                        <span className="text-[#757575]">{t('contact')}: </span>
                        <span className="font-mono tabular-nums">{item.recipientContact}</span>
                      </p>
                    )}
                    {item.updatedAt && (
                      <p className="text-xs text-[#757575] pt-1">{t('corrected_record')}</p>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </main>
    </div>
  );
};
