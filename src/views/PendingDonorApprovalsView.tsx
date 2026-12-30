import React, { useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldAlert,
  User,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { canReviewDonors } from '../lib/constants';
import { formatLongDate } from '../lib/dateFormatter';
import { areaLabel } from '../lib/ghatailLocations';
import { genderLabel } from '../lib/translations';
import type { DonorSubmissionModel } from '../types/models';

export const PendingDonorApprovalsView: React.FC = () => {
  const {
    currentUser,
    directory,
    donorSubmissions,
    approveDonorSubmission,
    rejectDonorSubmission,
    showToast,
    language,
    t,
  } = useApp();

  const [approvingItem, setApprovingItem] = useState<DonorSubmissionModel | null>(null);
  const [rejectingItem, setRejectingItem] = useState<DonorSubmissionModel | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  const allowed = canReviewDonors(currentUser?.accessRole);
  const pending = [...donorSubmissions]
    .filter((s) => s.status === 'pending')
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  const handleConfirmApprove = () => {
    if (!approvingItem) return;
    const res = approveDonorSubmission(approvingItem.id);
    showToast(t(res.messageKey), res.isError ? 'error' : 'success');
    setApprovingItem(null);
  };

  const handleConfirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingItem) return;
    if (!rejectionReason.trim()) {
      setReasonError(t('invalid_input'));
      return;
    }
    const res = rejectDonorSubmission(rejectingItem.id, rejectionReason);
    showToast(t(res.messageKey), res.isError ? 'error' : 'success');
    setRejectingItem(null);
    setRejectionReason('');
    setReasonError('');
  };

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <PageHeader title={t('pending_donor_approvals')} showBack />
      <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-4">
        {!allowed ? (
          <div className="bg-white rounded-xl border border-[#FFCDD2] p-8 text-center space-y-2">
            <ShieldAlert className="h-10 w-10 text-[#E53935] mx-auto" />
            <p className="text-sm font-medium text-[#212121]">{t('permission_denied')}</p>
          </div>
        ) : pending.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E0E0E0] p-10 text-center space-y-2">
            <UserCheck className="h-10 w-10 text-[#BDBDBD] mx-auto" />
            <p className="text-sm text-[#757575]">{t('no_pending_donors')}</p>
          </div>
        ) : (
          pending.map((item) => {
            const d = item.donor;
            const locParts = [
              d.village,
              d.union ? areaLabel(d.union, language) : null,
              d.upazila,
              d.district,
            ].filter(Boolean);

            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-[#E0E0E0] p-4 md:p-5 shadow-xs space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-12 w-12 rounded-full bg-[#E53935] text-white font-bold text-base flex items-center justify-center shrink-0">
                    {d.bloodGroup}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-base font-bold text-[#212121]">{d.name}</h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#757575]">
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-[#E53935]" />
                        {d.phone}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-[#E53935]" />
                        {formatLongDate(item.submittedAt, language)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#212121] pt-2 border-t border-[#EEEEEE]">
                  {d.gender && (
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-[#757575] shrink-0" />
                      <span className="text-[#757575]">{t('gender')}:</span>
                      <span>{genderLabel(language, d.gender)}</span>
                    </div>
                  )}
                  {d.profession && (
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-[#757575] shrink-0" />
                      <span className="text-[#757575]">{t('profession')}:</span>
                      <span>{d.profession}</span>
                    </div>
                  )}
                  {locParts.length > 0 && (
                    <div className="flex items-start gap-2 sm:col-span-2">
                      <MapPin className="h-4 w-4 text-[#757575] shrink-0 mt-0.5" />
                      <span>{locParts.join(', ')}</span>
                    </div>
                  )}
                  <div className="text-xs text-[#757575] sm:col-span-2 pt-1">
                    {t('submitted_by')}:{' '}
                    <span className="font-medium text-[#181314]">
                      {directory.find((m) => m.id === item.submittedBy)?.name ??
                        (language === 'bn' ? 'কমিটি সদস্য' : 'Committee Member')}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRejectingItem(item);
                      setRejectionReason('');
                      setReasonError('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E53935] text-[#E53935] text-sm font-semibold hover:bg-[#FFEBEE] transition-colors cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    {t('reject')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setApprovingItem(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#43A047] text-white text-sm font-semibold hover:bg-[#388E3C] transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t('approve')}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </main>

      {approvingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#212121]">{t('approve_donor')}</h3>
            <p className="text-sm text-[#757575]">
              {t('approve_donor_confirm', { name: approvingItem.donor.name })}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApprovingItem(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-[#757575] hover:bg-[#F5F5F5] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                className="px-4 py-2 rounded-lg bg-[#43A047] text-white text-sm font-semibold hover:bg-[#388E3C] cursor-pointer"
              >
                {t('approve')}
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmReject}
            className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-bold text-[#212121]">{t('reject_donor')}</h3>
            <div className="space-y-1.5">
              <label
                htmlFor="rejection-reason"
                className="block text-sm font-medium text-[#212121]"
              >
                {t('rejection_reason')} *
              </label>
              <textarea
                id="rejection-reason"
                rows={3}
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  if (reasonError) setReasonError('');
                }}
                className="w-full rounded-lg border border-[#BDBDBD] px-3 py-2 text-sm text-[#212121] focus:outline-none focus:border-[#E53935] focus:ring-1 focus:ring-[#E53935]"
              />
              {reasonError && (
                <p className="text-xs text-[#E53935]">{reasonError}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingItem(null)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-[#757575] hover:bg-[#F5F5F5] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#E53935] text-white text-sm font-semibold hover:bg-[#B71C1C] cursor-pointer"
              >
                {t('reject')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
