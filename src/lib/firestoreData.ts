import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  db,
  getSecondaryAuth,
  handleFirestoreError,
  phoneToAuthEmail,
} from '../firebase';
import committeeRaw from '../data/committee_2025_2027.json';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BLOOD_REQUESTS,
  INITIAL_DONATIONS,
  INITIAL_DONORS,
  INITIAL_EVENTS,
  INITIAL_NOTICES,
  INITIAL_TERMS,
} from '../data/seedData';
import type {
  AccessRole,
  AuditLogModel,
  BloodRequestModel,
  CommitteeAssignmentModel,
  CommitteeMediaModel,
  CommitteeTermModel,
  DonationModel,
  OfficialCommitteeRow,
  DonorModel,
  DonorSubmissionModel,
  EventMediaModel,
  EventModel,
  NoticeModel,
  RegistrationRequestModel,
  UserDirectoryModel,
  UserModel,
} from '../types/models';

const MAX_STR_120 = 120;
const MAX_STR_200 = 200;
const MAX_STR_300 = 300;
const MAX_STR_500 = 500;

function clip(value: string | null | undefined, max: number): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function toNullableIso(value: unknown): string | null {
  if (value == null) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return null;
}

export function isBootstrappedAdminUser(fbUser: FirebaseUser | null): boolean {
  return (
    !!fbUser &&
    fbUser.email === BOOTSTRAPPED_ADMIN_EMAIL &&
    fbUser.emailVerified === true
  );
}

export interface AdmittedSession {
  user: UserModel;
  isLinked: boolean;
  isBootstrapped: boolean;
}

export async function resolveAdmittedSession(
  fbUser: FirebaseUser,
): Promise<AdmittedSession | null> {
  const linkPath = `auth_links/${fbUser.uid}`;
  try {
    const linkSnap = await getDoc(doc(db, 'auth_links', fbUser.uid));
    if (linkSnap.exists()) {
      const linkData = linkSnap.data();
      if (linkData.active === true && typeof linkData.user_id === 'string') {
        const userSnap = await getDoc(doc(db, 'users', linkData.user_id));
        if (userSnap.exists()) {
          const u = userSnap.data();
          if (u.active === true && u.login_enabled === true) {
            return {
              isLinked: true,
              isBootstrapped: isBootstrappedAdminUser(fbUser),
              user: {
                id: userSnap.id,
                name: String(u.name ?? fbUser.displayName ?? 'User'),
                phone: String(u.phone ?? '01700000000'),
                email: (u.email as string | null) ?? fbUser.email ?? null,
                bloodGroup: (u.blood_group as string | null) ?? null,
                profession: (u.profession as string | null) ?? null,
                address: (u.address as string | null) ?? null,
                photoUrl: (u.photo_url as string | null) ?? fbUser.photoURL ?? null,
                accessRole: u.access_role as AccessRole,
                active: true,
                loginEnabled: true,
                preferredLanguage: (u.preferred_language as string | null) ?? 'bn',
                createdAt: toIso(u.created_at),
                createdBy: (u.created_by as string | null) ?? null,
                updatedAt: toIso(u.updated_at),
                updatedBy: (u.updated_by as string | null) ?? null,
              },
            };
          }
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, linkPath);
  }

  if (isBootstrappedAdminUser(fbUser)) {
    const now = new Date().toISOString();
    return {
      isLinked: false,
      isBootstrapped: true,
      user: {
        id: fbUser.uid,
        name: fbUser.displayName || 'Developer Admin',
        phone: '01711000001',
        email: fbUser.email ?? null,
        bloodGroup: null,
        profession: 'Administrator',
        address: 'Ghatail, Tangail',
        photoUrl: fbUser.photoURL ?? null,
        accessRole: 'developer_admin',
        active: true,
        loginEnabled: true,
        preferredLanguage: 'bn',
        createdAt: now,
        createdBy: fbUser.uid,
        updatedAt: now,
        updatedBy: fbUser.uid,
      },
    };
  }

  return null;
}

export interface RemoteDataset {
  users: UserModel[];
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
  committeeMedia: CommitteeMediaModel[];
  heroImageUrl: string | null;
}

export async function loadRemoteDataset(
  role: AccessRole,
  isBootstrapped = false,
): Promise<RemoteDataset> {
  const isEditorial = role === 'developer_admin' || role === 'leader';
  const hasHistory =
    role === 'developer_admin' || role === 'leader' || role === 'executive';
  const isDevAdmin = role === 'developer_admin';

  const result: RemoteDataset = {
    users: [],
    donors: [],
    donorSubmissions: [],
    bloodRequests: [],
    donations: [],
    events: [],
    eventMedia: [],
    notices: [],
    directory: [],
    registrationRequests: [],
    auditLogs: [],
    committeeTerms: [],
    committeeAssignments: [],
    committeeMedia: [],
    heroImageUrl: null,
  };

  try {
    const donorsSnap = await getDocs(
      query(collection(db, 'donors'), where('active', '==', true), limit(100)),
    );
    result.donors = donorsSnap.docs.map((snap) => {
      const d = snap.data();
      return {
        id: snap.id,
        name: String(d.name ?? ''),
        phone: String(d.phone ?? ''),
        bloodGroup: String(d.blood_group ?? ''),
        gender: (d.gender as string | null) ?? null,
        photoUrl: (d.photo_url as string | null) ?? null,
        village: (d.village as string | null) ?? null,
        union: (d.union as string | null) ?? null,
        upazila: String(d.upazila ?? 'ঘাটাইল'),
        district: String(d.district ?? 'টাঙ্গাইল'),
        profession: (d.profession as string | null) ?? null,
        linkedUserId: (d.linked_user_id as string | null) ?? null,
        active: d.active === true,
        lastDonatedAt: toNullableIso(d.last_donated_at),
        totalDonations: Number(d.total_donations ?? 0),
        createdAt: toIso(d.created_at),
        createdBy: String(d.created_by ?? ''),
        updatedAt: toIso(d.updated_at),
        updatedBy: String(d.updated_by ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donors');
  }

  try {
    const dirSnap = await getDocs(
      query(collection(db, 'user_directory'), where('active', '==', true), limit(100)),
    );
    result.directory = dirSnap.docs.map((snap) => {
      const d = snap.data();
      return {
        id: snap.id,
        name: String(d.name ?? ''),
        phone: String(d.phone ?? ''),
        bloodGroup: (d.blood_group as string | null) ?? null,
        profession: (d.profession as string | null) ?? null,
        photoUrl: (d.photo_url as string | null) ?? null,
        active: d.active === true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_directory');
  }

  try {
    const reqQuery = hasHistory
      ? query(collection(db, 'blood_requests'), orderBy('created_at', 'desc'), limit(50))
      : query(
          collection(db, 'blood_requests'),
          where('status', '==', 'active'),
          orderBy('created_at', 'desc'),
          limit(50),
        );
    const reqSnap = await getDocs(reqQuery);
    result.bloodRequests = reqSnap.docs.map((snap) => {
      const r = snap.data();
      return {
        id: snap.id,
        bloodGroup: String(r.blood_group ?? ''),
        patientName: (r.patient_name as string | null) ?? null,
        hospital: String(r.hospital ?? ''),
        location: String(r.location ?? ''),
        contactName: String(r.contact_name ?? ''),
        contactPhone: String(r.contact_phone ?? ''),
        requiredAt: toNullableIso(r.required_at),
        status: r.status as 'active' | 'fulfilled' | 'cancelled',
        createdBy: String(r.created_by ?? ''),
        createdAt: toIso(r.created_at),
        fulfilledBy: (r.fulfilled_by as string | null) ?? null,
        fulfilledAt: toNullableIso(r.fulfilled_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blood_requests');
  }

  try {
    const noticesQuery = isEditorial
      ? query(collection(db, 'notices'), orderBy('created_at', 'desc'), limit(50))
      : query(
          collection(db, 'notices'),
          where('status', '==', 'published'),
          orderBy('created_at', 'desc'),
          limit(50),
        );
    const noticeSnap = await getDocs(noticesQuery);
    result.notices = noticeSnap.docs.map((snap) => {
      const n = snap.data();
      return {
        id: snap.id,
        title: String(n.title ?? ''),
        body: String(n.body ?? ''),
        important: n.important === true,
        status: n.status as 'draft' | 'published' | 'archived',
        createdBy: String(n.created_by ?? ''),
        createdAt: toIso(n.created_at),
        updatedBy: (n.updated_by as string | null) ?? null,
        updatedAt: toNullableIso(n.updated_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notices');
  }

  try {
    const eventsQuery = isEditorial
      ? query(collection(db, 'events'), orderBy('event_date', 'desc'), limit(50))
      : query(
          collection(db, 'events'),
          where('active', '==', true),
          orderBy('event_date', 'desc'),
          limit(50),
        );
    const eventSnap = await getDocs(eventsQuery);
    result.events = eventSnap.docs.map((snap) => {
      const e = snap.data();
      return {
        id: snap.id,
        title: String(e.title ?? ''),
        description: (e.description as string | null) ?? null,
        eventType: e.event_type as EventModel['eventType'],
        eventDate: toIso(e.event_date),
        location: (e.location as string | null) ?? null,
        coverImageUrl: (e.cover_image_url as string | null) ?? null,
        active: e.active === true,
        createdAt: toIso(e.created_at),
        createdBy: String(e.created_by ?? ''),
        updatedAt: toNullableIso(e.updated_at),
        updatedBy: (e.updated_by as string | null) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'events');
  }

  try {
    const termsSnap = await getDocs(
      query(collection(db, 'committee_terms'), limit(20)),
    );
    result.committeeTerms = termsSnap.docs.map((snap) => {
      const ct = snap.data();
      return {
        id: snap.id,
        name: String(ct.name ?? ''),
        startYear: Number(ct.start_year ?? 2025),
        endYear: Number(ct.end_year ?? 2027),
        startDate: toNullableIso(ct.start_date),
        endDate: toNullableIso(ct.end_date),
        active: ct.active === true,
        groupPhotoUrl: (ct.group_photo_url as string | null) ?? null,
        createdAt: toIso(ct.created_at),
        createdBy: String(ct.created_by ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'committee_terms');
  }

  try {
    const assignSnap = await getDocs(
      query(collection(db, 'committee_assignments'), limit(100)),
    );
    result.committeeAssignments = assignSnap.docs.map((snap) => {
      const a = snap.data();
      return {
        id: snap.id,
        userId: String(a.user_id ?? ''),
        termId: String(a.term_id ?? ''),
        position: String(a.position ?? ''),
        active: a.active === true,
        assignedAt: toIso(a.assigned_at),
        assignedBy: String(a.assigned_by ?? ''),
        endedAt: toNullableIso(a.ended_at),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'committee_assignments');
  }

  try {
    const cMediaQuery = isEditorial
      ? query(collection(db, 'committee_media'), limit(50))
      : query(collection(db, 'committee_media'), where('active', '==', true), limit(50));
    const cMediaSnap = await getDocs(cMediaQuery);
    result.committeeMedia = cMediaSnap.docs.map((snap) => {
      const m = snap.data();
      return {
        id: snap.id,
        termId: String(m.term_id ?? ''),
        imageUrl: String(m.image_url ?? ''),
        caption: (m.caption as string | null) ?? null,
        sortOrder: Number(m.sort_order ?? 0),
        active: m.active === true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'committee_media');
  }

  try {
    const eMediaQuery = isEditorial
      ? query(collection(db, 'event_media'), limit(50))
      : query(collection(db, 'event_media'), where('active', '==', true), limit(50));
    const eMediaSnap = await getDocs(eMediaQuery);
    result.eventMedia = eMediaSnap.docs.map((snap) => {
      const m = snap.data();
      return {
        id: snap.id,
        eventId: String(m.event_id ?? ''),
        imageUrl: String(m.image_url ?? ''),
        caption: (m.caption as string | null) ?? null,
        sortOrder: Number(m.sort_order ?? 0),
        active: m.active === true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'event_media');
  }

  if (hasHistory) {
    try {
      const donSnap = await getDocs(
        query(collection(db, 'donations'), limit(100)),
      );
      result.donations = donSnap.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          donorId: String(d.donor_id ?? ''),
          donorNameSnapshot: String(d.donor_name_snapshot ?? ''),
          bloodGroupSnapshot: String(d.blood_group_snapshot ?? ''),
          donationDate: toIso(d.donation_date),
          location: (d.location as string | null) ?? null,
          hospital: (d.hospital as string | null) ?? null,
          recipientName: (d.recipient_name as string | null) ?? null,
          recipientContact: (d.recipient_contact as string | null) ?? null,
          recordedBy: String(d.recorded_by ?? ''),
          createdAt: toIso(d.created_at),
          updatedAt: toNullableIso(d.updated_at),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'donations');
    }
  }

  if (isEditorial) {
    try {
      const subSnap = await getDocs(
        query(collection(db, 'donor_submissions'), limit(50)),
      );
      result.donorSubmissions = subSnap.docs.map((snap) => {
        const s = snap.data();
        const p = (s.donor_payload ?? {}) as Record<string, unknown>;
        return {
          id: snap.id,
          donor: {
            name: String(p.name ?? ''),
            phone: String(p.phone ?? ''),
            bloodGroup: String(p.blood_group ?? ''),
            gender: (p.gender as string | null) ?? null,
            photoUrl: (p.photo_url as string | null) ?? null,
            village: (p.village as string | null) ?? null,
            union: (p.union as string | null) ?? null,
            upazila: String(p.upazila ?? 'ঘাটাইল'),
            district: String(p.district ?? 'টাঙ্গাইল'),
            profession: (p.profession as string | null) ?? null,
          },
          committeeAssignmentId: (s.committee_assignment_id as string | null) ?? null,
          submittedBy: String(s.submitted_by ?? ''),
          submittedAt: toIso(s.submitted_at),
          status: s.status as DonorSubmissionModel['status'],
          approvedBy: (s.approved_by as string | null) ?? null,
          approvedAt: toNullableIso(s.approved_at),
          rejectedBy: (s.rejected_by as string | null) ?? null,
          rejectedAt: toNullableIso(s.rejected_at),
          rejectionReason: (s.rejection_reason as string | null) ?? null,
          donorId: (s.donor_id as string | null) ?? null,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'donor_submissions');
    }

    try {
      const regQuery = isBootstrapped
        ? query(
            collection(db, 'registration_requests'),
            orderBy('requested_at', 'desc'),
            limit(50),
          )
        : query(
            collection(db, 'registration_requests'),
            where('status', '==', 'pending'),
            orderBy('requested_at', 'desc'),
            limit(50),
          );
      const regSnap = await getDocs(regQuery);
      result.registrationRequests = regSnap.docs.map((snap) => {
        const r = snap.data();
        return {
          authUid: String(r.auth_uid ?? snap.id),
          name: String(r.name ?? ''),
          phone: String(r.phone ?? ''),
          email: (r.email as string | null) ?? null,
          bloodGroup: (r.blood_group as string | null) ?? null,
          profession: (r.profession as string | null) ?? null,
          address: (r.address as string | null) ?? null,
          union: (r.union as string | null) ?? null,
          village: (r.village as string | null) ?? null,
          status: r.status as RegistrationRequestModel['status'],
          requestedAt: toIso(r.requested_at),
          approvedBy: (r.approved_by as string | null) ?? null,
          approvedAt: toNullableIso(r.approved_at),
          rejectedBy: (r.rejected_by as string | null) ?? null,
          rejectedAt: toNullableIso(r.rejected_at),
          linkedUserId: (r.linked_user_id as string | null) ?? null,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'registration_requests');
    }
  }

  if (isBootstrapped) {
    try {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
      result.users = usersSnap.docs.map((snap) => {
        const u = snap.data();
        return {
          id: snap.id,
          name: String(u.name ?? ''),
          phone: String(u.phone ?? ''),
          email: (u.email as string | null) ?? null,
          bloodGroup: (u.blood_group as string | null) ?? null,
          profession: (u.profession as string | null) ?? null,
          address: (u.address as string | null) ?? null,
          photoUrl: (u.photo_url as string | null) ?? null,
          accessRole: u.access_role as AccessRole,
          active: u.active === true,
          loginEnabled: u.login_enabled === true,
          preferredLanguage: (u.preferred_language as string | null) ?? 'bn',
          createdAt: toIso(u.created_at),
          createdBy: (u.created_by as string | null) ?? null,
          updatedAt: toIso(u.updated_at),
          updatedBy: (u.updated_by as string | null) ?? null,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  }

  if (isDevAdmin) {
    try {
      const logSnap = await getDocs(
        query(collection(db, 'audit_logs'), orderBy('occurred_at', 'desc'), limit(50)),
      );
      result.auditLogs = logSnap.docs.map((snap) => {
        const l = snap.data();
        return {
          id: snap.id,
          action: String(l.action ?? ''),
          actorUserId: String(l.actor_user_id ?? ''),
          actorAuthUid: String(l.actor_auth_uid ?? ''),
          targetPath: String(l.target_path ?? ''),
          occurredAt: toIso(l.occurred_at),
          operationId: String(l.operation_id ?? ''),
          outcome: String(l.outcome ?? ''),
          changes: (l.changes as Record<string, unknown>) ?? {},
          reason: (l.reason as string | null) ?? null,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'audit_logs');
    }
  }

  try {
    const brandingSnap = await getDoc(doc(db, 'system_config', 'app_branding'));
    if (brandingSnap.exists()) {
      const b = brandingSnap.data();
      result.heroImageUrl = typeof b.hero_image_url === 'string' ? b.hero_image_url : null;
    }
  } catch {
    // Non-fatal: falls back to bundled community hero image
  }

  return result;
}

export async function seedInitialFirestoreData(adminUid: string): Promise<void> {
  const batch = writeBatch(db);
  const now = Timestamp.now();

  // Seed up to 10 compact initial records strictly via explicit admin action
  batch.set(doc(db, 'system_config', 'donor_phone_registry'), {
    ready: true,
    schema_version: 1,
  });

  const term = INITIAL_TERMS[0];
  batch.set(doc(db, 'committee_terms', term.id), {
    name: term.name.slice(0, MAX_STR_120),
    start_year: term.startYear,
    end_year: term.endYear,
    start_date: term.startDate ? Timestamp.fromDate(new Date(term.startDate)) : null,
    end_date: term.endDate ? Timestamp.fromDate(new Date(term.endDate)) : null,
    active: term.active,
    group_photo_url: null,
    created_at: now,
    created_by: adminUid,
  });

  for (const donor of INITIAL_DONORS.slice(0, 3)) {
    batch.set(doc(db, 'donors', donor.id), {
      name: donor.name.slice(0, MAX_STR_120),
      phone: donor.phone,
      blood_group: donor.bloodGroup,
      gender: donor.gender,
      photo_url: null,
      village: clip(donor.village, MAX_STR_120),
      union: clip(donor.union, MAX_STR_120),
      upazila: donor.upazila.slice(0, 80),
      district: donor.district.slice(0, 80),
      profession: clip(donor.profession, MAX_STR_120),
      linked_user_id: null,
      active: true,
      last_donated_at: donor.lastDonatedAt
        ? Timestamp.fromDate(new Date(donor.lastDonatedAt))
        : null,
      total_donations: donor.totalDonations,
      created_at: now,
      created_by: adminUid,
      updated_at: now,
      updated_by: adminUid,
    });
  }

  for (const req of INITIAL_BLOOD_REQUESTS.slice(0, 2)) {
    batch.set(doc(db, 'blood_requests', req.id), {
      blood_group: req.bloodGroup,
      patient_name: clip(req.patientName, MAX_STR_120),
      hospital: req.hospital.slice(0, MAX_STR_200),
      location: req.location.slice(0, MAX_STR_300),
      contact_name: req.contactName.slice(0, MAX_STR_120),
      contact_phone: req.contactPhone.slice(0, 20),
      required_at: req.requiredAt ? Timestamp.fromDate(new Date(req.requiredAt)) : null,
      status: req.status,
      created_by: adminUid,
      created_at: now,
      fulfilled_by: null,
      fulfilled_at: null,
    });
  }

  for (const notice of INITIAL_NOTICES.slice(0, 2)) {
    batch.set(doc(db, 'notices', notice.id), {
      title: notice.title.slice(0, MAX_STR_200),
      body: notice.body.slice(0, 5000),
      important: notice.important,
      status: notice.status,
      created_by: adminUid,
      created_at: now,
      updated_by: null,
      updated_at: null,
    });
  }

  const event = INITIAL_EVENTS[0];
  batch.set(doc(db, 'events', event.id), {
    title: event.title.slice(0, MAX_STR_200),
    description: clip(event.description, 5000),
    event_type: event.eventType,
    event_date: Timestamp.fromDate(new Date(event.eventDate)),
    location: clip(event.location, MAX_STR_300),
    cover_image_url: null,
    active: event.active,
    created_at: now,
    created_by: adminUid,
    updated_at: null,
    updated_by: null,
  });

  const don = INITIAL_DONATIONS[0];
  batch.set(doc(db, 'donations', don.id), {
    donor_id: don.donorId,
    donor_name_snapshot: don.donorNameSnapshot.slice(0, MAX_STR_120),
    blood_group_snapshot: don.bloodGroupSnapshot,
    donation_date: Timestamp.fromDate(new Date(don.donationDate)),
    location: clip(don.location, MAX_STR_300),
    hospital: clip(don.hospital, MAX_STR_200),
    recipient_name: clip(don.recipientName, MAX_STR_120),
    recipient_contact: clip(don.recipientContact, MAX_STR_120),
    recorded_by: adminUid,
    created_at: now,
    updated_at: null,
  });

  const log = INITIAL_AUDIT_LOGS[0];
  batch.set(doc(db, 'audit_logs', `seed-${Date.now()}`), {
    action: 'system.seed',
    actor_user_id: adminUid,
    actor_auth_uid: adminUid,
    target_path: 'system_config/donor_phone_registry',
    occurred_at: now,
    operation_id: `op-seed-${Date.now()}`,
    outcome: 'success',
    changes: { seeded_collections: 7 },
    reason: log.reason ?? 'Initial starter seed for isolated AI Studio database',
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
  }
}

export async function remoteCreateBloodRequest(
  id: string,
  input: {
    bloodGroup: string;
    patientName: string | null;
    hospital: string;
    location: string;
    contactName: string;
    contactPhone: string;
    requiredAt: string | null;
    createdBy: string;
  },
): Promise<void> {
  const path = `blood_requests/${id}`;
  try {
    await setDoc(doc(db, 'blood_requests', id), {
      blood_group: input.bloodGroup,
      patient_name: clip(input.patientName, MAX_STR_120),
      hospital: input.hospital.trim().slice(0, MAX_STR_200),
      location: input.location.trim().slice(0, MAX_STR_300),
      contact_name: input.contactName.trim().slice(0, MAX_STR_120),
      contact_phone: input.contactPhone.trim().slice(0, 20),
      required_at: input.requiredAt ? Timestamp.fromDate(new Date(input.requiredAt)) : null,
      status: 'active',
      created_by: input.createdBy,
      created_at: serverTimestamp(),
      fulfilled_by: null,
      fulfilled_at: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function remoteSubmitDonor(
  id: string,
  payload: {
    name: string;
    phone: string;
    bloodGroup: string;
    gender: string | null;
    village: string | null;
    union: string | null;
    profession: string | null;
  },
  committeeAssignmentId: string | null,
  submittedBy: string,
): Promise<void> {
  const path = `donor_submissions/${id}`;
  try {
    await setDoc(doc(db, 'donor_submissions', id), {
      donor_payload: {
        name: payload.name.trim().slice(0, MAX_STR_120),
        phone: payload.phone,
        blood_group: payload.bloodGroup,
        gender: payload.gender || null,
        photo_url: null,
        village: clip(payload.village, MAX_STR_120),
        union: clip(payload.union, MAX_STR_120),
        upazila: 'ঘাটাইল',
        district: 'টাঙ্গাইল',
        profession: clip(payload.profession, MAX_STR_120),
      },
      committee_assignment_id: committeeAssignmentId,
      submitted_by: submittedBy,
      submitted_at: serverTimestamp(),
      status: 'pending',
      approved_by: null,
      approved_at: null,
      rejected_by: null,
      rejected_at: null,
      rejection_reason: null,
      donor_id: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function remoteUpdateDonor(
  donorId: string,
  input: {
    name: string;
    bloodGroup: string;
    gender: string | null;
    village: string | null;
    union: string | null;
    profession: string | null;
  },
  updatedBy: string,
): Promise<void> {
  const path = `donors/${donorId}`;
  try {
    await updateDoc(doc(db, 'donors', donorId), {
      name: input.name.trim().slice(0, MAX_STR_120),
      blood_group: input.bloodGroup,
      gender: input.gender || null,
      village: clip(input.village, MAX_STR_120),
      union: clip(input.union, MAX_STR_120),
      profession: clip(input.profession, MAX_STR_120),
      updated_at: serverTimestamp(),
      updated_by: updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function remoteApproveDonorSubmission(
  submissionId: string,
  approverId: string,
): Promise<'ok' | 'duplicate'> {
  const subRef = doc(db, 'donor_submissions', submissionId);
  try {
    const outcome = await runTransaction(db, async (tx) => {
      const subSnap = await tx.get(subRef);
      if (!subSnap.exists()) throw new Error('Submission not found');
      const s = subSnap.data();
      const p = s.donor_payload as Record<string, string | null>;
      const phone = String(p.phone ?? '');
      const keyRef = doc(db, 'donor_phone_keys', phone);
      const keySnap = await tx.get(keyRef);
      if (keySnap.exists()) return 'duplicate' as const;

      tx.update(subRef, {
        status: 'approved',
        approved_by: approverId,
        approved_at: serverTimestamp(),
        donor_id: submissionId,
      });
      tx.set(keyRef, {
        phone,
        donor_id: submissionId,
        reserved_at: serverTimestamp(),
        reserved_by: approverId,
      });
      tx.set(doc(db, 'donors', submissionId), {
        name: p.name,
        phone,
        blood_group: p.blood_group,
        gender: p.gender ?? null,
        photo_url: p.photo_url ?? null,
        village: p.village ?? null,
        union: p.union ?? null,
        upazila: p.upazila ?? 'ঘাটাইল',
        district: p.district ?? 'টাঙ্গাইল',
        profession: p.profession ?? null,
        linked_user_id: null,
        active: true,
        last_donated_at: null,
        total_donations: 0,
        created_at: serverTimestamp(),
        created_by: String(s.submitted_by),
        updated_at: serverTimestamp(),
        updated_by: approverId,
      });
      return 'ok' as const;
    });
    return outcome;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `donor_submissions/${submissionId}`);
  }
}

export async function remoteRejectDonorSubmission(
  submissionId: string,
  approverId: string,
  reason: string,
): Promise<void> {
  const path = `donor_submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'donor_submissions', submissionId), {
      status: 'rejected',
      rejected_by: approverId,
      rejected_at: serverTimestamp(),
      rejection_reason: reason.trim().slice(0, MAX_STR_500),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function remoteUpdateOwnProfile(
  userId: string,
  input: {
    name: string;
    email: string | null;
    bloodGroup: string | null;
    profession: string | null;
    address: string | null;
    preferredLanguage: string | null;
    syncDirectory?: boolean;
  },
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const batch = writeBatch(db);
    const trimmedName = input.name.trim().slice(0, MAX_STR_120);
    const trimmedBlood = clip(input.bloodGroup, 5);
    const trimmedProfession = clip(input.profession, MAX_STR_120);

    batch.update(doc(db, 'users', userId), {
      name: trimmedName,
      email: clip(input.email, 160),
      blood_group: trimmedBlood,
      profession: trimmedProfession,
      address: clip(input.address, MAX_STR_300),
      preferred_language: input.preferredLanguage === 'en' ? 'en' : 'bn',
      updated_at: serverTimestamp(),
      updated_by: userId,
    });
    if (input.syncDirectory !== false) {
      batch.update(doc(db, 'user_directory', userId), {
        name: trimmedName,
        blood_group: trimmedBlood,
        profession: trimmedProfession,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function remoteUpdateOwnPhoto(
  userId: string,
  photoUrl: string | null,
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const cleanUrl = photoUrl ? photoUrl.trim().slice(0, 2048) : null;
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', userId), {
      photo_url: cleanUrl,
      updated_at: serverTimestamp(),
      updated_by: userId,
    });
    batch.update(doc(db, 'user_directory', userId), {
      photo_url: cleanUrl,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function remoteUpdateCommitteeGroupPhoto(
  termId: string,
  groupPhotoUrl: string | null,
): Promise<void> {
  const path = `committee_terms/${termId}`;
  try {
    await updateDoc(doc(db, 'committee_terms', termId), {
      group_photo_url: groupPhotoUrl ? groupPhotoUrl.trim().slice(0, 2048) : null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function remoteAddCommitteeMedia(
  id: string,
  input: {
    termId: string;
    imageUrl: string;
    caption: string | null;
    sortOrder: number;
    uploadedBy: string;
  },
): Promise<void> {
  const path = `committee_media/${id}`;
  try {
    await setDoc(doc(db, 'committee_media', id), {
      term_id: input.termId,
      image_url: input.imageUrl.trim().slice(0, 2048),
      caption: clip(input.caption, MAX_STR_200),
      sort_order: Math.max(0, Math.floor(input.sortOrder)),
      active: true,
      uploaded_at: serverTimestamp(),
      uploaded_by: input.uploadedBy.slice(0, 128),
      provider: 'external_url',
      provider_public_id: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function remoteUpdateEventCoverPhoto(
  eventId: string,
  coverImageUrl: string | null,
  updatedBy: string,
): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await updateDoc(doc(db, 'events', eventId), {
      cover_image_url: coverImageUrl ? coverImageUrl.trim().slice(0, 2048) : null,
      updated_at: serverTimestamp(),
      updated_by: updatedBy.slice(0, 128),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function remoteAddEventMedia(
  id: string,
  input: {
    eventId: string;
    imageUrl: string;
    caption: string | null;
    sortOrder: number;
    uploadedBy: string;
  },
): Promise<void> {
  const path = `event_media/${id}`;
  try {
    await setDoc(doc(db, 'event_media', id), {
      event_id: input.eventId,
      image_url: input.imageUrl.trim().slice(0, 2048),
      caption: clip(input.caption, MAX_STR_200),
      sort_order: Math.max(0, Math.floor(input.sortOrder)),
      active: true,
      uploaded_at: serverTimestamp(),
      uploaded_by: input.uploadedBy.slice(0, 128),
      provider: 'external_url',
      provider_public_id: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function remoteUpdateHeroBanner(
  heroImageUrl: string | null,
  updatedBy: string,
): Promise<void> {
  const path = 'system_config/app_branding';
  try {
    await setDoc(doc(db, 'system_config', 'app_branding'), {
      hero_image_url: heroImageUrl ? heroImageUrl.trim().slice(0, 2048) : null,
      updated_at: serverTimestamp(),
      updated_by: updatedBy.slice(0, 128),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function makeAuditDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function buildAuditEntry(params: {
  action: string;
  actorUid: string;
  targetPath: string;
  changes: Record<string, unknown>;
  reason?: string | null;
}) {
  return {
    action: params.action.slice(0, 100),
    actor_user_id: params.actorUid.slice(0, 128),
    actor_auth_uid: params.actorUid.slice(0, 128),
    target_path: params.targetPath.slice(0, 300),
    occurred_at: serverTimestamp(),
    operation_id: `op-${Date.now()}`.slice(0, 128),
    outcome: 'success',
    changes: params.changes,
    reason: clip(params.reason ?? null, MAX_STR_500),
  };
}

export async function remoteGetOwnRegistrationRequest(
  uid: string,
): Promise<RegistrationRequestModel | null> {
  try {
    const snap = await getDoc(doc(db, 'registration_requests', uid));
    if (!snap.exists()) return null;
    const r = snap.data();
    return {
      authUid: String(r.auth_uid ?? snap.id),
      name: String(r.name ?? ''),
      phone: String(r.phone ?? ''),
      email: (r.email as string | null) ?? null,
      bloodGroup: (r.blood_group as string | null) ?? null,
      profession: (r.profession as string | null) ?? null,
      address: (r.address as string | null) ?? null,
      union: (r.union as string | null) ?? null,
      village: (r.village as string | null) ?? null,
      status: r.status as RegistrationRequestModel['status'],
      requestedAt: toIso(r.requested_at),
      approvedBy: (r.approved_by as string | null) ?? null,
      approvedAt: toNullableIso(r.approved_at),
      rejectedBy: (r.rejected_by as string | null) ?? null,
      rejectedAt: toNullableIso(r.rejected_at),
      linkedUserId: (r.linked_user_id as string | null) ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `registration_requests/${uid}`);
  }
}

export async function remoteSubmitRegistrationRequest(
  uid: string,
  input: {
    name: string;
    phone: string;
    email: string | null;
    bloodGroup: string | null;
    profession: string | null;
    address: string | null;
    union: string;
    village: string;
  },
): Promise<void> {
  const path = `registration_requests/${uid}`;
  try {
    await setDoc(doc(db, 'registration_requests', uid), {
      auth_uid: uid,
      name: input.name.trim().slice(0, MAX_STR_120),
      phone: input.phone,
      email: clip(input.email, 160),
      blood_group: clip(input.bloodGroup, 5),
      profession: clip(input.profession, MAX_STR_120),
      address: clip(input.address, MAX_STR_300),
      union: input.union.trim().slice(0, MAX_STR_120),
      village: input.village.trim().slice(0, MAX_STR_120),
      status: 'pending',
      requested_at: serverTimestamp(),
      approved_by: null,
      approved_at: null,
      rejected_by: null,
      rejected_at: null,
      linked_user_id: null,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function remoteApproveRegistrationRequest(
  req: RegistrationRequestModel,
  accessRole: AccessRole,
  adminUid: string,
  newUserId: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    batch.set(doc(db, 'users', newUserId), {
      name: req.name.trim().slice(0, MAX_STR_120),
      phone: req.phone,
      email: clip(req.email, 160),
      blood_group: clip(req.bloodGroup, 5),
      profession: clip(req.profession, MAX_STR_120),
      address: clip(req.address, MAX_STR_300),
      photo_url: null,
      access_role: accessRole,
      active: true,
      login_enabled: true,
      preferred_language: 'bn',
      created_at: now,
      created_by: adminUid.slice(0, 128),
      updated_at: now,
      updated_by: adminUid.slice(0, 128),
    });

    batch.set(doc(db, 'user_directory', newUserId), {
      name: req.name.trim().slice(0, MAX_STR_120),
      phone: req.phone,
      blood_group: clip(req.bloodGroup, 5),
      profession: clip(req.profession, MAX_STR_120),
      photo_url: null,
      active: true,
    });

    batch.set(doc(db, 'auth_links', req.authUid), {
      user_id: newUserId,
      active: true,
      created_at: now,
      created_by: adminUid.slice(0, 128),
    });

    batch.update(doc(db, 'registration_requests', req.authUid), {
      status: 'approved',
      approved_by: adminUid.slice(0, 128),
      approved_at: now,
      linked_user_id: newUserId,
    });

    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('reg-app')),
      buildAuditEntry({
        action: 'registration.approve',
        actorUid: adminUid,
        targetPath: `registration_requests/${req.authUid}`,
        changes: { role: accessRole, linked_user_id: newUserId },
        reason: `Approved and linked as ${accessRole}`,
      }),
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registration_requests/${req.authUid}`);
  }
}

export async function remoteRejectRegistrationRequest(
  authUid: string,
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'registration_requests', authUid), {
      status: 'rejected',
      rejected_by: adminUid.slice(0, 128),
      rejected_at: serverTimestamp(),
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('reg-rej')),
      buildAuditEntry({
        action: 'registration.reject',
        actorUid: adminUid,
        targetPath: `registration_requests/${authUid}`,
        changes: { status: 'rejected' },
        reason: 'Rejected from registration review UI',
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `registration_requests/${authUid}`);
  }
}

export async function remoteUpdateUserAccess(
  userId: string,
  input: {
    accessRole: AccessRole;
    active: boolean;
    loginEnabled: boolean;
    photoUrl?: string | null;
  },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const userPatch: Record<string, unknown> = {
      access_role: input.accessRole,
      active: input.active,
      login_enabled: input.loginEnabled,
      updated_at: serverTimestamp(),
      updated_by: adminUid.slice(0, 128),
    };
    const dirPatch: Record<string, unknown> = {
      active: input.active,
    };
    if (input.photoUrl !== undefined) {
      userPatch.photo_url = input.photoUrl ? input.photoUrl.trim().slice(0, 2048) : null;
      dirPatch.photo_url = input.photoUrl ? input.photoUrl.trim().slice(0, 2048) : null;
    }

    batch.update(doc(db, 'users', userId), userPatch);
    batch.update(doc(db, 'user_directory', userId), dirPatch);
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('user-role')),
      buildAuditEntry({
        action: 'user.access_update',
        actorUid: adminUid,
        targetPath: `users/${userId}`,
        changes: {
          access_role: input.accessRole,
          active: input.active,
          login_enabled: input.loginEnabled,
        },
        reason: 'Updated member role or account access in UI',
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
  }
}

export async function remoteCreateNotice(
  id: string,
  input: { title: string; body: string; important: boolean; status: NoticeModel['status'] },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'notices', id), {
      title: input.title.trim().slice(0, MAX_STR_200),
      body: input.body.trim().slice(0, 5000),
      important: input.important,
      status: input.status,
      created_by: adminUid.slice(0, 128),
      created_at: serverTimestamp(),
      updated_by: null,
      updated_at: null,
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('not-create')),
      buildAuditEntry({
        action: 'notice.create',
        actorUid: adminUid,
        targetPath: `notices/${id}`,
        changes: { status: input.status, important: input.important },
        reason: input.title.trim().slice(0, 120),
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `notices/${id}`);
  }
}

export async function remoteUpdateNotice(
  id: string,
  input: { title: string; body: string; important: boolean; status: NoticeModel['status'] },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'notices', id), {
      title: input.title.trim().slice(0, MAX_STR_200),
      body: input.body.trim().slice(0, 5000),
      important: input.important,
      status: input.status,
      updated_by: adminUid.slice(0, 128),
      updated_at: serverTimestamp(),
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('not-upd')),
      buildAuditEntry({
        action: 'notice.update',
        actorUid: adminUid,
        targetPath: `notices/${id}`,
        changes: { status: input.status, important: input.important },
        reason: input.title.trim().slice(0, 120),
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `notices/${id}`);
  }
}

export async function remoteCreateEvent(
  id: string,
  input: {
    title: string;
    description: string | null;
    eventType: EventModel['eventType'];
    eventDate: string;
    location: string | null;
    coverImageUrl: string | null;
    active: boolean;
  },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'events', id), {
      title: input.title.trim().slice(0, MAX_STR_200),
      description: clip(input.description, 5000),
      event_type: input.eventType,
      event_date: Timestamp.fromDate(new Date(input.eventDate)),
      location: clip(input.location, MAX_STR_300),
      cover_image_url: input.coverImageUrl ? input.coverImageUrl.trim().slice(0, 2048) : null,
      active: input.active,
      created_at: serverTimestamp(),
      created_by: adminUid.slice(0, 128),
      updated_at: null,
      updated_by: null,
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('evt-create')),
      buildAuditEntry({
        action: 'event.create',
        actorUid: adminUid,
        targetPath: `events/${id}`,
        changes: { event_type: input.eventType, active: input.active },
        reason: input.title.trim().slice(0, 120),
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `events/${id}`);
  }
}

export async function remoteUpdateEvent(
  id: string,
  input: {
    title: string;
    description: string | null;
    eventType: EventModel['eventType'];
    eventDate: string;
    location: string | null;
    coverImageUrl: string | null;
    active: boolean;
  },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'events', id), {
      title: input.title.trim().slice(0, MAX_STR_200),
      description: clip(input.description, 5000),
      event_type: input.eventType,
      event_date: Timestamp.fromDate(new Date(input.eventDate)),
      location: clip(input.location, MAX_STR_300),
      cover_image_url: input.coverImageUrl ? input.coverImageUrl.trim().slice(0, 2048) : null,
      active: input.active,
      updated_at: serverTimestamp(),
      updated_by: adminUid.slice(0, 128),
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('evt-upd')),
      buildAuditEntry({
        action: 'event.update',
        actorUid: adminUid,
        targetPath: `events/${id}`,
        changes: { event_type: input.eventType, active: input.active },
        reason: input.title.trim().slice(0, 120),
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `events/${id}`);
  }
}

export async function remoteCreateCommitteeTerm(
  id: string,
  input: { name: string; startYear: number; endYear: number; active: boolean },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'committee_terms', id), {
      name: input.name.trim().slice(0, MAX_STR_120),
      start_year: Math.floor(input.startYear),
      end_year: Math.floor(input.endYear),
      start_date: null,
      end_date: null,
      active: input.active,
      group_photo_url: null,
      created_at: serverTimestamp(),
      created_by: adminUid.slice(0, 128),
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('term-create')),
      buildAuditEntry({
        action: 'committee_term.create',
        actorUid: adminUid,
        targetPath: `committee_terms/${id}`,
        changes: { start_year: input.startYear, end_year: input.endYear, active: input.active },
        reason: input.name.trim().slice(0, 120),
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `committee_terms/${id}`);
  }
}

export async function remoteCreateCommitteeAssignment(
  id: string,
  input: { userId: string; termId: string; position: string },
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'committee_assignments', id), {
      user_id: input.userId,
      term_id: input.termId,
      position: input.position.trim().slice(0, MAX_STR_120),
      active: true,
      assigned_at: serverTimestamp(),
      assigned_by: adminUid.slice(0, 128),
      ended_at: null,
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('asgn-create')),
      buildAuditEntry({
        action: 'committee_assignment.create',
        actorUid: adminUid,
        targetPath: `committee_assignments/${id}`,
        changes: { user_id: input.userId, term_id: input.termId, position: input.position },
        reason: 'Assigned committee position from UI',
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `committee_assignments/${id}`);
  }
}

export async function remoteToggleCommitteeAssignment(
  id: string,
  position: string,
  active: boolean,
  adminUid: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'committee_assignments', id), {
      position: position.trim().slice(0, MAX_STR_120),
      active,
      ended_at: active ? null : serverTimestamp(),
    });
    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('asgn-upd')),
      buildAuditEntry({
        action: 'committee_assignment.update',
        actorUid: adminUid,
        targetPath: `committee_assignments/${id}`,
        changes: { active, position },
        reason: active ? 'Reactivated assignment' : 'Ended assignment',
      }),
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `committee_assignments/${id}`);
  }
}

export async function remoteUpdateBloodRequestStatus(
  id: string,
  status: 'fulfilled' | 'cancelled',
  actorId: string,
  writeAudit: boolean,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'blood_requests', id), {
      status,
      fulfilled_by: actorId.slice(0, 128),
      fulfilled_at: serverTimestamp(),
    });
    if (writeAudit) {
      batch.set(
        doc(db, 'audit_logs', makeAuditDocId('req-stat')),
        buildAuditEntry({
          action: `blood_request.${status}`,
          actorUid: actorId,
          targetPath: `blood_requests/${id}`,
          changes: { status },
          reason: `Marked blood request as ${status}`,
        }),
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `blood_requests/${id}`);
  }
}

export async function remoteRecordDonation(
  donationId: string,
  donor: DonorModel,
  input: {
    donationDate: string;
    hospital: string | null;
    location: string | null;
    recipientName: string | null;
    recipientContact: string | null;
  },
  adminUid: string,
): Promise<void> {
  try {
    const donationTs = Timestamp.fromDate(new Date(input.donationDate));
    const batch = writeBatch(db);
    batch.set(doc(db, 'donations', donationId), {
      donor_id: donor.id,
      donor_name_snapshot: donor.name.slice(0, MAX_STR_120),
      blood_group_snapshot: donor.bloodGroup,
      donation_date: donationTs,
      location: clip(input.location, MAX_STR_300),
      hospital: clip(input.hospital, MAX_STR_200),
      recipient_name: clip(input.recipientName, MAX_STR_120),
      recipient_contact: clip(input.recipientContact, MAX_STR_120),
      recorded_by: adminUid.slice(0, 128),
      created_at: serverTimestamp(),
      updated_at: null,
    });

    const latestExisting = donor.lastDonatedAt ? new Date(donor.lastDonatedAt).getTime() : 0;
    const incomingTime = new Date(input.donationDate).getTime();
    const shouldAdvanceDate = incomingTime >= latestExisting;

    batch.update(doc(db, 'donors', donor.id), {
      total_donations: donor.totalDonations + 1,
      last_donated_at: shouldAdvanceDate
        ? donationTs
        : donor.lastDonatedAt
          ? Timestamp.fromDate(new Date(donor.lastDonatedAt))
          : donationTs,
      updated_at: serverTimestamp(),
      updated_by: adminUid.slice(0, 128),
    });

    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('don-rec')),
      buildAuditEntry({
        action: 'donation.record',
        actorUid: adminUid,
        targetPath: `donations/${donationId}`,
        changes: { donor_id: donor.id, blood_group: donor.bloodGroup },
        reason: `Recorded donation for ${donor.name}`,
      }),
    );

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `donations/${donationId}`);
  }
}

export async function remoteUpdateDonorPhoto(
  donorId: string,
  photoUrl: string | null,
  updatedBy: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'donors', donorId), {
      photo_url: photoUrl ? photoUrl.trim().slice(0, 2048) : null,
      updated_at: serverTimestamp(),
      updated_by: updatedBy.slice(0, 128),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donors/${donorId}`);
  }
}

export async function remoteImportOfficialCommittee2025(adminUid: string): Promise<number> {
  const rows = committeeRaw as OfficialCommitteeRow[];
  const term = INITIAL_TERMS[0];
  try {
    const [termSnap, usersSnap, dirSnap, assignSnap] = await Promise.all([
      getDoc(doc(db, 'committee_terms', term.id)),
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'user_directory'), limit(100))),
      getDocs(query(collection(db, 'committee_assignments'), limit(100))),
    ]);

    const existingUsers = new Set(usersSnap.docs.map((d) => d.id));
    const existingDirs = new Set(dirSnap.docs.map((d) => d.id));
    const existingAssigns = new Set(assignSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    const now = serverTimestamp();

    if (!termSnap.exists()) {
      batch.set(doc(db, 'committee_terms', term.id), {
        name: term.name.slice(0, MAX_STR_120),
        start_year: term.startYear,
        end_year: term.endYear,
        start_date: term.startDate ? Timestamp.fromDate(new Date(term.startDate)) : null,
        end_date: term.endDate ? Timestamp.fromDate(new Date(term.endDate)) : null,
        active: true,
        group_photo_url: null,
        created_at: now,
        created_by: adminUid.slice(0, 128),
      });
    } else {
      batch.update(doc(db, 'committee_terms', term.id), {
        name: term.name.slice(0, MAX_STR_120),
        start_year: term.startYear,
        end_year: term.endYear,
        active: true,
      });
    }

    for (const row of rows) {
      const serial = String(row.serial).padStart(3, '0');
      const userId = `committee-2025-2027-${serial}`;
      const assignId = `2025-2027-${serial}`;

      if (!existingUsers.has(userId)) {
        batch.set(doc(db, 'users', userId), {
          name: row.name.trim().slice(0, MAX_STR_120),
          phone: row.phone,
          email: null,
          blood_group: row.blood_group,
          profession: clip(row.profession, MAX_STR_120),
          address: null,
          photo_url: null,
          access_role: row.access_role,
          active: true,
          login_enabled: true,
          preferred_language: 'bn',
          created_at: now,
          created_by: adminUid.slice(0, 128),
          updated_at: now,
          updated_by: adminUid.slice(0, 128),
        });
      } else {
        batch.update(doc(db, 'users', userId), {
          name: row.name.trim().slice(0, MAX_STR_120),
          blood_group: row.blood_group,
          profession: clip(row.profession, MAX_STR_120),
          access_role: row.access_role,
          active: true,
          updated_at: now,
          updated_by: adminUid.slice(0, 128),
        });
      }

      if (!existingDirs.has(userId)) {
        batch.set(doc(db, 'user_directory', userId), {
          name: row.name.trim().slice(0, MAX_STR_120),
          phone: row.phone,
          blood_group: row.blood_group,
          profession: clip(row.profession, MAX_STR_120),
          photo_url: null,
          active: true,
        });
      } else {
        batch.update(doc(db, 'user_directory', userId), {
          name: row.name.trim().slice(0, MAX_STR_120),
          phone: row.phone,
          blood_group: row.blood_group,
          profession: clip(row.profession, MAX_STR_120),
          active: true,
        });
      }

      if (!existingAssigns.has(assignId)) {
        batch.set(doc(db, 'committee_assignments', assignId), {
          user_id: userId,
          term_id: term.id,
          position: row.position.trim().slice(0, MAX_STR_120),
          active: true,
          assigned_at: now,
          assigned_by: adminUid.slice(0, 128),
          ended_at: null,
        });
      } else {
        batch.update(doc(db, 'committee_assignments', assignId), {
          position: row.position.trim().slice(0, MAX_STR_120),
          active: true,
          ended_at: null,
        });
      }
    }

    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('comm-import')),
      buildAuditEntry({
        action: 'committee_term.import',
        actorUid: adminUid,
        targetPath: `committee_terms/${term.id}`,
        changes: { member_count: rows.length },
        reason: 'Official 2025-2027 51-member committee verified and synced from UI',
      }),
    );

    await batch.commit();
    return rows.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `committee_terms/${term.id}`);
  }
}

export interface ProvisionMemberLoginInput {
  existingUserId?: string | null;
  name: string;
  phone: string;
  password: string;
  email?: string | null;
  bloodGroup?: string | null;
  profession?: string | null;
  accessRole: AccessRole;
}

export async function remoteProvisionMemberLogin(
  input: ProvisionMemberLoginInput,
  adminUid: string,
): Promise<{ userId: string; authUid: string }> {
  const secondaryAuth = getSecondaryAuth();
  const authEmail = phoneToAuthEmail(input.phone);

  let createdUid: string;
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, authEmail, input.password);
    createdUid = cred.user.uid;
  } finally {
    await firebaseSignOut(secondaryAuth).catch(() => {});
  }

  const userId =
    input.existingUserId?.trim() ||
    `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();

    if (!input.existingUserId) {
      batch.set(doc(db, 'users', userId), {
        name: input.name.trim().slice(0, MAX_STR_120),
        phone: input.phone.trim(),
        email: clip(input.email ?? null, 160),
        blood_group: input.bloodGroup || null,
        profession: clip(input.profession ?? null, MAX_STR_120),
        address: null,
        photo_url: null,
        access_role: input.accessRole,
        active: true,
        login_enabled: true,
        preferred_language: 'bn',
        created_at: now,
        created_by: adminUid.slice(0, 128),
        updated_at: now,
        updated_by: adminUid.slice(0, 128),
      });

      batch.set(doc(db, 'user_directory', userId), {
        name: input.name.trim().slice(0, MAX_STR_120),
        phone: input.phone.trim(),
        blood_group: input.bloodGroup || null,
        profession: clip(input.profession ?? null, MAX_STR_120),
        photo_url: null,
        active: true,
      });
    } else {
      batch.update(doc(db, 'users', userId), {
        access_role: input.accessRole,
        active: true,
        login_enabled: true,
        updated_at: now,
        updated_by: adminUid.slice(0, 128),
      });
      batch.update(doc(db, 'user_directory', userId), {
        active: true,
      });
    }

    batch.set(doc(db, 'auth_links', createdUid), {
      user_id: userId,
      active: true,
      created_at: now,
      created_by: adminUid.slice(0, 128),
    });

    batch.set(
      doc(db, 'audit_logs', makeAuditDocId('user-login')),
      buildAuditEntry({
        action: 'user.provision_login',
        actorUid: adminUid,
        targetPath: `users/${userId}`,
        changes: {
          access_role: input.accessRole,
          linked_existing: Boolean(input.existingUserId),
        },
        reason: 'Created phone + password login credential via admin UI',
      }),
    );

    await batch.commit();
    return { userId, authUid: createdUid };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `auth_links/${createdUid}`);
  }
}




