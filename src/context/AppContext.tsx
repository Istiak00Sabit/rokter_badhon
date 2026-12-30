import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider, phoneToAuthEmail } from '../firebase';
import {
  isBootstrappedAdminUser,
  loadRemoteDataset,
  remoteAddCommitteeMedia,
  remoteAddEventMedia,
  remoteApproveDonorSubmission,
  remoteApproveRegistrationRequest,
  remoteCreateBloodRequest,
  remoteCreateCommitteeAssignment,
  remoteCreateCommitteeTerm,
  remoteCreateEvent,
  remoteCreateNotice,
  remoteGetOwnRegistrationRequest,
  remoteImportOfficialCommittee2025,
  remoteProvisionMemberLogin,
  remoteRecordDonation,
  remoteRejectDonorSubmission,
  remoteRejectRegistrationRequest,
  remoteSubmitDonor,
  remoteSubmitRegistrationRequest,
  remoteToggleCommitteeAssignment,
  remoteUpdateBloodRequestStatus,
  remoteUpdateCommitteeGroupPhoto,
  remoteUpdateDonor,
  remoteUpdateDonorPhoto,
  remoteUpdateEvent,
  remoteUpdateEventCoverPhoto,
  remoteUpdateHeroBanner,
  remoteUpdateNotice,
  remoteUpdateOwnPhoto,
  remoteUpdateOwnProfile,
  remoteUpdateUserAccess,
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
import { validateProfileUpdate } from '../lib/profileValidation';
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
  unlinkedRegistration: RegistrationRequestModel | null;
  refreshUnlinkedSession: () => Promise<boolean>;
  isFirebaseMode: boolean;
  isBootstrappedAdmin: boolean;
  canManageAdmin: boolean;
  isSyncingFirestore: boolean;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  seedFirestore: () => Promise<{ ok: boolean; error?: string }>;
  refreshFromFirestore: () => Promise<void>;
  currentUser: UserModel | null;
  users: UserModel[];
  demoUsers: UserModel[];
  login: (
    identifier: string,
    password: string,
  ) => Promise<{ ok: boolean; errorKey?: string; error?: string }>;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  createMemberLogin: (
    input: {
      existingUserId?: string | null;
      name: string;
      phone: string;
      password: string;
      email?: string | null;
      bloodGroup?: string | null;
      profession?: string | null;
      accessRole: UserModel['accessRole'];
    },
    options?: { skipSync?: boolean },
  ) => Promise<{ ok: boolean; error?: string; userId?: string }>;
  submitRegistration: (
    input: RegistrationInputForm,
  ) => Promise<{ ok: boolean; errorKey?: string; error?: string; request?: RegistrationRequestModel }>;
  findRegistrationByPhone: (phone: string) => RegistrationRequestModel | null;
  approveRegistration: (
    req: RegistrationRequestModel,
    role: UserModel['accessRole'],
  ) => Promise<{ ok: boolean; error?: string }>;
  rejectRegistration: (authUid: string) => Promise<{ ok: boolean; error?: string }>;
  updateUserAccess: (
    userId: string,
    input: { accessRole: UserModel['accessRole']; active: boolean; loginEnabled: boolean; photoUrl?: string | null },
  ) => Promise<{ ok: boolean; error?: string }>;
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
  committeeAssignments: CommitteeAssignmentModel[];
  getCommitteeRoster: (termId: string) => CommitteeRoster | null;
  submitDonor: (input: DonorInputForm) => { ok: boolean; messageKey: string; isError?: boolean };
  updateDonor: (donorId: string, input: DonorInputForm) => { ok: boolean; messageKey: string; isError?: boolean };
  updateDonorPhoto: (donorId: string, url: string | null) => Promise<{ ok: boolean; error?: string }>;
  approveDonorSubmission: (submissionId: string) => { ok: boolean; messageKey: string; isError?: boolean };
  rejectDonorSubmission: (submissionId: string, reason: string) => { ok: boolean; messageKey: string; isError?: boolean };
  createBloodRequest: (input: BloodRequestInputForm) => { ok: boolean; messageKey: string; isError?: boolean };
  updateBloodRequestStatus: (
    requestId: string,
    status: 'fulfilled' | 'cancelled',
  ) => Promise<{ ok: boolean; error?: string }>;
  recordDonation: (input: {
    donorId: string;
    donationDate: string;
    hospital: string | null;
    location: string | null;
    recipientName: string | null;
    recipientContact: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  saveNotice: (
    input: { id?: string; title: string; body: string; important: boolean; status: NoticeModel['status'] },
  ) => Promise<{ ok: boolean; error?: string }>;
  saveEvent: (input: {
    id?: string;
    title: string;
    description: string | null;
    eventType: EventModel['eventType'];
    eventDate: string;
    location: string | null;
    coverImageUrl: string | null;
    active: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  createCommitteeTerm: (input: {
    name: string;
    startYear: number;
    endYear: number;
    active: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  addCommitteeAssignment: (input: {
    userId: string;
    termId: string;
    position: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  toggleCommitteeAssignment: (
    assignmentId: string,
    position: string,
    active: boolean,
  ) => Promise<{ ok: boolean; error?: string }>;
  importOfficialCommittee: () => Promise<{ ok: boolean; count?: number; error?: string }>;
  updateOwnProfile: (
    input: ProfileUpdateForm,
  ) => { ok: boolean; messageKey: string; error?: string; isError?: boolean };
  updateOwnPhoto: (url: string | null) => Promise<{ ok: boolean; error?: string }>;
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
  const [unlinkedRegistration, setUnlinkedRegistration] =
    useState<RegistrationRequestModel | null>(null);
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

  const syncRemoteData = useCallback(
    async (role: UserModel['accessRole'], isBootstrapped = false) => {
      setIsSyncingFirestore(true);
      try {
        const remote = await loadRemoteDataset(role, isBootstrapped);
        const hasRemoteAssignments = remote.committeeAssignments.length > 0;
        const previewAssignments = hasRemoteAssignments
          ? remote.committeeAssignments
          : INITIAL_ASSIGNMENTS.filter((a) => a.termId === '2025-2027');
        const previewTerms =
          remote.committeeTerms.length > 0 ? remote.committeeTerms : [INITIAL_TERMS[0]];
        let mergedDirectory = remote.directory;
        if (!hasRemoteAssignments) {
          const officialDir = buildInitialDirectory().filter((d) =>
            d.id.startsWith('committee-2025-2027-'),
          );
          const remoteIds = new Set(remote.directory.map((d) => d.id));
          mergedDirectory = [
            ...remote.directory,
            ...officialDir.filter((d) => !remoteIds.has(d.id)),
          ];
        }
        setState((prev) => ({
          ...prev,
          users: isBootstrapped ? remote.users : prev.users,
          donors: remote.donors,
          donorSubmissions: remote.donorSubmissions,
          bloodRequests: remote.bloodRequests,
          donations: remote.donations,
          events: remote.events,
          eventMedia: remote.eventMedia,
          notices: remote.notices,
          directory: mergedDirectory,
          registrationRequests: remote.registrationRequests,
          auditLogs: remote.auditLogs,
          committeeTerms: previewTerms,
          committeeAssignments: previewAssignments,
          committeeMedia: remote.committeeMedia,
          heroImageUrl: remote.heroImageUrl,
        }));
      } catch (error) {
        console.error('Failed to load Firestore dataset:', error);
        showToast('Failed to load live Firestore data.', 'error');
      } finally {
        setIsSyncingFirestore(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setRemoteUser(null);
        setUnlinkedRegistration(null);
        setIsFirebaseMode(false);
        setAuthReady(true);
        return;
      }
      try {
        const session = await resolveAdmittedSession(fbUser);
        if (!session) {
          setRemoteUser(null);
          setIsFirebaseMode(false);
          try {
            const ownReq = await remoteGetOwnRegistrationRequest(fbUser.uid);
            setUnlinkedRegistration(ownReq);
          } catch {
            setUnlinkedRegistration(null);
          }
          setAuthReady(true);
          return;
        }
        setUnlinkedRegistration(null);
        setRemoteUser(session.user);
        setIsFirebaseMode(true);
        setHistory([{ name: 'tabs', tab: 'home' }]);
        await syncRemoteData(session.user.accessRole, session.isBootstrapped);
      } catch (error) {
        console.error('Firebase admission error:', error);
        setRemoteUser(null);
        setUnlinkedRegistration(null);
        setIsFirebaseMode(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [syncRemoteData]);

  const refreshUnlinkedSession = useCallback(async () => {
    if (!firebaseUser) return false;
    try {
      const session = await resolveAdmittedSession(firebaseUser);
      if (session) {
        setUnlinkedRegistration(null);
        setRemoteUser(session.user);
        setIsFirebaseMode(true);
        setHistory([{ name: 'tabs', tab: 'home' }]);
        await syncRemoteData(session.user.accessRole, session.isBootstrapped);
        return true;
      }
      const ownReq = await remoteGetOwnRegistrationRequest(firebaseUser.uid);
      setUnlinkedRegistration(ownReq);
      return false;
    } catch {
      return false;
    }
  }, [firebaseUser, syncRemoteData]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      return { ok: false, error: msg };
    }
  }, []);

  const isBootstrappedAdmin = useMemo(
    () => isBootstrappedAdminUser(firebaseUser),
    [firebaseUser],
  );

  const refreshFromFirestore = useCallback(async () => {
    if (!isFirebaseMode || !remoteUser) return;
    await syncRemoteData(remoteUser.accessRole, isBootstrappedAdmin);
  }, [isFirebaseMode, remoteUser, isBootstrappedAdmin, syncRemoteData]);

  const seedFirestore = useCallback(async () => {
    if (!firebaseUser || !isBootstrappedAdmin) {
      return { ok: false, error: 'Only the verified admin can seed Firestore.' };
    }
    try {
      setIsSyncingFirestore(true);
      await seedInitialFirestoreData(firebaseUser.uid);
      if (remoteUser) {
        await syncRemoteData(remoteUser.accessRole, true);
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
    async (
      identifier: string,
      password: string,
    ): Promise<{ ok: boolean; errorKey?: string; error?: string }> => {
      const trimmed = identifier.trim();
      if (!trimmed || !password) {
        return { ok: false, errorKey: 'phone_password_required' };
      }
      if (password.length < 6) {
        return { ok: false, errorKey: 'password_min_length' };
      }

      const normalizedPhone = tryNormalizePhone(trimmed);
      const authEmail = normalizedPhone
        ? phoneToAuthEmail(normalizedPhone)
        : isValidEmail(trimmed)
          ? trimmed.toLowerCase()
          : null;

      if (!authEmail) {
        return { ok: false, errorKey: 'auth_invalid_credential' };
      }

      try {
        await signInWithEmailAndPassword(auth, authEmail, password);
        return { ok: true };
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error:
              state.language === 'bn'
                ? 'Firebase Console → Authentication → Sign-in method এ গিয়ে Email/Password চালু করুন।'
                : 'Enable Email/Password in Firebase Console → Authentication → Sign-in method first.',
          };
        }
        if (
          code === 'auth/invalid-credential' ||
          code === 'auth/user-not-found' ||
          code === 'auth/wrong-password'
        ) {
          return { ok: false, errorKey: 'auth_invalid_credential' };
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : t('auth_invalid_credential'),
        };
      }
    },
    [state.language, t],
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
    async (input: RegistrationInputForm) => {
      const phone = tryNormalizePhone(input.phone);
      if (!input.name.trim() || !phone || !input.union || !input.village) {
        return { ok: false, errorKey: 'registration_invalid' };
      }
      if (input.email && !isValidEmail(input.email)) {
        return { ok: false, errorKey: 'registration_invalid' };
      }
      const authUid = firebaseUser ? firebaseUser.uid : `uid-reg-${Date.now()}`;
      const newReq: RegistrationRequestModel = {
        authUid,
        name: input.name.trim(),
        phone,
        email: input.email?.trim() || firebaseUser?.email || null,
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
      if (firebaseUser && !isFirebaseMode) {
        try {
          await remoteSubmitRegistrationRequest(firebaseUser.uid, {
            name: newReq.name,
            phone: newReq.phone,
            email: newReq.email,
            bloodGroup: newReq.bloodGroup,
            profession: newReq.profession,
            address: newReq.address,
            union: newReq.union ?? '',
            village: newReq.village ?? '',
          });
          setUnlinkedRegistration(newReq);
          return { ok: true, request: newReq };
        } catch (error) {
          return {
            ok: false,
            error: error instanceof Error ? error.message : 'Failed to submit registration.',
          };
        }
      }
      setState((prev) => ({
        ...prev,
        registrationRequests: [newReq, ...prev.registrationRequests],
      }));
      return { ok: true, request: newReq };
    },
    [firebaseUser, isFirebaseMode],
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
      const checked = validateProfileUpdate({
        name: input.name,
        email: input.email,
        bloodGroup: input.bloodGroup,
        profession: input.profession,
        address: input.address,
        preferredLanguage: input.preferredLanguage ?? state.language,
      });
      if (!checked.ok) {
        return {
          ok: false,
          messageKey: checked.errorKey,
          error: state.language === 'bn' ? checked.messageBn : checked.messageEn,
          isError: true,
        };
      }
      const clean = checked.value;
      const nowIso = new Date().toISOString();
      const updatedUser: UserModel = {
        ...currentUser,
        name: clean.name,
        email: clean.email,
        bloodGroup: clean.bloodGroup,
        profession: clean.profession,
        address: clean.address,
        preferredLanguage: clean.preferredLanguage,
        updatedAt: nowIso,
        updatedBy: currentUser.id,
      };
      const syncDirectory =
        currentUser.name !== updatedUser.name ||
        (currentUser.bloodGroup ?? null) !== (updatedUser.bloodGroup ?? null) ||
        (currentUser.profession ?? null) !== (updatedUser.profession ?? null);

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
          syncDirectory,
        }).catch(() => {
          showToast(t('profile_update_error'), 'error');
        });
      }
      if (isFirebaseMode) {
        setRemoteUser(updatedUser);
      }
      return { ok: true, messageKey: 'profile_updated' };
    },
    [currentUser, isFirebaseMode, remoteUser, firebaseUser, state.language, showToast, t],
  );

  const updateOwnPhoto = useCallback(
    async (url: string | null): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) {
        return { ok: false, error: t('permission_denied') };
      }
      const checked = sanitizeImageUrl(url);
      if (url && (!checked || !checked.startsWith('https://'))) {
        return { ok: false, error: t('invalid_image_url') };
      }
      const cleanUrl = checked ?? null;
      if (cleanUrl === (currentUser.photoUrl ?? null)) {
        return { ok: true };
      }

      if (isFirebaseMode && remoteUser && firebaseUser) {
        if (isBootstrappedAdmin && remoteUser.id === firebaseUser.uid) {
          // Bootstrapped admin without a linked users doc updates local preview cleanly
          setRemoteUser({ ...remoteUser, photoUrl: cleanUrl });
          return { ok: true };
        }
        try {
          await remoteUpdateOwnPhoto(currentUser.id, cleanUrl);
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : t('operation_failed') };
        }
        setRemoteUser({ ...remoteUser, photoUrl: cleanUrl });
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, photoUrl: cleanUrl } : u)),
        directory: prev.directory.map((d) =>
          d.id === currentUser.id ? { ...d, photoUrl: cleanUrl } : d,
        ),
      }));
      return { ok: true };
    },
    [currentUser, isFirebaseMode, remoteUser, firebaseUser, isBootstrappedAdmin, t],
  );

  const canManageAdmin = useMemo(() => {
    if (!currentUser) return false;
    if (isFirebaseMode) return isBootstrappedAdmin;
    return currentUser.accessRole === 'developer_admin';
  }, [currentUser, isFirebaseMode, isBootstrappedAdmin]);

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

  const approveRegistration = useCallback(
    async (req: RegistrationRequestModel, accessRole: UserModel['accessRole']) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      const nowIso = new Date().toISOString();
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const newUserId = `usr-${Date.now()}`;
      try {
        if (isFirebaseMode) {
          await remoteApproveRegistrationRequest(req, accessRole, actorId, newUserId);
        }
        const newUser: UserModel = {
          id: newUserId,
          name: req.name,
          phone: req.phone,
          email: req.email,
          bloodGroup: req.bloodGroup,
          profession: req.profession,
          address: req.address,
          photoUrl: null,
          accessRole,
          active: true,
          loginEnabled: true,
          preferredLanguage: 'bn',
          createdAt: nowIso,
          createdBy: actorId,
          updatedAt: nowIso,
          updatedBy: actorId,
        };
        setState((prev) => ({
          ...prev,
          users: [newUser, ...prev.users],
          directory: [
            {
              id: newUserId,
              name: req.name,
              phone: req.phone,
              bloodGroup: req.bloodGroup,
              profession: req.profession,
              photoUrl: null,
              active: true,
            },
            ...prev.directory,
          ],
          registrationRequests: prev.registrationRequests.map((r) =>
            r.authUid === req.authUid
              ? {
                  ...r,
                  status: 'approved',
                  approvedBy: actorId,
                  approvedAt: nowIso,
                  linkedUserId: newUserId,
                }
              : r,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              action: 'registration.approve',
              actorUserId: actorId,
              actorAuthUid: actorId,
              targetPath: `registration_requests/${req.authUid}`,
              occurredAt: nowIso,
              operationId: `op-${Date.now()}`,
              outcome: 'success',
              changes: { role: accessRole, linked_user_id: newUserId },
              reason: `Approved and linked as ${accessRole}`,
            },
            ...prev.auditLogs,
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
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, t],
  );

  const rejectRegistration = useCallback(
    async (authUid: string) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      const nowIso = new Date().toISOString();
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      try {
        if (isFirebaseMode) {
          await remoteRejectRegistrationRequest(authUid, actorId);
        }
        setState((prev) => ({
          ...prev,
          registrationRequests: prev.registrationRequests.map((r) =>
            r.authUid === authUid
              ? { ...r, status: 'rejected', rejectedBy: actorId, rejectedAt: nowIso }
              : r,
          ),
          auditLogs: [
            {
              id: `aud-${Date.now()}`,
              action: 'registration.reject',
              actorUserId: actorId,
              actorAuthUid: actorId,
              targetPath: `registration_requests/${authUid}`,
              occurredAt: nowIso,
              operationId: `op-${Date.now()}`,
              outcome: 'success',
              changes: { status: 'rejected' },
              reason: 'Rejected from registration review UI',
            },
            ...prev.auditLogs,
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
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, t],
  );

  const createMemberLogin = useCallback(
    async (
      input: {
        existingUserId?: string | null;
        name: string;
        phone: string;
        password: string;
        email?: string | null;
        bloodGroup?: string | null;
        profession?: string | null;
        accessRole: UserModel['accessRole'];
      },
      options?: { skipSync?: boolean },
    ): Promise<{ ok: boolean; error?: string; userId?: string }> => {
      if (!canManageAdmin || !currentUser || !isFirebaseMode || !firebaseUser) {
        return {
          ok: false,
          error:
            state.language === 'bn'
              ? 'লাইভ অ্যাকাউন্ট তৈরি করতে Google দিয়ে অ্যাডমিন হিসেবে সাইন ইন করুন।'
              : 'Sign in with Google as admin to create live accounts.',
        };
      }
      const normalized = tryNormalizePhone(input.phone);
      if (!normalized) {
        return {
          ok: false,
          error:
            state.language === 'bn'
              ? 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।'
              : 'Enter a valid 11-digit phone number (e.g. 017XXXXXXXX).',
        };
      }
      if (!input.name.trim() || input.name.trim().length < 2) {
        return {
          ok: false,
          error: state.language === 'bn' ? 'সঠিক নাম লিখুন।' : 'Enter a valid name.',
        };
      }
      if (!input.password || input.password.length < 6) {
        return { ok: false, error: t('password_min_length') };
      }

      try {
        const res = await remoteProvisionMemberLogin(
          { ...input, phone: normalized },
          firebaseUser.uid,
        );
        if (!options?.skipSync) {
          await syncRemoteData(currentUser.accessRole, isBootstrappedAdmin);
        }
        return { ok: true, userId: res.userId };
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error:
              state.language === 'bn'
                ? 'Firebase Console → Authentication → Sign-in method এ গিয়ে Email/Password চালু করুন।'
                : 'Enable Email/Password in Firebase Console → Authentication → Sign-in method first.',
          };
        }
        if (code === 'auth/email-already-in-use') {
          return {
            ok: false,
            error:
              state.language === 'bn'
                ? 'এই মোবাইল নম্বর দিয়ে ইতোমধ্যেই একটি লগইন অ্যাকাউন্ট তৈরি করা আছে।'
                : 'A login account already exists for this phone number.',
          };
        }
        return {
          ok: false,
          error: err instanceof Error ? err.message : t('operation_failed'),
        };
      }
    },
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, isBootstrappedAdmin, state.language, syncRemoteData, t],
  );

  const updateUserAccess = useCallback(
    async (
      userId: string,
      input: {
        accessRole: UserModel['accessRole'];
        active: boolean;
        loginEnabled: boolean;
        photoUrl?: string | null;
      },
    ) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      let checkedPhoto: string | null | undefined = undefined;
      if (input.photoUrl !== undefined) {
        const check = validateHttpsImageUrl(input.photoUrl);
        if (!check.valid) return { ok: false, error: check.error };
        checkedPhoto = check.value;
      }
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      try {
        if (isFirebaseMode) {
          await remoteUpdateUserAccess(
            userId,
            { ...input, photoUrl: checkedPhoto },
            actorId,
          );
        }
        setState((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === userId
              ? {
                  ...u,
                  accessRole: input.accessRole,
                  active: input.active,
                  loginEnabled: input.loginEnabled,
                  photoUrl: checkedPhoto !== undefined ? checkedPhoto : u.photoUrl,
                  updatedAt: nowIso,
                  updatedBy: actorId,
                }
              : u,
          ),
          directory: prev.directory.map((d) =>
            d.id === userId
              ? {
                  ...d,
                  active: input.active,
                  photoUrl: checkedPhoto !== undefined ? checkedPhoto : d.photoUrl,
                }
              : d,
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
    [canManageAdmin, currentUser, validateHttpsImageUrl, isFirebaseMode, firebaseUser, t],
  );

  const updateDonorPhoto = useCallback(
    async (donorId: string, url: string | null) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      const checked = validateHttpsImageUrl(url);
      if (!checked.valid) return { ok: false, error: checked.error };
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      try {
        if (isFirebaseMode) {
          await remoteUpdateDonorPhoto(donorId, checked.value, actorId);
        }
        setState((prev) => ({
          ...prev,
          donors: prev.donors.map((d) =>
            d.id === donorId ? { ...d, photoUrl: checked.value } : d,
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
    [canManageAdmin, currentUser, validateHttpsImageUrl, isFirebaseMode, firebaseUser, t],
  );

  const updateBloodRequestStatus = useCallback(
    async (requestId: string, status: 'fulfilled' | 'cancelled') => {
      if (!currentUser || !canViewDonationHistory(currentUser.accessRole)) {
        return { ok: false, error: t('permission_denied') };
      }
      const actorId = isFirebaseMode && firebaseUser && isBootstrappedAdmin
        ? firebaseUser.uid
        : currentUser.id;
      const nowIso = new Date().toISOString();
      try {
        if (isFirebaseMode) {
          await remoteUpdateBloodRequestStatus(
            requestId,
            status,
            actorId,
            isBootstrappedAdmin,
          );
        }
        setState((prev) => ({
          ...prev,
          bloodRequests: prev.bloodRequests.map((r) =>
            r.id === requestId
              ? { ...r, status, fulfilledBy: actorId, fulfilledAt: nowIso }
              : r,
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
    [currentUser, isFirebaseMode, firebaseUser, isBootstrappedAdmin, t],
  );

  const recordDonation = useCallback(
    async (input: {
      donorId: string;
      donationDate: string;
      hospital: string | null;
      location: string | null;
      recipientName: string | null;
      recipientContact: string | null;
    }) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      const donor = state.donors.find((d) => d.id === input.donorId);
      if (!donor) return { ok: false, error: t('invalid_input') };
      const donationId = `don-${Date.now()}`;
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      try {
        if (isFirebaseMode) {
          await remoteRecordDonation(donationId, donor, input, actorId);
        }
        const newDonation: DonationModel = {
          id: donationId,
          donorId: donor.id,
          donorNameSnapshot: donor.name,
          bloodGroupSnapshot: donor.bloodGroup,
          donationDate: input.donationDate,
          location: input.location?.trim() || null,
          hospital: input.hospital?.trim() || null,
          recipientName: input.recipientName?.trim() || null,
          recipientContact: input.recipientContact?.trim() || null,
          recordedBy: actorId,
          createdAt: nowIso,
          updatedAt: null,
        };
        setState((prev) => ({
          ...prev,
          donations: [newDonation, ...prev.donations],
          donors: prev.donors.map((d) =>
            d.id === donor.id
              ? {
                  ...d,
                  totalDonations: d.totalDonations + 1,
                  lastDonatedAt: input.donationDate,
                }
              : d,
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
    [canManageAdmin, currentUser, state.donors, isFirebaseMode, firebaseUser, t],
  );

  const saveNotice = useCallback(
    async (input: {
      id?: string;
      title: string;
      body: string;
      important: boolean;
      status: NoticeModel['status'];
    }) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      if (!input.title.trim() || !input.body.trim()) {
        return { ok: false, error: t('invalid_input') };
      }
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      const noticeId = input.id ?? `not-${Date.now()}`;
      try {
        if (isFirebaseMode) {
          if (input.id) {
            await remoteUpdateNotice(noticeId, input, actorId);
          } else {
            await remoteCreateNotice(noticeId, input, actorId);
          }
        }
        setState((prev) => {
          if (input.id) {
            return {
              ...prev,
              notices: prev.notices.map((n) =>
                n.id === input.id
                  ? {
                      ...n,
                      title: input.title.trim(),
                      body: input.body.trim(),
                      important: input.important,
                      status: input.status,
                      updatedBy: actorId,
                      updatedAt: nowIso,
                    }
                  : n,
              ),
            };
          }
          const created: NoticeModel = {
            id: noticeId,
            title: input.title.trim(),
            body: input.body.trim(),
            important: input.important,
            status: input.status,
            createdBy: actorId,
            createdAt: nowIso,
            updatedBy: null,
            updatedAt: null,
          };
          return { ...prev, notices: [created, ...prev.notices] };
        });
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, t],
  );

  const saveEvent = useCallback(
    async (input: {
      id?: string;
      title: string;
      description: string | null;
      eventType: EventModel['eventType'];
      eventDate: string;
      location: string | null;
      coverImageUrl: string | null;
      active: boolean;
    }) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      if (!input.title.trim() || !input.eventDate) {
        return { ok: false, error: t('invalid_input') };
      }
      const checked = validateHttpsImageUrl(input.coverImageUrl);
      if (!checked.valid) return { ok: false, error: checked.error };
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      const eventId = input.id ?? `evt-${Date.now()}`;
      const payload = { ...input, coverImageUrl: checked.value };
      try {
        if (isFirebaseMode) {
          if (input.id) {
            await remoteUpdateEvent(eventId, payload, actorId);
          } else {
            await remoteCreateEvent(eventId, payload, actorId);
          }
        }
        setState((prev) => {
          if (input.id) {
            return {
              ...prev,
              events: prev.events.map((ev) =>
                ev.id === input.id
                  ? {
                      ...ev,
                      title: payload.title.trim(),
                      description: payload.description?.trim() || null,
                      eventType: payload.eventType,
                      eventDate: payload.eventDate,
                      location: payload.location?.trim() || null,
                      coverImageUrl: payload.coverImageUrl,
                      active: payload.active,
                      updatedBy: actorId,
                      updatedAt: nowIso,
                    }
                  : ev,
              ),
            };
          }
          const created: EventModel = {
            id: eventId,
            title: payload.title.trim(),
            description: payload.description?.trim() || null,
            eventType: payload.eventType,
            eventDate: payload.eventDate,
            location: payload.location?.trim() || null,
            coverImageUrl: payload.coverImageUrl,
            active: payload.active,
            createdBy: actorId,
            createdAt: nowIso,
            updatedBy: null,
            updatedAt: null,
          };
          return { ...prev, events: [created, ...prev.events] };
        });
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageAdmin, currentUser, validateHttpsImageUrl, isFirebaseMode, firebaseUser, t],
  );

  const createCommitteeTerm = useCallback(
    async (input: { name: string; startYear: number; endYear: number; active: boolean }) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      if (!input.name.trim() || !input.startYear || !input.endYear) {
        return { ok: false, error: t('invalid_input') };
      }
      const termId = `${input.startYear}-${input.endYear}-${Date.now().toString().slice(-3)}`;
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      try {
        if (isFirebaseMode) {
          await remoteCreateCommitteeTerm(termId, input, actorId);
        }
        const created: CommitteeTermModel = {
          id: termId,
          name: input.name.trim(),
          startYear: input.startYear,
          endYear: input.endYear,
          startDate: null,
          endDate: null,
          active: input.active,
          groupPhotoUrl: null,
          createdAt: nowIso,
          createdBy: actorId,
        };
        setState((prev) => ({
          ...prev,
          committeeTerms: [created, ...prev.committeeTerms],
        }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, t],
  );

  const addCommitteeAssignment = useCallback(
    async (input: { userId: string; termId: string; position: string }) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      if (!input.userId || !input.termId || !input.position.trim()) {
        return { ok: false, error: t('invalid_input') };
      }
      const asgnId = `asgn-${Date.now()}`;
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      try {
        if (isFirebaseMode) {
          await remoteCreateCommitteeAssignment(asgnId, input, actorId);
        }
        const created: CommitteeAssignmentModel = {
          id: asgnId,
          userId: input.userId,
          termId: input.termId,
          position: input.position.trim(),
          active: true,
          assignedAt: nowIso,
          assignedBy: actorId,
          endedAt: null,
        };
        setState((prev) => ({
          ...prev,
          committeeAssignments: [...prev.committeeAssignments, created],
        }));
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : t('operation_failed'),
        };
      }
    },
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, t],
  );

  const importOfficialCommittee = useCallback(async () => {
    if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
    const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
    try {
      if (isFirebaseMode) {
        const count = await remoteImportOfficialCommittee2025(actorId);
        await syncRemoteData(currentUser.accessRole, isBootstrappedAdmin);
        return { ok: true, count };
      }
      const officialDir = buildInitialDirectory().filter((d) =>
        d.id.startsWith('committee-2025-2027-'),
      );
      setState((prev) => {
        const nonOfficialDir = prev.directory.filter(
          (d) => !d.id.startsWith('committee-2025-2027-'),
        );
        const otherAssigns = prev.committeeAssignments.filter((a) => a.termId !== '2025-2027');
        return {
          ...prev,
          directory: [...nonOfficialDir, ...officialDir],
          committeeAssignments: [
            ...otherAssigns,
            ...INITIAL_ASSIGNMENTS.filter((a) => a.termId === '2025-2027'),
          ],
        };
      });
      return { ok: true, count: officialDir.length };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : t('operation_failed') };
    }
  }, [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, isBootstrappedAdmin, syncRemoteData, t]);

  const toggleCommitteeAssignment = useCallback(
    async (assignmentId: string, position: string, active: boolean) => {
      if (!canManageAdmin || !currentUser) return { ok: false, error: t('permission_denied') };
      const actorId = isFirebaseMode && firebaseUser ? firebaseUser.uid : currentUser.id;
      const nowIso = new Date().toISOString();
      try {
        if (isFirebaseMode) {
          await remoteToggleCommitteeAssignment(assignmentId, position, active, actorId);
        }
        setState((prev) => ({
          ...prev,
          committeeAssignments: prev.committeeAssignments.map((a) =>
            a.id === assignmentId
              ? { ...a, position: position.trim(), active, endedAt: active ? null : nowIso }
              : a,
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
    [canManageAdmin, currentUser, isFirebaseMode, firebaseUser, t],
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
    unlinkedRegistration,
    refreshUnlinkedSession,
    isFirebaseMode,
    isBootstrappedAdmin,
    canManageAdmin,
    isSyncingFirestore,
    signInWithGoogle,
    seedFirestore,
    refreshFromFirestore,
    currentUser,
    users: state.users,
    demoUsers: state.users,
    login,
    loginAsUser,
    logout,
    createMemberLogin,
    submitRegistration,
    findRegistrationByPhone,
    approveRegistration,
    rejectRegistration,
    updateUserAccess,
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
    committeeAssignments: state.committeeAssignments,
    getCommitteeRoster,
    submitDonor,
    updateDonor,
    updateDonorPhoto,
    approveDonorSubmission,
    rejectDonorSubmission,
    createBloodRequest,
    updateBloodRequestStatus,
    recordDonation,
    saveNotice,
    saveEvent,
    createCommitteeTerm,
    addCommitteeAssignment,
    toggleCommitteeAssignment,
    importOfficialCommittee,
    updateOwnProfile,
    updateOwnPhoto,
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
