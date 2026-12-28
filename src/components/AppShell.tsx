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
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 bg-white border-r border-[#E53935]/10 sticky top-0 h-screen shrink-0">
        <div className="bg-[#E53935] text-white px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Droplet className="w-5 h-5 fill-white text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-base leading-tight truncate">{t('app_name')}</p>
              <p className="text-xs text-white/80 truncate">{t('org_location')}</p>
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
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFCDD2]/60 text-[#B71C1C] font-bold'
                      : 'text-[#212121] hover:bg-[#FAFAFA] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isSelected ? 'text-[#E53935]' : 'text-[#757575]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t border-black/6 pt-4 space-y-1">
            {secondaryLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#FFCDD2]/60 text-[#B71C1C] font-bold'
                      : 'text-[#757575] hover:bg-[#FAFAFA] hover:text-[#212121] font-medium'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active ? 'text-[#E53935]' : 'text-[#757575]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-black/8 p-4 space-y-3">
          {currentUser && (
            <button
              type="button"
              onClick={() => navigate({ name: 'tabs', tab: 'profile' })}
              className="w-full flex items-center gap-3 text-left rounded-xl hover:bg-[#FAFAFA] p-1.5 transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#FFCDD2] text-[#E53935] flex items-center justify-center font-bold shrink-0">
                {currentUser.name.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#212121] truncate">{currentUser.name}</p>
                <p className="text-xs text-[#757575] truncate">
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
      <div className="flex-1 min-w-0 flex flex-col pb-[70px] lg:pb-0">{children}</div>

      {/* Mobile Bottom Navigation Bar (5 exact tabs from MainNavigationScreen) */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[66px] bg-white border-t border-black/10 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] grid grid-cols-5"
      >
        {navTabs.map((item) => {
          const Icon = item.icon;
          const isSelected = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate({ name: 'tabs', tab: item.id })}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors cursor-pointer ${
                isSelected ? 'text-[#E53935] font-semibold' : 'text-[#757575] font-normal'
              }`}
            >
              <span
                className={`px-3 py-0.5 rounded-full transition-colors ${
                  isSelected ? 'bg-[#FFCDD2]/65' : ''
                }`}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
