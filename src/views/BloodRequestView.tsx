import React from 'react';
import { Plus, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { canViewDonationHistory } from '../lib/constants';
import { formatDateTime } from '../lib/dateFormatter';
import type { BloodRequestModel } from '../types/models';

export const BloodRequestView: React.FC = () => {
  const { bloodRequests, currentUser, t, language, navigate, showToast } = useApp();
  const canViewTerminal = canViewDonationHistory(currentUser?.accessRole);

  const active = bloodRequests
    .filter((r) => r.status === 'active')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const terminal = canViewTerminal
    ? bloodRequests
        .filter((r) => r.status === 'fulfilled' || r.status === 'cancelled')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  const handleCall = (phone: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    showToast(`${phone} · ${t('copy_phone')}`, 'info', t('call'));
  };

  return (
    <div className="flex flex-col min-h-full relative">
      <PageHeader title={t('blood_requests')} />

      <main className="w-full max-w-4xl mx-auto px-4 lg:px-8 py-5 pb-24 space-y-6">
        <section className="space-y-3">
          {active.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#757575]">
              {t('no_active_requests')}
            </div>
          ) : (
            active.map((req) => (
              <RequestCard key={req.id} request={req} onCall={handleCall} />
            ))
          )}
        </section>

        {canViewTerminal && terminal.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#212121] pt-2">{t('completed_history')}</h2>
            {terminal.map((req) => (
              <RequestCard key={req.id} request={req} onCall={handleCall} />
            ))}
          </section>
        )}
      </main>

      <button
        type="button"
        onClick={() => navigate({ name: 'new_blood_request' })}
        className="fixed bottom-20 lg:bottom-6 right-5 lg:right-8 z-30 h-13 px-5 rounded-2xl bg-[#E53935] hover:bg-[#B71C1C] text-white font-bold text-sm shadow-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
      >
        <Plus className="w-5 h-5" />
        <span>{t('new_request')}</span>
      </button>
    </div>
  );
};

interface RequestCardProps {
  request: BloodRequestModel;
  onCall: (phone: string) => void;
}

const RequestCard: React.FC<RequestCardProps> = ({ request, onCall }) => {
  const { t, language } = useApp();

  return (
    <article className="bg-white rounded-[18px] border border-[#E53935]/10 shadow-sm p-4 flex items-start gap-3.5">
      <div className="w-11 h-11 rounded-full bg-[#FFCDD2] text-[#E53935] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
        {request.bloodGroup}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-bold text-[#212121]">
            {request.patientName ?? t('patient_unavailable')}
          </h3>
          {request.status !== 'active' && (
            <span className="text-[11px] font-bold text-[#757575] whitespace-nowrap shrink-0">
              {t(`status.${request.status}`)}
            </span>
          )}
        </div>
        <p className="text-sm text-[#212121] mt-0.5">{request.hospital}</p>
        <p className="text-sm text-[#757575]">{request.location}</p>
        {request.requiredAt && (
          <p className="text-xs text-[#757575] mt-1">
            {t('needed')}: {formatDateTime(request.requiredAt, language)}
          </p>
        )}
        <div className="mt-2 pt-2 border-t border-black/6 flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs text-[#757575]">
            {t('contact')}: <span className="font-medium text-[#212121]">{request.contactName}</span>{' '}
            — <span className="font-mono tabular-nums">{request.contactPhone}</span>
          </p>
          <button
            type="button"
            onClick={() => onCall(request.contactPhone)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FFCDD2]/60 text-[#B71C1C] hover:bg-[#E53935] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{t('call')}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
