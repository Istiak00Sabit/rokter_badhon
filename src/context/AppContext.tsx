import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEMO_USERS,
  INITIAL_ASSIGNMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLOOD_REQUESTS,
  INITIAL_COMMITTEE_MEDIA,
  INITIAL_DONATIONS,
  INITIAL_DONOR_SUBMISSIONS,
  INITIAL_DONORS,
  INITIAL_EVENT_MEDIA,
  INITIAL_EVENTS,
  INITIAL_NOTICES,
  INITIAL_REGISTRATION_REQUESTS,
  INITIAL_TERMS,
  buildInitialDirectory,
} from '../data/seedData';
import {
  canCreateDonor,
  canEditDonor,
  canReviewDonors,
  canViewDonationHistory,
} from '../lib/constants';
import { isValidDonorPhone, isValidEmail, tryNormalizePhone } from '../lib/authIdentity';
import { translate } from '../lib/translations';
import type {
  AuditLogModel,
  BloodRequestModel,
  CommitteeAssignmentModel,
  CommitteeMediaModel,
  CommitteeMemberModel,
  CommitteeRoster,
  CommitteeTermModel,
  DonationModel,
  DonorModel,
  DonorPayload,
  DonorSubmissionModel,
  EventMediaModel,
  EventModel,
  LanguageCode,
  NoticeModel,
  RegistrationRequestModel,
  ScreenRoute,
  UserDirectoryModel,
  UserModel,
} from '../types/models';

const STORAGE_KEY = 'rokter_badhon_state_v1';

interface PersistedState {
  language: LanguageCode;
  currentUserId: string | null;
  users: UserModel[];
  directory: UserDirectoryModel[];
  donors: DonorModel[];
  donorSubmissions: DonorSubmissionModel[];
  bloodRequests: BloodRequestModel[];
  donations: DonationModel[];
  events: EventModel[];
  eventMedia: EventMediaModel[];
  notices: NoticeModel[];
  committeeTerms: CommitteeTermModel[];
  committeeAssignments: CommitteeAssignmentModel[];
  committeeMedia: CommitteeMediaModel[];
  registrationRequests: RegistrationRequestModel[];
  auditLogs: AuditLogModel[];
}

function createInitialState(): PersistedState {
  return {
    language: 'bn',
    currentUserId: null,
    users: DEMO_USERS,
    directory: buildInitialDirectory(),
    donors: INITIAL_DONORS,
    donorSubmissions: INITIAL_DONOR_SUBMISSIONS,
    bloodRequests: INITIAL_BLOOD_REQUESTS,
    donations: INITIAL_DONATIONS,
    events: INITIAL_EVENTS,
    eventMedia: INITIAL_EVENT_MEDIA,
    notices: INITIAL_NOTICES,
    committeeTerms: INITIAL_TERMS,
    committeeAssignments: INITIAL_ASSIGNMENTS,
    committeeMedia: INITIAL_COMMITTEE_MEDIA,
    registrationRequests: INITIAL_REGISTRATION_REQUESTS,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      language: parsed.language === 'en' ? 'en' : 'bn',
    };
  } catch {
    return createInitialState();
  }
}

export interface ToastMessage {
  id: number;
  title?: string;
  message: string;
  variant: 'info' | 'success' | 'error';
}

interface DonorInputForm {
  name: string;
  phone: string;
  bloodGroup: string;
  gender: string;
  village: string;
  union: string;
  profession: string;
}

interface BloodRequestInputForm {
  bloodGroup: string;
  patientName: string | null;
  hospital: string;
  location: string;
  contactName: string;
  contactPhone: string;
  requiredAt: string | null;
}

interface ProfileUpdateForm {
  name: string;
  email: string | null;
  bloodGroup: string | null;
  profession: string | null;
  address: string | null;
  preferredLanguage: string | null;
}

interface RegistrationInputForm {
  name: string;
  phone: string;
  email: string | null;
  bloodGroup: string | null;
  profession: string | null;
  address: string | null;
  union: string;
  village: string;
}

interface AppContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  currentUser: UserModel | null;
  demoUsers: UserModel[];
  login: (identifier: string, password: string) => { ok: boolean; errorKey?: string };
  loginAsUser: (userId: string) => void;
  logout: () => void;
  submitRegistration: (input: RegistrationInputForm) => { ok: boolean; errorKey?: string; request?: RegistrationRequestModel };
  findRegistrationByPhone: (phone: string) => RegistrationRequestModel | null;
  route: ScreenRoute;
  canGoBack: boolean;
  navigate: (next: ScreenRoute) => void;
  replaceRoute: (next: ScreenRoute) => void;
  goBack: () => void;
  donors: DonorModel[];
  donorSubmissions: DonorSubmissionModel[];
  bloodRequests: BloodRequestModel[];
  donations: DonationModel[];
  events: EventModel[];
  eventMedia: EventMediaModel[];
  notices: NoticeModel[];
  directory: UserDirectoryModel[];
  registrationRequests: RegistrationRequestModel[];
  auditLogs: AuditLogModel[];
  committeeTerms: CommitteeTermModel[];
  getCommitteeRoster: (termId: string) => CommitteeRoster | null;
  submitDonor: (input: DonorInputForm) => { ok: boolean; messageKey: string; isError?: boolean };
  updateDonor: (donorId: string, input: DonorInputForm) => { ok: boolean; messageKey: string; isError?: boolean };
  approveDonorSubmission: (submissionId: string) => { ok: boolean; messageKey: string; isError?: boolean };
  rejectDonorSubmission: (submissionId: string, reason: string) => { ok: boolean; messageKey: string; isError?: boolean };
  createBloodRequest: (input: BloodRequestInputForm) => { ok: boolean; messageKey: string; isError?: boolean };
  updateOwnProfile: (input: ProfileUpdateForm) => { ok: boolean; messageKey: string; isError?: boolean };
  showToast: (message: string, variant?: 'info' | 'success' | 'error', title?: string) => void;
  toast: ToastMessage | null;
  dismissToast: () => void;
  thisMonthDonationCount: number;
  activeRequestCount: number;
  activeDonorCount: number;
  activeMemberCount: number;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadState);
  const [history, setHistory] = useState<ScreenRoute[]>([{ name: 'tabs', tab: 'home' }]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);

  const showToast = useCallback(
    (message: string, variant: 'info' | 'success' | 'error' = 'info', title?: string) => {
      const id = Date.now();
      setToast({ id, message, variant, title });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 3200);
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translate(state.language, key, params),
    [state.language],
  );

  const setLanguage = useCallback((lang: LanguageCode) => {
    setState((prev) => ({ ...prev, language: lang }));
  }, []);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === state.currentUserId && u.active && u.loginEnabled) ?? null,
    [state.users, state.currentUserId],
  );

  const route = history[history.length - 1];
  const canGoBack = history.length > 1;

  const navigate = useCallback((next: ScreenRoute) => {
    setHistory((prev) => {
      if (next.name === 'tabs') {
        return [next];
      }
      return [...prev, next];
    });
  }, []);

  const replaceRoute = useCallback((next: ScreenRoute) => {
    setHistory([next]);
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const login = useCallback(
    (identifier: string, password: string): { ok: boolean; errorKey?: string } => {
      const trimmed = identifier.trim();
      if (!trimmed || !password) {
        return { ok: false, errorKey: 'phone_password_required' };
      }
      if (password.length < 6) {
        return { ok: false, errorKey: 'password_min_length' };
      }

      const normalizedPhone = tryNormalizePhone(trimmed);
      const user = state.users.find((u) => {
        if (normalizedPhone && u.phone === normalizedPhone) return true;
        if (u.email && u.email.toLowerCase() === trimmed.toLowerCase()) return true;
        return false;
      });

      if (!user) {
        const pendingReg = normalizedPhone
          ? state.registrationRequests.find((r) => r.phone === normalizedPhone)
          : state.registrationRequests.find(
              (r) => r.email?.toLowerCase() === trimmed.toLowerCase(),
            );
        if (pendingReg?.status === 'pending') {
          return { ok: false, errorKey: 'registration_login_pending' };
        }
        if (pendingReg?.status === 'rejected') {
          return { ok: false, errorKey: 'registration_login_rejected' };
        }
        return { ok: false, errorKey: 'auth_invalid_credential' };
      }

      setState((prev) => ({
        ...prev,
        currentUserId: user.id,
      }));
      setHistory([{ name: 'tabs', tab: 'home' }]);
      return { ok: true };
    },
    [state.users, state.registrationRequests],
  );

  const loginAsUser = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      currentUserId: userId,
    }));
    setHistory([{ name: 'tabs', tab: 'home' }]);
  }, []);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    setHistory([{ name: 'tabs', tab: 'home' }]);
  }, []);

  const submitRegistration = useCallback(
    (input: RegistrationInputForm) => {
      const phone = tryNormalizePhone(input.phone);
      if (!input.name.trim() || !phone || !input.union || !input.village) {
        return { ok: false, errorKey: 'registration_invalid' };
      }
      if (input.email && !isValidEmail(input.email)) {
        return { ok: false, errorKey: 'registration_invalid' };
      }
      const newReq: RegistrationRequestModel = {
        authUid: `uid-reg-${Date.now()}`,
        name: input.name.trim(),
        phone,
        email: input.email?.trim() || null,
        bloodGroup: input.bloodGroup || null,
        profession: input.profession?.trim() || null,
        address: input.address?.trim() || null,
        union: input.union,
        village: input.village,
        status: 'pending',
        requestedAt: new Date().toISOString(),
        approvedBy: null,
        approvedAt: null,
        rejectedBy: null,
        rejectedAt: null,
        linkedUserId: null,
      };
      setState((prev) => ({
        ...prev,
        registrationRequests: [newReq, ...prev.registrationRequests],
      }));
      return { ok: true, request: newReq };
    },
    [],
  );

  const findRegistrationByPhone = useCallback(
    (phoneInput: string) => {
      const phone = tryNormalizePhone(phoneInput);
      if (!phone) return null;
      return state.registrationRequests.find((r) => r.phone === phone) ?? null;
    },
    [state.registrationRequests],
  );

  const getCommitteeRoster = useCallback(
    (termId: string): CommitteeRoster | null => {
      const term = state.committeeTerms.find((item) => item.id === termId);
      if (!term) return null;
      const assignments = state.committeeAssignments.filter(
        (a) => a.termId === termId && (!term.active || a.active),
      );
      const dirMap = new Map(
        state.directory.filter((d) => d.active).map((d) => [d.id, d]),
      );
      const members: CommitteeMemberModel[] = assignments
        .map((assignment) => ({
          assignment,
          directory: dirMap.get(assignment.userId) ?? null,
        }))
        .sort((left, right) => {
          const serialRe = /^2025-2027-([0-9]{3})$/;
          const lm = serialRe.exec(left.assignment.id);
          const rm = serialRe.exec(right.assignment.id);
          if (lm && rm) return Number(lm[1]) - Number(rm[1]);
          if (lm) return -1;
          if (rm) return 1;
          return left.assignment.position.localeCompare(right.assignment.position);
        });
      const gallery = state.committeeMedia
        .filter((m) => m.termId === termId && m.active)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      return {
        term,
        members,
        gallery,
        isBundledPreview: term.id === '2025-2027',
      };
    },
    [state.committeeTerms, state.committeeAssignments, state.directory, state.committeeMedia],
  );

  const submitDonor = useCallback(
    (input: DonorInputForm) => {
      if (!currentUser || !canCreateDonor(currentUser.accessRole)) {
        return { ok: false, messageKey: 'permission_denied', isError: true };
      }
      const phone = tryNormalizePhone(input.phone);
      if (!input.name.trim() || !phone || !isValidDonorPhone(phone) || !input.bloodGroup) {
        return { ok: false, messageKey: 'invalid_input', isError: true };
      }
      const payload: DonorPayload = {
        name: input.name.trim(),
        phone,
        bloodGroup: input.bloodGroup,
        gender: input.gender || null,
        photoUrl: null,
        village: input.village.trim() || null,
        union: input.union.trim() || null,
        upazila: 'ঘাটাইল',
        district: 'টাঙ্গাইল',
        profession: input.profession.trim() || null,
      };
      const assignment = state.committeeAssignments.find(
        (a) => a.userId === currentUser.id && a.active,
      );
      const submission: DonorSubmissionModel = {
        id: `sub-${Date.now()}`,
        donor: payload,
        committeeAssignmentId: currentUser.accessRole === 'developer_admin' ? null : (assignment?.id ?? null),
        submittedBy: currentUser.id,
        submittedAt: new Date().toISOString(),
        status: 'pending',
        approvedBy: null,
        approvedAt: null,
        rejectedBy: null,
        rejectedAt: null,
        rejectionReason: null,
        donorId: null,
      };
      setState((prev) => ({
        ...prev,
        donorSubmissions: [submission, ...prev.donorSubmissions],
      }));
      return { ok: true, messageKey: 'donor_submitted' };
    },
    [currentUser, state.committeeAssignments],
  );

  const updateDonor = useCallback(
    (donorId: string, input: DonorInputForm) => {
      if (!currentUser || !canEditDonor(currentUser.accessRole)) {
        return { ok: false, messageKey: 'permission_denied', isError: true };
      }
      const existing = state.donors.find((d) => d.id === donorId);
      if (!existing) {
        return { ok: false, messageKey: 'operation_failed', isError: true };
      }
      if (!input.name.trim() || !input.bloodGroup) {
        return { ok: false, messageKey: 'invalid_input', isError: true };
      }
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        donors: prev.donors.map((d) =>
          d.id === donorId
            ? {
                ...d,
                name: input.name.trim(),
                bloodGroup: input.bloodGroup,
                gender: input.gender || null,
                village: input.village.trim() || null,
                union: input.union.trim() || null,
                profession: input.profession.trim() || null,
                updatedAt: nowIso,
                updatedBy: currentUser.id,
              }
            : d,
        ),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            action: 'donor.update',
            actorUserId: currentUser.id,
            actorAuthUid: `uid-${currentUser.id}`,
            targetPath: `donors/${donorId}`,
            occurredAt: nowIso,
            operationId: `op-${Date.now()}`,
            outcome: 'success',
            changes: { blood_group: input.bloodGroup, name: input.name.trim() },
            reason: 'Profile fields updated',
          },
          ...prev.auditLogs,
        ],
      }));
      return { ok: true, messageKey: 'donor_updated' };
    },
    [currentUser, state.donors],
  );

  const approveDonorSubmission = useCallback(
    (submissionId: string) => {
      if (!currentUser || !canReviewDonors(currentUser.accessRole)) {
        return { ok: false, messageKey: 'permission_denied', isError: true };
      }
      const submission = state.donorSubmissions.find((s) => s.id === submissionId);
      if (!submission || submission.status !== 'pending') {
        return { ok: false, messageKey: 'operation_failed', isError: true };
      }
      const duplicate = state.donors.some(
        (d) => d.active && d.phone === submission.donor.phone,
      );
      if (duplicate) {
        return { ok: false, messageKey: 'duplicate_donor', isError: true };
      }
      const nowIso = new Date().toISOString();
      const newDonorId = `donor-${Date.now()}`;
      const newDonor: DonorModel = {
        id: newDonorId,
        name: submission.donor.name,
        phone: submission.donor.phone,
        bloodGroup: submission.donor.bloodGroup,
        gender: submission.donor.gender,
        photoUrl: submission.donor.photoUrl,
        village: submission.donor.village,
        union: submission.donor.union,
        upazila: submission.donor.upazila,
        district: submission.donor.district,
        profession: submission.donor.profession,
        linkedUserId: null,
        active: true,
        lastDonatedAt: null,
        totalDonations: 0,
        createdAt: nowIso,
        createdBy: submission.submittedBy,
        updatedAt: nowIso,
        updatedBy: currentUser.id,
      };
      setState((prev) => ({
        ...prev,
        donors: [newDonor, ...prev.donors],
        donorSubmissions: prev.donorSubmissions.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: 'approved',
                approvedBy: currentUser.id,
                approvedAt: nowIso,
                donorId: newDonorId,
              }
            : s,
        ),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            action: 'donor.approve',
            actorUserId: currentUser.id,
            actorAuthUid: `uid-${currentUser.id}`,
            targetPath: `donors/${newDonorId}`,
            occurredAt: nowIso,
            operationId: `op-${Date.now()}`,
            outcome: 'success',
            changes: { phone: submission.donor.phone, submission_id: submissionId },
            reason: 'Approved from pending donor queue',
          },
          ...prev.auditLogs,
        ],
      }));
      return { ok: true, messageKey: 'review_saved' };
    },
    [currentUser, state.donorSubmissions, state.donors],
  );

  const rejectDonorSubmission = useCallback(
    (submissionId: string, reason: string) => {
      if (!currentUser || !canReviewDonors(currentUser.accessRole)) {
        return { ok: false, messageKey: 'permission_denied', isError: true };
      }
      const trimmed = reason.trim();
      if (!trimmed) {
        return { ok: false, messageKey: 'invalid_input', isError: true };
      }
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        donorSubmissions: prev.donorSubmissions.map((s) =>
          s.id === submissionId
            ? {
                ...s,
                status: 'rejected',
                rejectedBy: currentUser.id,
                rejectedAt: nowIso,
                rejectionReason: trimmed,
              }
            : s,
        ),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            action: 'donor.reject',
            actorUserId: currentUser.id,
            actorAuthUid: `uid-${currentUser.id}`,
            targetPath: `donor_submissions/${submissionId}`,
            occurredAt: nowIso,
            operationId: `op-${Date.now()}`,
            outcome: 'success',
            changes: { status: 'rejected' },
            reason: trimmed,
          },
          ...prev.auditLogs,
        ],
      }));
      return { ok: true, messageKey: 'review_saved' };
    },
    [currentUser],
  );

  const createBloodRequest = useCallback(
    (input: BloodRequestInputForm) => {
      if (!currentUser) {
        return { ok: false, messageKey: 'permission_denied', isError: true };
      }
      if (
        !input.bloodGroup ||
        !input.hospital.trim() ||
        !input.location.trim() ||
        !input.contactName.trim() ||
        !input.contactPhone.trim()
      ) {
        return { ok: false, messageKey: 'invalid_input', isError: true };
      }
      const newReq: BloodRequestModel = {
        id: `req-${Date.now()}`,
        bloodGroup: input.bloodGroup,
        patientName: input.patientName?.trim() || null,
        hospital: input.hospital.trim(),
        location: input.location.trim(),
        contactName: input.contactName.trim(),
        contactPhone: input.contactPhone.trim(),
        requiredAt: input.requiredAt,
        status: 'active',
        createdBy: currentUser.id,
        createdAt: new Date().toISOString(),
        fulfilledBy: null,
        fulfilledAt: null,
      };
      setState((prev) => ({
        ...prev,
        bloodRequests: [newReq, ...prev.bloodRequests],
      }));
      return { ok: true, messageKey: 'request_created' };
    },
    [currentUser],
  );

  const updateOwnProfile = useCallback(
    (input: ProfileUpdateForm) => {
      if (!currentUser) {
        return { ok: false, messageKey: 'permission_denied', isError: true };
      }
      if (!input.name.trim()) {
        return { ok: false, messageKey: 'invalid_input', isError: true };
      }
      const nowIso = new Date().toISOString();
      const updatedUser: UserModel = {
        ...currentUser,
        name: input.name.trim(),
        email: input.email?.trim() || null,
        bloodGroup: input.bloodGroup?.trim() || null,
        profession: input.profession?.trim() || null,
        address: input.address?.trim() || null,
        preferredLanguage: input.preferredLanguage?.trim() || currentUser.preferredLanguage,
        updatedAt: nowIso,
        updatedBy: currentUser.id,
      };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? updatedUser : u)),
        directory: prev.directory.map((d) =>
          d.id === currentUser.id
            ? {
                ...d,
                name: updatedUser.name,
                bloodGroup: updatedUser.bloodGroup,
                profession: updatedUser.profession,
              }
            : d,
        ),
      }));
      return { ok: true, messageKey: 'profile_updated' };
    },
    [currentUser],
  );

  const thisMonthDonationCount = useMemo(() => {
    if (!currentUser || !canViewDonationHistory(currentUser.accessRole)) {
      return 0;
    }
    const nowDate = new Date();
    return state.donations.filter((d) => {
      const dt = new Date(d.donationDate);
      return dt.getMonth() === nowDate.getMonth() && dt.getFullYear() === nowDate.getFullYear();
    }).length;
  }, [state.donations, currentUser]);

  const activeDonorCount = useMemo(
    () => state.donors.filter((d) => d.active).length,
    [state.donors],
  );

  const activeMemberCount = useMemo(
    () => state.directory.filter((d) => d.active).length,
    [state.directory],
  );

  const activeRequestCount = useMemo(
    () => state.bloodRequests.filter((r) => r.status === 'active').length,
    [state.bloodRequests],
  );

  const value: AppContextValue = {
    language: state.language,
    setLanguage,
    t,
    currentUser,
    demoUsers: state.users,
    login,
    loginAsUser,
    logout,
    submitRegistration,
    findRegistrationByPhone,
    route,
    canGoBack,
    navigate,
    replaceRoute,
    goBack,
    donors: state.donors,
    donorSubmissions: state.donorSubmissions,
    bloodRequests: state.bloodRequests,
    donations: state.donations,
    events: state.events,
    eventMedia: state.eventMedia,
    notices: state.notices,
    directory: state.directory,
    registrationRequests: state.registrationRequests,
    auditLogs: state.auditLogs,
    committeeTerms: state.committeeTerms,
    getCommitteeRoster,
    submitDonor,
    updateDonor,
    approveDonorSubmission,
    rejectDonorSubmission,
    createBloodRequest,
    updateOwnProfile,
    showToast,
    toast,
    dismissToast,
    thisMonthDonationCount,
    activeRequestCount,
    activeDonorCount,
    activeMemberCount,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
