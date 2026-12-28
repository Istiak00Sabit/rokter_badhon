import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  isBootstrappedAdminUser,
  loadRemoteDataset,
  remoteAddCommitteeMedia,
  remoteAddEventMedia,
  remoteApproveDonorSubmission,
  remoteCreateBloodRequest,
  remoteRejectDonorSubmission,
  remoteSubmitDonor,
  remoteUpdateCommitteeGroupPhoto,
  remoteUpdateDonor,
  remoteUpdateEventCoverPhoto,
  remoteUpdateHeroBanner,
  remoteUpdateOwnProfile,
  resolveAdmittedSession,
  seedInitialFirestoreData,
} from '../lib/firestoreData';
import { sanitizeImageUrl } from '../lib/urlSecurity';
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
  heroImageUrl: string | null;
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
    heroImageUrl: null,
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
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  isFirebaseMode: boolean;
  isBootstrappedAdmin: boolean;
  isSyncingFirestore: boolean;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  seedFirestore: () => Promise<{ ok: boolean; error?: string }>;
  refreshFromFirestore: () => Promise<void>;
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
  canManageMedia: boolean;
  updateCommitteeGroupPhoto: (termId: string, url: string | null) => Promise<{ ok: boolean; error?: string }>;
  addCommitteeMedia: (termId: string, url: string, caption: string | null) => Promise<{ ok: boolean; error?: string }>;
  updateEventCoverPhoto: (eventId: string, url: string | null) => Promise<{ ok: boolean; error?: string }>;
  addEventMedia: (eventId: string, url: string, caption: string | null) => Promise<{ ok: boolean; error?: string }>;
  heroImageUrl: string | null;
  updateHeroBanner: (url: string | null) => Promise<{ ok: boolean; error?: string }>;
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
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [remoteUser, setRemoteUser] = useState<UserModel | null>(null);
  const [isFirebaseMode, setIsFirebaseMode] = useState(false);
  const [isSyncingFirestore, setIsSyncingFirestore] = useState(false);

  useEffect(() => {
    if (isFirebaseMode) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [state, isFirebaseMode]);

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

  const syncRemoteData = useCallback(async (role: UserModel['accessRole']) => {
    setIsSyncingFirestore(true);
    try {
      const remote = await loadRemoteDataset(role);
      setState((prev) => ({
        ...prev,
        donors: remote.donors,
        donorSubmissions: remote.donorSubmissions,
        bloodRequests: remote.bloodRequests,
        donations: remote.donations,
        events: remote.events,
        eventMedia: remote.eventMedia,
        notices: remote.notices,
        directory: remote.directory,
        registrationRequests: remote.registrationRequests,
        auditLogs: remote.auditLogs,
        committeeTerms: remote.committeeTerms,
        committeeAssignments: remote.committeeAssignments,
        committeeMedia: remote.committeeMedia,
        heroImageUrl: remote.heroImageUrl,
      }));
    } catch (error) {
      console.error('Failed to load Firestore dataset:', error);
      showToast('Failed to load live Firestore data.', 'error');
    } finally {
      setIsSyncingFirestore(false);
    }
  }, [showToast]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setRemoteUser(null);
        setIsFirebaseMode(false);
        setAuthReady(true);
        return;
      }
      try {
        const session = await resolveAdmittedSession(fbUser);
        if (!session) {
          setRemoteUser(null);
          setIsFirebaseMode(false);
          setAuthReady(true);
          showToast(
            'Signed in, but this Google account is not yet linked in auth_links.',
            'error',
          );
          return;
        }
        setRemoteUser(session.user);
        setIsFirebaseMode(true);
        setHistory([{ name: 'tabs', tab: 'home' }]);
        await syncRemoteData(session.user.accessRole);
      } catch (error) {
        console.error('Firebase admission error:', error);
        setRemoteUser(null);
        setIsFirebaseMode(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [showToast, syncRemoteData]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      return { ok: false, error: msg };
    }
  }, []);

  const refreshFromFirestore = useCallback(async () => {
    if (!isFirebaseMode || !remoteUser) return;
    await syncRemoteData(remoteUser.accessRole);
  }, [isFirebaseMode, remoteUser, syncRemoteData]);

  const isBootstrappedAdmin = useMemo(
    () => isBootstrappedAdminUser(firebaseUser),
    [firebaseUser],
  );

  const seedFirestore = useCallback(async () => {
    if (!firebaseUser || !isBootstrappedAdmin) {
      return { ok: false, error: 'Only the verified admin can seed Firestore.' };
    }
    try {
      setIsSyncingFirestore(true);
      await seedInitialFirestoreData(firebaseUser.uid);
      if (remoteUser) {
        await syncRemoteData(remoteUser.accessRole);
      }
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Seeding failed.';
      return { ok: false, error: msg };
    } finally {
      setIsSyncingFirestore(false);
    }
  }, [firebaseUser, isBootstrappedAdmin, remoteUser, syncRemoteData]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translate(state.language, key, params),
    [state.language],
  );

  const setLanguage = useCallback((lang: LanguageCode) => {
    setState((prev) => ({ ...prev, language: lang }));
  }, []);

  const currentUser = useMemo(
    () =>
      isFirebaseMode
        ? remoteUser
        : state.users.find((u) => u.id === state.currentUserId && u.active && u.loginEnabled) ??
          null,
    [isFirebaseMode, remoteUser, state.users, state.currentUserId],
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
    if (firebaseUser) {
      void signOut(auth);
    }
    setRemoteUser(null);
    setIsFirebaseMode(false);
    setState(loadState());
    setState((prev) => ({ ...prev, currentUserId: null }));
    setHistory([{ name: 'tabs', tab: 'home' }]);
  }, [firebaseUser]);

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
      if (isFirebaseMode) {
        void remoteSubmitDonor(
          submission.id,
          {
            name: payload.name,
            phone: payload.phone,
            bloodGroup: payload.bloodGroup,
            gender: payload.gender,
            village: payload.village,
            union: payload.union,
            profession: payload.profession,
          },
          submission.committeeAssignmentId,
          submission.submittedBy,
        ).catch(() => {
          showToast(t('operation_failed'), 'error');
        });
      }
      return { ok: true, messageKey: 'donor_submitted' };
    },
    [currentUser, state.committeeAssignments, isFirebaseMode, showToast, t],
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
      if (isFirebaseMode) {
        void remoteUpdateDonor(
          donorId,
          {
            name: input.name,
            bloodGroup: input.bloodGroup,
            gender: input.gender || null,
            village: input.village || null,
            union: input.union || null,
            profession: input.profession || null,
          },
          currentUser.id,
        ).catch(() => {
          showToast(t('operation_failed'), 'error');
        });
      }
      return { ok: true, messageKey: 'donor_updated' };
    },
    [currentUser, state.donors, isFirebaseMode, showToast, t],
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
      if (isFirebaseMode) {
        void remoteApproveDonorSubmission(submissionId, currentUser.id).catch(() => {
          showToast(t('operation_failed'), 'error');
        });
      }
      return { ok: true, messageKey: 'review_saved' };
    },
    [currentUser, state.donorSubmissions, state.donors, isFirebaseMode, showToast, t],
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
      if (isFirebaseMode) {
        void remoteRejectDonorSubmission(submissionId, currentUser.id, trimmed).catch(() => {
          showToast(t('operation_failed'), 'error');
        });
      }
      return { ok: true, messageKey: 'review_saved' };
    },
    [currentUser, isFirebaseMode, showToast, t],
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
      if (isFirebaseMode) {
        void remoteCreateBloodRequest(newReq.id, {
          bloodGroup: newReq.bloodGroup,
          patientName: newReq.patientName,
          hospital: newReq.hospital,
          location: newReq.location,
          contactName: newReq.contactName,
          contactPhone: newReq.contactPhone,
          requiredAt: newReq.requiredAt,
          createdBy: currentUser.id,
        }).catch(() => {
          showToast(t('operation_failed'), 'error');
        });
      }
      return { ok: true, messageKey: 'request_created' };
    },
    [currentUser, isFirebaseMode, showToast, t],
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
      if (isFirebaseMode && remoteUser && remoteUser.id !== firebaseUser?.uid) {
        void remoteUpdateOwnProfile(currentUser.id, {
          name: updatedUser.name,
          email: updatedUser.email,
          bloodGroup: updatedUser.bloodGroup,
          profession: updatedUser.profession,
          address: updatedUser.address,
          preferredLanguage: updatedUser.preferredLanguage,
        }).catch(() => {
          showToast(t('profile_update_error'), 'error');
        });
      }
      if (isFirebaseMode) {
        setRemoteUser(updatedUser);
      }
      return { ok: true, messageKey: 'profile_updated' };
    },
    [currentUser, isFirebaseMode, remoteUser, firebaseUser, showToast, t],
  );

  const canManageMedia = useMemo(() => {
    if (!currentUser) return false;
    if (isFirebaseMode) return isBootstrappedAdmin;
    return currentUser.accessRole === 'developer_admin' || currentUser.accessRole === 'leader';
  }, [currentUser, isFirebaseMode, isBootstrappedAdmin]);

  const validateHttpsImageUrl = useCallback(
    (raw: string | null): { valid: boolean; value: string | null; error?: string } => {
      if (raw == null || raw.trim() === '') return { valid: true, value: null };
      const safe = sanitizeImageUrl(raw);
      if (!safe || !safe.startsWith('https://')) {
        return {
          valid: false,
          value: null,
          error:
            state.language === 'bn'
              ? 'শুধুমাত্র বৈধ https:// ছবির লিংক গ্রহণযোগ্য।'
              : 'Only valid https:// image URLs are allowed.',
        };
      }
      return { valid: true, value: safe };
    },
    [state.language],
  );

  const updateCommitteeGroupPhoto = useCallback(
    async (termId: string, url: string | null) => {
      if (!canManageMedia) return { ok: false, error: t('permission_denied') };
      const checked = validateHttpsImageUrl(url);
      if (!checked.valid) return { ok: false, error: checked.error };
      try {
        if (isFirebaseMode) {
          await remoteUpdateCommitteeGroupPhoto(termId, checked.value);
        }
        setState((prev) => ({
          ...prev,
          committeeTerms: prev.committeeTerms.map((term) =>
            term.id === termId ? { ...term, groupPhotoUrl: checked.value } : term,
          ),
        }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageMedia, validateHttpsImageUrl, isFirebaseMode, t],
  );

  const addCommitteeMedia = useCallback(
    async (termId: string, url: string, caption: string | null) => {
      if (!canManageMedia || !currentUser) return { ok: false, error: t('permission_denied') };
      const checked = validateHttpsImageUrl(url);
      if (!checked.valid || !checked.value) {
        return { ok: false, error: checked.error ?? t('invalid_input') };
      }
      const id = `cmedia-${Date.now()}`;
      const sortOrder = state.committeeMedia.filter((m) => m.termId === termId).length;
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      try {
        if (isFirebaseMode) {
          await remoteAddCommitteeMedia(id, {
            termId,
            imageUrl: checked.value,
            caption,
            sortOrder,
            uploadedBy: actorId,
          });
        }
        setState((prev) => ({
          ...prev,
          committeeMedia: [
            ...prev.committeeMedia,
            {
              id,
              termId,
              imageUrl: checked.value!,
              caption: caption?.trim() || null,
              sortOrder,
              active: true,
            },
          ],
        }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageMedia, currentUser, validateHttpsImageUrl, state.committeeMedia, isFirebaseMode, firebaseUser, t],
  );

  const updateEventCoverPhoto = useCallback(
    async (eventId: string, url: string | null) => {
      if (!canManageMedia || !currentUser) return { ok: false, error: t('permission_denied') };
      const checked = validateHttpsImageUrl(url);
      if (!checked.valid) return { ok: false, error: checked.error };
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      try {
        if (isFirebaseMode) {
          await remoteUpdateEventCoverPhoto(eventId, checked.value, actorId);
        }
        setState((prev) => ({
          ...prev,
          events: prev.events.map((ev) =>
            ev.id === eventId ? { ...ev, coverImageUrl: checked.value } : ev,
          ),
        }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageMedia, currentUser, validateHttpsImageUrl, isFirebaseMode, firebaseUser, t],
  );

  const addEventMedia = useCallback(
    async (eventId: string, url: string, caption: string | null) => {
      if (!canManageMedia || !currentUser) return { ok: false, error: t('permission_denied') };
      const checked = validateHttpsImageUrl(url);
      if (!checked.valid || !checked.value) {
        return { ok: false, error: checked.error ?? t('invalid_input') };
      }
      const id = `emedia-${Date.now()}`;
      const sortOrder = state.eventMedia.filter((m) => m.eventId === eventId).length;
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      try {
        if (isFirebaseMode) {
          await remoteAddEventMedia(id, {
            eventId,
            imageUrl: checked.value,
            caption,
            sortOrder,
            uploadedBy: actorId,
          });
        }
        setState((prev) => ({
          ...prev,
          eventMedia: [
            ...prev.eventMedia,
            {
              id,
              eventId,
              imageUrl: checked.value!,
              caption: caption?.trim() || null,
              sortOrder,
              active: true,
            },
          ],
        }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageMedia, currentUser, validateHttpsImageUrl, state.eventMedia, isFirebaseMode, firebaseUser, t],
  );

  const updateHeroBanner = useCallback(
    async (url: string | null) => {
      if (!canManageMedia || !currentUser) return { ok: false, error: t('permission_denied') };
      const checked = validateHttpsImageUrl(url);
      if (!checked.valid) return { ok: false, error: checked.error };
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      try {
        if (isFirebaseMode) {
          await remoteUpdateHeroBanner(checked.value, actorId);
        }
        setState((prev) => ({ ...prev, heroImageUrl: checked.value }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageMedia, currentUser, validateHttpsImageUrl, isFirebaseMode, firebaseUser, t],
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
    authReady,
    firebaseUser,
    isFirebaseMode,
    isBootstrappedAdmin,
    isSyncingFirestore,
    signInWithGoogle,
    seedFirestore,
    refreshFromFirestore,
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
    canManageMedia,
    updateCommitteeGroupPhoto,
    addCommitteeMedia,
    updateEventCoverPhoto,
    addEventMedia,
    heroImageUrl: state.heroImageUrl,
    updateHeroBanner,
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
