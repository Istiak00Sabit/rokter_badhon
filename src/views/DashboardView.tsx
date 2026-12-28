import React, { useMemo } from 'react';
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
  ArrowRight,
  Plus,
  Camera,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BLOOD_GROUPS,
  canCreateDonor,
  canReviewDonors,
  canReviewRegistrations,
  canViewAuditLogs,
  canViewDonationHistory,
} from '../lib/constants';
import { formatCount, formatShortDate } from '../lib/dateFormatter';
import { sanitizeImageUrl } from '../lib/urlSecurity';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { BloodDropParticles } from '../components/BloodDropParticles';
import { ImageUrlModal } from '../components/ImageUrlModal';
import { useCountUp } from '../hooks/useCountUp';
import heroBanner from '../assets/images/blood_hero_banner_1798487077233.jpg';

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    t,
    language,
    navigate,
    showToast,
    donors,
    activeDonorCount,
    activeMemberCount,
    thisMonthDonationCount,
    activeRequestCount,
    notices,
    donorSubmissions,
    registrationRequests,
    heroImageUrl,
    canManageMedia,
    updateHeroBanner,
  } = useApp();
  const [heroModalOpen, setHeroModalOpen] = React.useState(false);

  const activeHeroBanner = sanitizeImageUrl(heroImageUrl) ?? heroBanner;

  const role = currentUser?.accessRole;
  const canHistory = canViewDonationHistory(role);

  const animatedDonors = useCountUp(activeDonorCount);
  const animatedMembers = useCountUp(activeMemberCount);
  const animatedDonations = useCountUp(canHistory ? thisMonthDonationCount : 0);
  const animatedRequests = useCountUp(activeRequestCount);

  const publishedNotices = notices
    .filter((n) => n.status === 'published')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const pendingDonorCount = donorSubmissions.filter((s) => s.status === 'pending').length;
  const pendingRegCount = registrationRequests.filter((r) => r.status === 'pending').length;

  const groupDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const group of BLOOD_GROUPS) counts[group] = 0;
    for (const donor of donors) {
      if (donor.active && counts[donor.bloodGroup] !== undefined) {
        counts[donor.bloodGroup] += 1;
      }
    }
    const maxCount = Math.max(1, ...Object.values(counts));
    return BLOOD_GROUPS.map((group) => ({
      group,
      count: counts[group],
      pct: Math.round((counts[group] / maxCount) * 100),
    }));
  }, [donors]);

  return (
    <div className="flex flex-col min-h-full">
      {/* Signature Hero Header */}
      <header className="relative crimson-hero-bg text-white pt-safe overflow-hidden shadow-[0_12px_32px_-16px_rgba(117,14,23,0.65)]">
        {/* Editable documentary photo blend */}
        <img
          src={activeHeroBanner}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-24 mix-blend-luminosity pointer-events-none transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#750E17]/92 via-[#9E1420]/75 to-[#C81E2B]/50 pointer-events-none"
        />
        <BloodDropParticles />

        <div className="relative z-10 max-w-6xl mx-auto px-5 lg:px-8 pt-5 pb-9 lg:pb-11">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-white/90 tracking-tight truncate">
              {t('app_name')} · {t('org_location')}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              {canManageMedia && (
                <button
                  type="button"
                  onClick={() => setHeroModalOpen(true)}
                  className="h-8 px-3 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap cursor-pointer"
                  title={language === 'bn' ? 'হোম ব্যানার ছবি পরিবর্তন করুন' : 'Change homepage banner image'}
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">
                    {language === 'bn' ? 'ব্যানার ছবি' : 'Hero Image'}
                  </span>
                </button>
              )}
              <div className="lg:hidden">
                <LanguageSwitch onPrimary />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col md:flex-row md:items-end md:justify-between gap-5 animate-fade-up">
            <div className="min-w-0">
              <p className="text-sm text-white/80 font-medium">{t('greeting')}</p>
              <h1 className="text-[28px] sm:text-3xl lg:text-[38px] font-extrabold mt-0.5 leading-[1.15] tracking-tight truncate">
                {currentUser?.name ?? t('unknown')}
              </h1>
              <p className="text-sm text-white/85 mt-1.5 max-w-xl leading-relaxed">
                {t('tagline')}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => navigate({ name: 'new_blood_request' })}
                className="blood-hover-btn h-11 px-4 sm:px-5 rounded-xl bg-white text-[#9E1420] hover:bg-[#FDE8EA] font-bold text-sm inline-flex items-center gap-2 shadow-[0_8px_20px_-6px_rgba(32,0,4,0.4)] transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{t('new_request')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Animated lifeline wave along hero lower edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 32"
          fill="none"
          preserveAspectRatio="none"
          className="relative z-10 w-full h-5 block opacity-45"
        >
          <path
            d="M0 18 H460 L482 18 L496 6 L512 29 L528 3 L544 25 L558 18 H1200"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-lifeline"
          />
        </svg>
      </header>

      <main className="w-full max-w-6xl mx-auto px-4 lg:px-8 py-6 lg:py-8 space-y-7">
        {/* Live Summary KPI Strip */}
        <section className="animate-fade-up-delay-1">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-lg font-bold text-[#181314] tracking-tight">
              {t('dashboard_summary')}
            </h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 lg:gap-4">
            <StatCard
              title={t('total_donors')}
              value={formatCount(animatedDonors, language)}
              icon={<Droplet className="w-5 h-5 text-[#C81E2B]" />}
              iconBg="bg-[#FDE8EA]"
              colorClass="text-[#C81E2B]"
              onClick={() => navigate({ name: 'tabs', tab: 'donors' })}
            />
            <StatCard
              title={t('total_members')}
              value={formatCount(animatedMembers, language)}
              icon={<Users className="w-5 h-5 text-[#1D4ED8]" />}
              iconBg="bg-[#EFF6FF]"
              colorClass="text-[#1D4ED8]"
              onClick={() => navigate({ name: 'member_directory' })}
            />
            <StatCard
              title={t('month_donations')}
              value={canHistory ? formatCount(animatedDonations, language) : '--'}
              subText={canHistory ? undefined : t('dashboard_restricted')}
              icon={<Heart className="w-5 h-5 text-[#15803D]" />}
              iconBg="bg-[#F0FDF4]"
              colorClass="text-[#15803D]"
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
              value={formatCount(animatedRequests, language)}
              icon={<AlertTriangle className="w-5 h-5 text-[#C2410C]" />}
              iconBg="bg-[#FFF7ED]"
              colorClass="text-[#C2410C]"
              onClick={() => navigate({ name: 'tabs', tab: 'requests' })}
            />
          </div>
        </section>

        {/* Two-column balanced content on desktop: Quick Actions + Blood Availability */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-fade-up-delay-2">
          {/* Quick actions */}
          <section className="lg:col-span-7 flex flex-col">
            <h2 className="text-lg font-bold text-[#181314] tracking-tight mb-3.5">
              {t('quick_actions')}
            </h2>
            <div className="grid grid-cols-2 gap-3 flex-1 content-start">
              {canCreateDonor(role) ? (
                <ActionButton
                  title={t('add_donor')}
                  icon={<UserPlus className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'add_donor' })}
                />
              ) : (
                <ActionButton
                  title={t('donors')}
                  icon={<Droplet className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'tabs', tab: 'donors' })}
                />
              )}

              {canHistory ? (
                <ActionButton
                  title={t('donation_history')}
                  icon={<History className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'donation_history' })}
                />
              ) : (
                <ActionButton
                  title={t('member_directory')}
                  icon={<Users className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'member_directory' })}
                />
              )}

              <ActionButton
                title={t('ranklist')}
                icon={<Trophy className="w-5 h-5 text-[#C81E2B]" />}
                onClick={() => navigate({ name: 'ranklist' })}
              />

              <ActionButton
                title={t('events')}
                icon={<Calendar className="w-5 h-5 text-[#C81E2B]" />}
                onClick={() => navigate({ name: 'events' })}
              />

              {canReviewRegistrations(role) && (
                <ActionButton
                  title={t('pending_registrations')}
                  meta={
                    pendingRegCount > 0 ? formatCount(pendingRegCount, language) : undefined
                  }
                  icon={<UserCheck className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'pending_registrations' })}
                />
              )}

              {canReviewDonors(role) && (
                <ActionButton
                  title={t('pending_donor_approvals')}
                  meta={
                    pendingDonorCount > 0 ? formatCount(pendingDonorCount, language) : undefined
                  }
                  icon={<FileCheck2 className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'pending_donor_approvals' })}
                />
              )}

              {canViewAuditLogs(role) && (
                <ActionButton
                  title={t('audit_history')}
                  icon={<ShieldCheck className="w-5 h-5 text-[#C81E2B]" />}
                  onClick={() => navigate({ name: 'audit_history' })}
                />
              )}
            </div>
          </section>

          {/* Live Blood Group Availability Snapshot */}
          <section className="lg:col-span-5 flex flex-col">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-lg font-bold text-[#181314] tracking-tight">
                {language === 'bn' ? 'রক্তের গ্রুপ অনুযায়ী রক্তদাতা' : 'Donors by Blood Group'}
              </h2>
              <button
                type="button"
                onClick={() => navigate({ name: 'tabs', tab: 'donors' })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C81E2B] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>{t('view_all')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="surface-card rounded-[20px] border border-[#181314]/5 p-4 sm:p-5 flex-1 flex flex-col justify-between">
              <div className="grid grid-cols-2 gap-x-5 gap-y-3">
                {groupDistribution.map((item) => (
                  <button
                    key={item.group}
                    type="button"
                    onClick={() => navigate({ name: 'tabs', tab: 'donors' })}
                    className="group text-left cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-[#181314] group-hover:text-[#C81E2B] transition-colors">
                        {item.group}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#635B5C]">
                        {formatCount(item.count, language)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F7F4F3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C81E2B] to-[#E53935] transition-all duration-500"
                        style={{ width: `${item.count > 0 ? Math.max(12, item.pct) : 0}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#635B5C] mt-4 pt-3 border-t border-[#181314]/6">
                {language === 'bn'
                  ? 'যেকোনো গ্রুপে ট্যাপ করে রক্তদাতাদের তালিকা দেখুন।'
                  : 'Tap any blood group to browse active donors.'}
              </p>
            </div>
          </section>
        </div>

        {/* Notice Board */}
        <section className="animate-fade-up-delay-3">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-lg font-bold text-[#181314] tracking-tight">
              {t('notice_board')}
            </h2>
            <button
              type="button"
              onClick={() => navigate({ name: 'notices' })}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#C81E2B] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>{t('view_all')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {publishedNotices.length === 0 ? (
            <div className="surface-card rounded-[20px] border border-[#181314]/6 p-6 text-center text-sm text-[#635B5C]">
              {t('no_notices')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {publishedNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => navigate({ name: 'notice_detail', noticeId: notice.id })}
                  className={`w-full text-left surface-card-interactive rounded-[18px] p-4 border flex items-start gap-3.5 cursor-pointer ${
                    notice.important ? 'border-[#C81E2B]/35' : 'border-[#181314]/6'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      notice.important ? 'bg-[#FDE8EA] text-[#C81E2B]' : 'bg-[#F7F4F3] text-[#635B5C]'
                    }`}
                  >
                    <Megaphone className="w-4.5 h-4.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#635B5C] mb-1">
                      {notice.important && (
                        <>
                          <span className="font-semibold text-[#C81E2B]">
                            {language === 'bn' ? 'জরুরি' : 'Important'}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{formatShortDate(notice.createdAt, language)}</span>
                    </div>
                    <p className="text-sm font-bold text-[#181314] leading-snug">{notice.title}</p>
                    <p className="text-[13px] text-[#635B5C] mt-1 line-clamp-2 leading-relaxed">
                      {notice.body}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#635B5C] shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      <ImageUrlModal
        open={heroModalOpen}
        title={language === 'bn' ? 'হোম পেজের ব্যানার ছবি নির্বাচন' : 'Homepage Hero Banner Image'}
        initialUrl={heroImageUrl}
        allowRemove={Boolean(heroImageUrl)}
        onClose={() => setHeroModalOpen(false)}
        onSave={async (url) => {
          const res = await updateHeroBanner(url);
          if (res.ok) {
            showToast(
              url
                ? language === 'bn'
                  ? 'হোম ব্যানার ছবি হালনাগাদ হয়েছে।'
                  : 'Homepage banner image updated.'
                : language === 'bn'
                  ? 'ডিফল্ট ব্যানার ছবি পুনরুদ্ধার হয়েছে।'
                  : 'Restored default banner image.',
              'success',
            );
          }
          return res;
        }}
      />
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string;
  subText?: string;
  icon: React.ReactNode;
  iconBg: string;
  colorClass: string;
  onClick: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subText,
  icon,
  iconBg,
  colorClass,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group text-left surface-card-interactive rounded-[20px] p-4 sm:p-5 border border-[#181314]/5 hover:border-[#C81E2B]/25 flex flex-col justify-between min-h-[126px] cursor-pointer"
  >
    <div
      className={`drop-hover-icon w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
    >
      {icon}
    </div>
    <div className="mt-4">
      <p className={`text-[28px] font-extrabold leading-none tracking-tight tabular-nums ${colorClass}`}>
        {value}
      </p>
      <p className="text-xs sm:text-[13px] font-medium text-[#635B5C] mt-2 leading-snug">
        {title}
      </p>
      {subText && (
        <p className="text-[11px] text-[#C81E2B] mt-0.5 truncate" title={subText}>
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
    className="group text-left surface-card-interactive rounded-[18px] p-4 border border-[#181314]/6 hover:border-[#C81E2B]/30 flex items-center gap-3 min-h-[68px] cursor-pointer"
  >
    <div className="drop-hover-icon w-10 h-10 rounded-xl bg-[#FDE8EA] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <span className="block text-[13.5px] font-bold text-[#181314] group-hover:text-[#8F111B] transition-colors leading-snug">
        {title}
      </span>
      {meta && (
        <span className="block text-xs text-[#C81E2B] font-semibold tabular-nums mt-0.5">
          {meta}
        </span>
      )}
    </div>
    <ChevronRight className="w-4 h-4 text-[#635B5C]/70 group-hover:text-[#C81E2B] group-hover:translate-x-0.5 transition-all shrink-0" />
  </button>
);
