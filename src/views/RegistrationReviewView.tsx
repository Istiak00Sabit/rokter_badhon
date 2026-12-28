import React from 'react';
import {
  CalendarDays,
  Copy,
  Droplets,
  Info,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { canReviewRegistrations } from '../lib/constants';
import { formatLongDate } from '../lib/dateFormatter';
import { areaLabel } from '../lib/ghatailLocations';

export const RegistrationReviewView: React.FC = () => {
  const { currentUser, registrationRequests, showToast, language, t } = useApp();
  const allowed = canReviewRegistrations(currentUser?.accessRole);

  const pending = [...registrationRequests]
    .filter((r) => r.status === 'pending')
    .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
    } catch {
      // Clipboard API may be restricted in some sandboxed frames
    }
    showToast(t('registration_uid_copied'), 'success');
  };

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('pending_registrations')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-4">
        {!allowed ? (
          <div className="bg-white rounded-xl border border-[#FFCDD2] p-8 text-center space-y-2">
            <ShieldAlert className="h-10 w-10 text-[#E53935] mx-auto" />
            <p className="text-sm font-medium text-[#212121]">{t('permission_denied')}</p>
          </div>
        ) : (
          <>
            <div className="bg-[#FFF3E0] border border-[#FFB74D]/50 rounded-xl p-4 flex items-start gap-3">
              <Info className="h-5 w-5 text-[#FB8C00] shrink-0 mt-0.5" />
              <p className="text-sm text-[#5D4037] leading-relaxed">
                {t('registration_operator_only')}
              </p>
            </div>

            {pending.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center space-y-2">
                <UserCheck className="h-10 w-10 text-[#BDBDBD] mx-auto" />
                <p className="text-sm text-[#757575]">{t('no_pending_registrations')}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pending.map((req) => {
                  const locationText = [
                    req.village,
                    req.union ? areaLabel(req.union, language) : null,
                  ]
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <button
                      key={req.authUid}
                      type="button"
                      onClick={() => handleCopyUid(req.authUid)}
                      className="w-full text-left bg-white rounded-xl border border-[#E0E0E0] p-4 md:p-5 hover:border-[#E53935]/50 hover:shadow-sm transition-all cursor-pointer space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <h3 className="text-base font-bold text-[#212121]">
                            {req.name}
                          </h3>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#757575]">
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                              <Phone className="h-3.5 w-3.5 text-[#E53935]" />
                              {req.phone}
                            </span>
                            {req.email && (
                              <span className="inline-flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-[#E53935]" />
                                {req.email}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#FB8C00] shrink-0">
                          {t(`status.${req.status}`)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-[#757575]">
                        {req.bloodGroup && (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#E53935]">
                            <Droplets className="h-3.5 w-3.5" />
                            {req.bloodGroup}
                          </span>
                        )}
                        {locationText && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" />
                            {locationText}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatLongDate(req.requestedAt, language)}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-[#EEEEEE] flex items-center justify-between gap-2 text-xs text-[#757575]">
                        <span className="truncate">
                          {t('auth_uid')}:{' '}
                          <span className="font-mono text-[#212121]">{req.authUid}</span>
                        </span>
                        <Copy className="h-4 w-4 text-[#E53935] shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
