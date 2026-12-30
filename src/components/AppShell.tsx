import React from 'react';
import {
  Droplet,
  LayoutDashboard,
  AlertTriangle,
  Users,
  User,
  Award,
  Calendar,
  Megaphone,
  History,
  UserCheck,
  FileCheck2,
  ShieldCheck,
  BookUser,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  canReviewDonors,
  canReviewRegistrations,
  canViewAuditLogs,
  canViewDonationHistory,
} from '../lib/constants';
import { roleLabel } from '../lib/translations';
import { LanguageSwitch } from './LanguageSwitch';
import type { MainTab } from '../types/models';
import crimsonDropArt from '../assets/images/crimson_drop_art_1798487075508.jpg';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { currentUser, route, navigate, t, language } = useApp();
  const activeTab: MainTab | null = route.name === 'tabs' ? route.tab : null;
  const role = currentUser?.accessRole;

  const navTabs: Array<{ id: MainTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t('home'), icon: LayoutDashboard },
    { id: 'donors', label: t('donors'), icon: Droplet },
    { id: 'requests', label: t('requests'), icon: AlertTriangle },
    { id: 'committee', label: t('committee'), icon: Users },
    { id: 'profile', label: t('profile'), icon: User },
  ];

  const secondaryLinks: Array<{
    key: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      key: 'member_directory',
      label: t('member_directory'),
      icon: BookUser,
      active: route.name === 'member_directory',
      onClick: () => navigate({ name: 'member_directory' }),
    },
    {
      key: 'ranklist',
      label: t('ranklist'),
      icon: Award,
      active: route.name === 'ranklist',
      onClick: () => navigate({ name: 'ranklist' }),
    },
    {
      key: 'events',
      label: t('events'),
      icon: Calendar,
      active: route.name === 'events' || route.name === 'event_detail',
      onClick: () => navigate({ name: 'events' }),
    },
    {
      key: 'notices',
      label: t('notices'),
      icon: Megaphone,
      active: route.name === 'notices' || route.name === 'notice_detail',
      onClick: () => navigate({ name: 'notices' }),
    },
    ...(canViewDonationHistory(role)
      ? [
          {
            key: 'donation_history',
            label: t('donation_history'),
            icon: History,
            active: route.name === 'donation_history',
            onClick: () => navigate({ name: 'donation_history' }),
          },
        ]
      : []),
    ...(canReviewDonors(role)
      ? [
          {
            key: 'pending_donor_approvals',
            label: t('pending_donor_approvals'),
            icon: FileCheck2,
            active: route.name === 'pending_donor_approvals',
            onClick: () => navigate({ name: 'pending_donor_approvals' }),
          },
        ]
      : []),
    ...(canReviewRegistrations(role)
      ? [
          {
            key: 'pending_registrations',
            label: t('pending_registrations'),
            icon: UserCheck,
            active: route.name === 'pending_registrations',
            onClick: () => navigate({ name: 'pending_registrations' }),
          },
        ]
      : []),
    ...(canViewAuditLogs(role)
      ? [
          {
            key: 'audit_history',
            label: t('audit_history'),
            icon: ShieldCheck,
            active: route.name === 'audit_history',
            onClick: () => navigate({ name: 'audit_history' }),
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F7F4F3] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 bg-white border-r border-[#181314]/7 sticky top-0 h-screen shrink-0 shadow-[4px_0_24px_-18px_rgba(24,19,20,0.2)]">
        <div className="crimson-hero-bg text-white px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl overflow-hidden ring-2 ring-white/25 shrink-0 shadow-md bg-[#8F111B]">
              <img
                src={crimsonDropArt}
                alt={t('app_name')}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-base leading-tight truncate">{t('app_name')}</p>
              <p className="text-xs text-white/80 truncate mt-0.5">{t('org_location')}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-1">
            {navTabs.map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate({ name: 'tabs', tab: item.id })}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all active:scale-[0.985] whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#FDE8EA] text-[#8F111B] font-bold shadow-[inset_0_0_0_1px_rgba(200,30,43,0.12)]'
                      : 'text-[#181314] hover:bg-[#F7F4F3] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 transition-colors ${
                      isSelected ? 'text-[#C81E2B]' : 'text-[#635B5C]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#181314]/7 pt-4 space-y-1">
            {secondaryLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm transition-all active:scale-[0.985] cursor-pointer ${
                    item.active
                      ? 'bg-[#FDE8EA] text-[#8F111B] font-bold'
                      : 'text-[#635B5C] hover:bg-[#F7F4F3] hover:text-[#181314] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active ? 'text-[#C81E2B]' : 'text-[#635B5C]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-[#181314]/7 p-4 space-y-3 bg-[#F7F4F3]/40">
          {currentUser && (
            <button
              type="button"
              onClick={() => navigate({ name: 'tabs', tab: 'profile' })}
              className="w-full flex items-center gap-3 text-left rounded-xl hover:bg-white p-2 transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full crimson-hero-bg text-white flex items-center justify-center font-bold shrink-0 shadow-sm">
                {currentUser.name.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#181314] truncate">{currentUser.name}</p>
                <p className="text-xs text-[#635B5C] truncate">
                  {roleLabel(language, currentUser.accessRole)}
                </p>
              </div>
            </button>
          )}
          <div className="flex justify-center">
            <LanguageSwitch />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-[76px] lg:pb-0">{children}</div>

      {/* Mobile Frosted Glass Bottom Navigation Bar */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-white/92 backdrop-blur-md border-t border-[#181314]/8 shadow-[0_-6px_24px_-8px_rgba(24,19,20,0.12)]"
      >
        <div className="h-[64px] grid grid-cols-5">
          {navTabs.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate({ name: 'tabs', tab: item.id })}
                className={`mobile-nav-tab flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10.5px] transition-all active:scale-95 cursor-pointer ${
                  isSelected ? 'text-[#C81E2B] font-bold' : 'text-[#635B5C] font-medium'
                }`}
              >
                <span
                  className={`mobile-nav-pill px-3.5 py-1 rounded-full transition-all duration-200 ${
                    isSelected ? 'bg-[#FDE8EA] scale-105' : ''
                  }`}
                >
                  <Icon className="w-[20px] h-[20px]" />
                </span>
                <span className="truncate max-w-full px-1 leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
