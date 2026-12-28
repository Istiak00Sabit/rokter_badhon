import React from 'react';
import {
  Droplet,
  Users,
  Heart,
  AlertTriangle,
  UserPlus,
  History,
  Trophy,
  Calendar,
  UserCheck,
  ShieldCheck,
  FileCheck2,
  Megaphone,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  canCreateDonor,
  canReviewDonors,
  canReviewRegistrations,
  canViewAuditLogs,
  canViewDonationHistory,
} from '../lib/constants';
import { formatCount, formatShortDate } from '../lib/dateFormatter';
import { LanguageSwitch } from '../components/LanguageSwitch';

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    t,
    language,
    navigate,
    showToast,
    activeDonorCount,
    activeMemberCount,
    thisMonthDonationCount,
    activeRequestCount,
    notices,
    donorSubmissions,
    registrationRequests,
  } = useApp();

  const role = currentUser?.accessRole;
  const canHistory = canViewDonationHistory(role);
  const publishedNotices = notices
    .filter((n) => n.status === 'published')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const pendingDonorCount = donorSubmissions.filter((s) => s.status === 'pending').length;
  const pendingRegCount = registrationRequests.filter((r) => r.status === 'pending').length;

  return (
    <div className="flex flex-col min-h-full">
      {/* Crimson Greeting Header */}
      <header className="bg-[#E53935] text-white px-5 lg:px-8 pt-5 pb-7 shadow-sm">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-lg lg:text-xl font-bold truncate">{t('app_name')}</h1>
            <div className="lg:hidden">
              <LanguageSwitch onPrimary />
            </div>
          </div>

          <div className="mt-5">
            <p className="text-sm text-white/80">{t('greeting')}</p>
            <p className="text-2xl lg:text-3xl font-bold mt-0.5 leading-tight">
              {currentUser?.name ?? t('unknown')}
            </p>
            <p className="text-[13px] text-white/85 mt-1">{t('org_location')}</p>
          </div>
        </div>
      </header>

      <main className="w-full max-w-5xl mx-auto px-4 lg:px-8 py-5 lg:py-7 space-y-6">
        {/* Summary section */}
        <section>
          <h2 className="text-lg font-bold text-[#212121] mb-3">{t('dashboard_summary')}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            <StatCard
              title={t('total_donors')}
              value={formatCount(activeDonorCount, language)}
              icon={<Droplet className="w-6 h-6 text-[#E53935]" />}
              colorClass="text-[#E53935]"
              onClick={() => navigate({ name: 'tabs', tab: 'donors' })}
            />
            <StatCard
              title={t('total_members')}
              value={formatCount(activeMemberCount, language)}
              icon={<Users className="w-6 h-6 text-[#1976D2]" />}
              colorClass="text-[#1976D2]"
              onClick={() => navigate({ name: 'member_directory' })}
            />
            <StatCard
              title={t('month_donations')}
              value={canHistory ? formatCount(thisMonthDonationCount, language) : '--'}
              subText={canHistory ? undefined : t('dashboard_restricted')}
              icon={<Heart className="w-6 h-6 text-[#43A047]" />}
              colorClass="text-[#43A047]"
              onClick={() => {
                if (canHistory) {
                  showToast(
                    t('month_donation_count', { count: thisMonthDonationCount }),
                    'info',
                    t('donation_information'),
                  );
                } else {
                  showToast(t('dashboard_restricted'), 'error');
                }
              }}
            />
            <StatCard
              title={t('emergency_requests')}
              value={formatCount(activeRequestCount, language)}
              icon={<AlertTriangle className="w-6 h-6 text-[#FB8C00]" />}
              colorClass="text-[#FB8C00]"
              onClick={() => navigate({ name: 'tabs', tab: 'requests' })}
            />
          </div>
        </section>

        {/* Quick actions */}
        <section>
          <h2 className="text-lg font-bold text-[#212121] mb-3">{t('quick_actions')}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {canCreateDonor(role) ? (
              <ActionButton
                title={t('add_donor')}
                icon={<UserPlus className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'add_donor' })}
              />
            ) : (
              <ActionButton
                title={t('donors')}
                icon={<Droplet className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'tabs', tab: 'donors' })}
              />
            )}

            {canHistory ? (
              <ActionButton
                title={t('donation_history')}
                icon={<History className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'donation_history' })}
              />
            ) : (
              <ActionButton
                title={t('member_directory')}
                icon={<Users className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'member_directory' })}
              />
            )}

            <ActionButton
              title={t('ranklist')}
              icon={<Trophy className="w-5 h-5 text-[#E53935]" />}
              onClick={() => navigate({ name: 'ranklist' })}
            />

            <ActionButton
              title={t('events')}
              icon={<Calendar className="w-5 h-5 text-[#E53935]" />}
              onClick={() => navigate({ name: 'events' })}
            />

            {canReviewRegistrations(role) && (
              <ActionButton
                title={t('pending_registrations')}
                meta={
                  pendingRegCount > 0 ? formatCount(pendingRegCount, language) : undefined
                }
                icon={<UserCheck className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'pending_registrations' })}
              />
            )}

            {canReviewDonors(role) && (
              <ActionButton
                title={t('pending_donor_approvals')}
                meta={
                  pendingDonorCount > 0 ? formatCount(pendingDonorCount, language) : undefined
                }
                icon={<FileCheck2 className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'pending_donor_approvals' })}
              />
            )}

            {canViewAuditLogs(role) && (
              <ActionButton
                title={t('audit_history')}
                icon={<ShieldCheck className="w-5 h-5 text-[#E53935]" />}
                onClick={() => navigate({ name: 'audit_history' })}
              />
            )}
          </div>
        </section>

        {/* Notice board */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-lg font-bold text-[#212121]">{t('notice_board')}</h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'notices' })}
              className="text-sm font-semibold text-[#E53935] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t('view_all')}
            </button>
          </div>

          {publishedNotices.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#BDBDBD] p-5 text-center text-sm text-[#757575]">
              {t('no_notices')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {publishedNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => navigate({ name: 'notice_detail', noticeId: notice.id })}
                  className={`w-full text-left bg-white rounded-xl p-3.5 border transition-colors hover:bg-[#FAFAFA] flex items-start gap-3 cursor-pointer ${
                    notice.important ? 'border-[#E53935]' : 'border-[#BDBDBD]/70'
                  }`}
                >
                  {notice.important && (
                    <Megaphone className="w-5 h-5 text-[#E53935] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#212121]">{notice.title}</p>
                    <p className="text-[13px] text-[#757575] mt-0.5 line-clamp-2">
                      {notice.body}
                    </p>
                    <p className="text-xs text-[#757575] mt-1">
                      {formatShortDate(notice.createdAt, language)}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#757575] shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string;
  subText?: string;
  icon: React.ReactNode;
  colorClass: string;
  onClick: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subText,
  icon,
  colorClass,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="text-left bg-white rounded-xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.05)] border border-black/5 hover:border-[#E53935]/30 transition-all flex flex-col justify-between min-h-[112px] cursor-pointer"
  >
    <div>{icon}</div>
    <div className="mt-3">
      <p className={`text-2xl font-bold leading-none tabular-nums ${colorClass}`}>{value}</p>
      <p className="text-xs text-[#757575] mt-1.5 leading-snug">{title}</p>
      {subText && (
        <p className="text-[10px] text-[#E53935] mt-0.5 truncate" title={subText}>
          {subText}
        </p>
      )}
    </div>
  </button>
);

interface ActionButtonProps {
  title: string;
  icon: React.ReactNode;
  meta?: string;
  onClick: () => void;
}

const ActionButton: React.FC<ActionButtonProps> = ({ title, icon, meta, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-left bg-white rounded-xl p-3.5 border border-[#FFCDD2] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:bg-[#FFCDD2]/15 transition-colors flex items-center gap-2.5 cursor-pointer"
  >
    <div className="p-2 rounded-lg bg-[#FFCDD2] shrink-0">{icon}</div>
    <div className="flex-1 min-w-0">
      <span className="block text-[13px] font-semibold text-[#212121] leading-snug">{title}</span>
      {meta && <span className="text-xs text-[#E53935] font-medium tabular-nums">{meta}</span>}
    </div>
  </button>
);
