import React, { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Toast } from './components/Toast';
import { TouchRippleEffect } from './components/TouchRippleEffect';
import { AppProvider, useApp } from './context/AppContext';
import { AddDonorView } from './views/AddDonorView';
import { AuditLogView } from './views/AuditLogView';
import { BloodRequestView } from './views/BloodRequestView';
import { CommitteeView } from './views/CommitteeView';
import { CreateBloodRequestView } from './views/CreateBloodRequestView';
import { DashboardView } from './views/DashboardView';
import { DonationHistoryView } from './views/DonationHistoryView';
import { DonorListView } from './views/DonorListView';
import { EventDetailView, EventsView } from './views/EventsView';
import { LoginView } from './views/LoginView';
import { MemberListView } from './views/MemberListView';
import { NoticeDetailView, NoticesView } from './views/NoticesView';
import { PastCommitteeDetailView, PastCommitteesView } from './views/PastCommitteesView';
import { PendingDonorApprovalsView } from './views/PendingDonorApprovalsView';
import { ProfileView } from './views/ProfileView';
import { RanklistView } from './views/RanklistView';
import { RegistrationReviewView } from './views/RegistrationReviewView';
import { RegistrationView } from './views/RegistrationView';
import { SplashView } from './views/SplashView';
import { UserGuideView } from './views/UserGuideView';

const AppContent: React.FC = () => {
  const { currentUser, firebaseUser, route, authReady } = useApp();
  const [showSplash, setShowSplash] = useState(true);
  const [showRegistration, setShowRegistration] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  if (showSplash || !authReady) {
    return <SplashView />;
  }

  if (!currentUser) {
    const openReg = showRegistration || Boolean(firebaseUser);
    return (
      <>
        {openReg ? (
          <RegistrationView onBack={() => setShowRegistration(false)} />
        ) : (
          <LoginView onOpenRegistration={() => setShowRegistration(true)} />
        )}
        <TouchRippleEffect />
        <OfflineIndicator />
        <Toast />
      </>
    );
  }

  const renderRoute = () => {
    switch (route.name) {
      case 'tabs':
        switch (route.tab) {
          case 'home':
            return <DashboardView />;
          case 'donors':
            return <DonorListView />;
          case 'requests':
            return <BloodRequestView />;
          case 'committee':
            return <CommitteeView />;
          case 'profile':
            return <ProfileView />;
        }
        break;
      case 'add_donor':
        return <AddDonorView editingDonorId={route.editingDonorId} />;
      case 'new_blood_request':
        return <CreateBloodRequestView />;
      case 'donation_history':
        return <DonationHistoryView />;
      case 'member_directory':
        return <MemberListView />;
      case 'ranklist':
        return <RanklistView />;
      case 'events':
        return <EventsView />;
      case 'event_detail':
        return <EventDetailView eventId={route.eventId} />;
      case 'notices':
        return <NoticesView />;
      case 'notice_detail':
        return <NoticeDetailView noticeId={route.noticeId} />;
      case 'pending_registrations':
        return <RegistrationReviewView />;
      case 'pending_donor_approvals':
        return <PendingDonorApprovalsView />;
      case 'audit_history':
        return <AuditLogView />;
      case 'past_committees':
        return <PastCommitteesView />;
      case 'past_committee_detail':
        return <PastCommitteeDetailView termId={route.termId} />;
      case 'user_guide':
        return <UserGuideView initialTab={route.initialTab} />;
    }
  };

  return (
    <>
      <AppShell>{renderRoute()}</AppShell>
      <TouchRippleEffect />
      <OfflineIndicator />
      <Toast />
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
