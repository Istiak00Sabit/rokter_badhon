import React, { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Copy,
  Droplets,
  Info,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { canReviewRegistrations } from '../lib/constants';
import { formatLongDate } from '../lib/dateFormatter';
import { areaLabel } from '../lib/ghatailLocations';
import { roleLabel } from '../lib/translations';
import type { AccessRole, RegistrationRequestModel } from '../types/models';

const ASSIGNABLE_ROLES: AccessRole[] = [
  'member',
  'committee',
  'executive',
  'leader',
  'developer_admin',
];

export const RegistrationReviewView: React.FC = () => {
  const {
    currentUser,
    canManageAdmin,
    registrationRequests,
    approveRegistration,
    rejectRegistration,
    showToast,
    language,
    t,
  } = useApp();
  const allowed = canReviewRegistrations(currentUser?.accessRole);

  const [roleByUid, setRoleByUid] = useState<Record<string, AccessRole>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');

  const pending = [...registrationRequests]
    .filter((r) => r.status === 'pending')
    .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());

  const list =
    filter === 'all' && canManageAdmin
      ? [...registrationRequests].sort(
          (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime(),
        )
      : pending;

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
    } catch {
      // Clipboard API may be restricted in some sandboxed frames
    }
    showToast(t('registration_uid_copied'), 'success');
  };

  const handleApprove = async (req: RegistrationRequestModel) => {
    const chosenRole = roleByUid[req.authUid] ?? 'member';
    setBusyUid(req.authUid);
    const res = await approveRegistration(req, chosenRole);
    setBusyUid(null);
    if (res.ok) {
      showToast(
        language === 'bn'
          ? `${req.name} কে "${roleLabel(language, chosenRole)}" হিসেবে অনুমোদন করা হয়েছে।`
          : `Approved ${req.name} as ${roleLabel(language, chosenRole)}.`,
        'success',
      );
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  const handleReject = async (req: RegistrationRequestModel) => {
    setBusyUid(req.authUid);
    const res = await rejectRegistration(req.authUid);
    setBusyUid(null);
    if (res.ok) {
      showToast(
        language === 'bn' ? 'আবেদনটি প্রত্যাখ্যান করা হয়েছে।' : 'Registration rejected.',
        'info',
      );
    } else {
      showToast(res.error ?? t('operation_failed'), 'error');
    }
  };

  return (
    <div className="min-h-full bg-[#F7F4F3]">
      <PageHeader title={t('pending_registrations')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-4">
        {!allowed ? (
          <div className="surface-card rounded-[20px] border border-[#C81E2B]/20 p-8 text-center space-y-2">
            <ShieldAlert className="h-10 w-10 text-[#C81E2B] mx-auto" />
            <p className="text-sm font-medium text-[#181314]">{t('permission_denied')}</p>
          </div>
        ) : (
          <>
            {canManageAdmin ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-white border border-[#181314]/8 p-1">
                  <button
                    type="button"
                    onClick={() => setFilter('pending')}
                    className={`h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      filter === 'pending'
                        ? 'bg-[#FDE8EA] text-[#8F111B]'
                        : 'text-[#635B5C] hover:text-[#181314]'
                    }`}
                  >
                    {language === 'bn' ? `অপেক্ষমাণ (${pending.length})` : `Pending (${pending.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className={`h-8 px-3.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      filter === 'all'
                        ? 'bg-[#FDE8EA] text-[#8F111B]'
                        : 'text-[#635B5C] hover:text-[#181314]'
                    }`}
                  >
                    {language === 'bn'
                      ? `সব আবেদন (${registrationRequests.length})`
                      : `All (${registrationRequests.length})`}
                  </button>
                </div>
                <p className="text-xs text-[#635B5C]">
                  {language === 'bn'
                    ? 'রোল বেছে নিয়ে এক ক্লিকে অনুমোদন করুন — Firestore স্বয়ংক্রিয়ভাবে লিংক হবে।'
                    : 'Choose a role and approve in 1 tap — Firestore links automatically.'}
                </p>
              </div>
            ) : (
              <div className="bg-[#FFF7ED] border border-[#FDBA74]/60 rounded-xl p-4 flex items-start gap-3">
                <Info className="h-5 w-5 text-[#C2410C] shrink-0 mt-0.5" />
                <p className="text-sm text-[#7C2D12] leading-relaxed">
                  {t('registration_operator_only')}
                </p>
              </div>
            )}

            {list.length === 0 ? (
              <div className="surface-card rounded-[20px] p-10 text-center space-y-2">
                <UserCheck className="h-10 w-10 text-[#D8D1D0] mx-auto" />
                <p className="text-sm text-[#635B5C]">{t('no_pending_registrations')}</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {list.map((req) => {
                  const locationText = [
                    req.village,
                    req.union ? areaLabel(req.union, language) : null,
                  ]
                    .filter(Boolean)
                    .join(', ');
                  const selectedRole = roleByUid[req.authUid] ?? 'member';
                  const isPending = req.status === 'pending';
                  const isBusy = busyUid === req.authUid;

                  return (
                    <article
                      key={req.authUid}
                      className="surface-card rounded-[20px] border border-[#181314]/6 p-4 md:p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <h3 className="text-base font-bold text-[#181314]">{req.name}</h3>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#635B5C]">
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                              <Phone className="h-3.5 w-3.5 text-[#C81E2B]" />
                              {req.phone}
                            </span>
                            {req.email && (
                              <span className="inline-flex items-center gap-1.5 break-all">
                                <Mail className="h-3.5 w-3.5 text-[#C81E2B]" />
                                {req.email}
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            req.status === 'approved'
                              ? 'text-[#15803D]'
                              : req.status === 'rejected'
                                ? 'text-[#C81E2B]'
                                : 'text-[#C2410C]'
                          }`}
                        >
                          {t(`status.${req.status}`)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-[#635B5C]">
                        {req.bloodGroup && (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#C81E2B]">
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

                      {canManageAdmin && (
                        <button
                          type="button"
                          onClick={() => handleCopyUid(req.authUid)}
                          className="w-full pt-2 border-t border-[#181314]/6 flex items-center justify-between gap-2 text-xs text-[#635B5C] hover:text-[#181314] cursor-pointer"
                        >
                          <span className="truncate">
                            {t('auth_uid')}:{' '}
                            <span className="font-mono text-[#181314]">{req.authUid}</span>
                          </span>
                          <Copy className="h-4 w-4 text-[#C81E2B] shrink-0" />
                        </button>
                      )}

                      {canManageAdmin && isPending && (
                        <div className="pt-3 border-t border-[#181314]/6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <label
                              htmlFor={`role-${req.authUid}`}
                              className="text-xs font-semibold text-[#635B5C] shrink-0"
                            >
                              {t('role')}:
                            </label>
                            <select
                              id={`role-${req.authUid}`}
                              value={selectedRole}
                              onChange={(e) =>
                                setRoleByUid((prev) => ({
                                  ...prev,
                                  [req.authUid]: e.target.value as AccessRole,
                                }))
                              }
                              className="flex-1 sm:flex-initial rounded-xl border border-[#181314]/15 bg-[#F7F4F3] px-3 py-2 text-xs font-semibold text-[#181314] focus:bg-white focus:border-[#C81E2B] focus:outline-none"
                            >
                              {ASSIGNABLE_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {roleLabel(language, r)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReject(req)}
                              className="h-9 px-3.5 rounded-xl border border-[#C81E2B]/40 text-[#C81E2B] hover:bg-[#FDE8EA] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>{t('reject')}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprove(req)}
                              className="h-9 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{isBusy ? t('loading') : t('approve')}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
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
