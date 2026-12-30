import React from 'react';
import { Plus, Phone, Copy, MapPin, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/PageHeader';
import { canViewDonationHistory } from '../lib/constants';
import { formatDateTime } from '../lib/dateFormatter';
import type { BloodRequestModel } from '../types/models';
import icon3dEmergency from '../assets/images/icon_3d_emergency_1798488551294.jpg';

function safeTelHref(phone: string): string | undefined {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned.length >= 6 ? `tel:${cleaned}` : undefined;
}

export const BloodRequestView: React.FC = () => {
  const { bloodRequests, currentUser, updateBloodRequestStatus, language, t, navigate, showToast } = useApp();
  const canViewTerminal = canViewDonationHistory(currentUser?.accessRole);

  const active = bloodRequests
    .filter((r) => r.status === 'active')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const terminal = canViewTerminal
    ? bloodRequests
        .filter((r) => r.status === 'fulfilled' || r.status === 'cancelled')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  const handleCopy = (phone: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    showToast(`${phone} · ${t('copy_phone')}`, 'info', t('call'));
  };

  return (
    <div className="flex flex-col min-h-full relative">
      <PageHeader title={t('blood_requests')} />

      <main className="w-full max-w-4xl mx-auto px-4 lg:px-8 py-5 pb-28 space-y-6">
        <section className="space-y-3.5 animate-fade-up">
          {active.length === 0 ? (
            <div className="surface-card rounded-[24px] py-16 px-6 text-center max-w-md mx-auto mt-6">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-white to-[#FFEDD5]/85 border border-white shadow-[0_12px_24px_-12px_rgba(194,65,12,0.28)] flex items-center justify-center mx-auto mb-4 p-2 animate-gentle-float">
                <img
                  src={icon3dEmergency}
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain mix-blend-multiply icon-3d-float"
                />
              </div>
              <p className="text-base font-semibold text-[#181314]">{t('no_active_requests')}</p>
            </div>
          ) : (
            active.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                onCopy={handleCopy}
                canUpdateStatus={canViewTerminal}
                onUpdateStatus={async (status) => {
                  const res = await updateBloodRequestStatus(req.id, status);
                  if (res.ok) {
                    showToast(
                      language === 'bn'
                        ? status === 'fulfilled'
                          ? 'অনুরোধটি সম্পন্ন হিসেবে চিহ্নিত হয়েছে।'
                          : 'অনুরোধটি বাতিল করা হয়েছে।'
                        : `Marked request as ${status}.`,
                      'success',
                    );
                  } else {
                    showToast(res.error ?? t('operation_failed'), 'error');
                  }
                }}
              />
            ))
          )}
        </section>

        {canViewTerminal && terminal.length > 0 && (
          <section className="space-y-3.5 animate-fade-up-delay-1">
            <h2 className="text-lg font-bold text-[#181314] pt-2 tracking-tight">
              {t('completed_history')}
            </h2>
            {terminal.map((req) => (
              <RequestCard key={req.id} request={req} onCopy={handleCopy} />
            ))}
          </section>
        )}
      </main>

      <button
        type="button"
        onClick={() => navigate({ name: 'new_blood_request' })}
        className="fixed bottom-[82px] lg:bottom-6 right-5 lg:right-8 z-30 h-12 px-5 rounded-2xl crimson-hero-bg text-white font-bold text-sm shadow-[0_12px_28px_-8px_rgba(143,17,27,0.75)] hover:brightness-105 active:scale-95 inline-flex items-center gap-2 transition-all cursor-pointer"
      >
        <Plus className="w-5 h-5" />
        <span>{t('new_request')}</span>
      </button>
    </div>
  );
};

interface RequestCardProps {
  request: BloodRequestModel;
  onCopy: (phone: string) => void;
  canUpdateStatus?: boolean;
  onUpdateStatus?: (status: 'fulfilled' | 'cancelled') => void;
}

const RequestCard: React.FC<RequestCardProps> = ({
  request,
  onCopy,
  canUpdateStatus = false,
  onUpdateStatus,
}) => {
  const { t, language } = useApp();
  const isActive = request.status === 'active';
  const telHref = safeTelHref(request.contactPhone);

  return (
    <article
      className={`surface-card-interactive rounded-[22px] border p-4 sm:p-5 flex items-start gap-4 ${
        isActive ? 'border-[#C81E2B]/20' : 'border-[#181314]/6 opacity-85'
      }`}
    >
      <div
        className={`w-13 h-13 rounded-2xl font-extrabold text-[15px] flex items-center justify-center shrink-0 mt-0.5 ${
          isActive
            ? 'crimson-hero-bg text-white shadow-[0_8px_18px_-8px_rgba(143,17,27,0.7)]'
            : 'bg-[#EFEAE9] text-[#635B5C]'
        }`}
      >
        {request.bloodGroup}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[16px] font-bold text-[#181314] leading-snug">
            {request.patientName ?? t('patient_unavailable')}
          </h3>
          {!isActive && (
            <span
              className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                request.status === 'fulfilled' ? 'text-[#15803D]' : 'text-[#635B5C]'
              }`}
            >
              {t(`status.${request.status}`)}
            </span>
          )}
        </div>

        <p className="text-sm font-semibold text-[#181314]/90 mt-1">{request.hospital}</p>
        <p className="text-xs sm:text-[13px] text-[#635B5C] flex items-center gap-1.5 mt-0.5">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#C81E2B]/70" />
          <span className="truncate">{request.location}</span>
        </p>

        {request.requiredAt && (
          <p className="text-xs text-[#C2410C] font-medium flex items-center gap-1.5 mt-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t('needed')}: {formatDateTime(request.requiredAt, language)}
            </span>
          </p>
        )}

        <div className="mt-3 pt-3 border-t border-[#181314]/7 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-[#635B5C] min-w-0">
            {t('contact')}:{' '}
            <span className="font-semibold text-[#181314]">{request.contactName}</span>{' '}
            <span aria-hidden="true">·</span>{' '}
            <span className="font-mono tabular-nums text-[#181314]/85">{request.contactPhone}</span>
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCopy(request.contactPhone)}
              aria-label={t('copy_phone')}
              title={t('copy_phone')}
              className="h-9 w-9 rounded-xl bg-[#F7F4F3] text-[#635B5C] hover:text-[#181314] hover:bg-[#EFEAE9] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            {telHref ? (
              <a
                href={telHref}
                className="h-9 px-3.5 rounded-xl bg-[#C81E2B] hover:bg-[#8F111B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 shadow-[0_6px_14px_-6px_rgba(143,17,27,0.7)]"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{t('call')}</span>
              </a>
            ) : null}
          </div>
        </div>

        {isActive && canUpdateStatus && onUpdateStatus && (
          <div className="mt-3 pt-2.5 border-t border-[#181314]/6 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => onUpdateStatus('cancelled')}
              className="h-8 px-3 rounded-lg border border-[#181314]/15 text-[#635B5C] hover:text-[#C81E2B] hover:border-[#C81E2B]/40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'বাতিল' : 'Cancel'}</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateStatus('fulfilled')}
              className="h-8 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'সম্পন্ন' : 'Mark Fulfilled'}</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
