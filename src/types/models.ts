export type AccessRole =
  | 'developer_admin'
  | 'leader'
  | 'executive'
  | 'committee'
  | 'member';

export type LanguageCode = 'bn' | 'en';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type Gender = 'male' | 'female' | 'other';

export interface UserModel {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  bloodGroup: BloodGroup | string | null;
  profession: string | null;
  address: string | null;
  photoUrl: string | null;
  accessRole: AccessRole;
  active: boolean;
  loginEnabled: boolean;
  preferredLanguage: LanguageCode | string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface UserDirectoryModel {
  id: string;
  name: string;
  phone: string;
  bloodGroup: string | null;
  profession: string | null;
  photoUrl: string | null;
  active: boolean;
}

export interface DonorModel {
  id: string;
  name: string;
  phone: string;
  bloodGroup: BloodGroup | string;
  gender: Gender | string | null;
  photoUrl: string | null;
  village: string | null;
  union: string | null;
  upazila: string;
  district: string;
  profession: string | null;
  linkedUserId: string | null;
  active: boolean;
  lastDonatedAt: string | null;
  totalDonations: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface DonorPayload {
  name: string;
  phone: string;
  bloodGroup: string;
  gender: string | null;
  photoUrl: string | null;
  village: string | null;
  union: string | null;
  upazila: string;
  district: string;
  profession: string | null;
}

export interface DonorSubmissionModel {
  id: string;
  donor: DonorPayload;
  committeeAssignmentId: string | null;
  submittedBy: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy: string | null;
  approvedAt: string | null;
  rejectedBy: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  donorId: string | null;
}

export interface BloodRequestModel {
  id: string;
  bloodGroup: string;
  patientName: string | null;
  hospital: string;
  location: string;
  contactName: string;
  contactPhone: string;
  requiredAt: string | null;
  status: 'active' | 'fulfilled' | 'cancelled';
  createdBy: string;
  createdAt: string;
  fulfilledBy: string | null;
  fulfilledAt: string | null;
}

export interface DonationModel {
  id: string;
  donorId: string;
  donorNameSnapshot: string;
  bloodGroupSnapshot: string;
  donationDate: string;
  location: string | null;
  hospital: string | null;
  recipientName: string | null;
  recipientContact: string | null;
  recordedBy: string;
  createdAt: string;
  updatedAt: string | null;
}

export type EventType =
  | 'meeting'
  | 'blood_donation_campaign'
  | 'awareness_program'
  | 'social_activity'
  | 'celebration'
  | 'emergency_activity'
  | 'other';

export interface EventModel {
  id: string;
  title: string;
  description: string | null;
  eventType: EventType;
  eventDate: string;
  location: string | null;
  coverImageUrl: string | null;
  active: boolean;
  createdAt: string;
  createdBy: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface EventMediaModel {
  id: string;
  eventId: string;
  imageUrl: string;
  caption: string | null;
  sortOrder: number;
  active: boolean;
}

export interface NoticeModel {
  id: string;
  title: string;
  body: string;
  important: boolean;
  status: 'draft' | 'published' | 'archived';
  createdBy: string;
  createdAt: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface CommitteeTermModel {
  id: string;
  name: string;
  startYear: number;
  endYear: number;
  startDate: string | null;
  endDate: string | null;
  active: boolean;
  groupPhotoUrl: string | null;
  createdAt: string;
  createdBy: string;
}

export interface CommitteeAssignmentModel {
  id: string;
  userId: string;
  termId: string;
  position: string;
  active: boolean;
  assignedAt: string;
  assignedBy: string;
  endedAt: string | null;
}

export interface CommitteeMediaModel {
  id: string;
  termId: string;
  imageUrl: string;
  caption: string | null;
  sortOrder: number;
  active: boolean;
}

export interface CommitteeMemberModel {
  assignment: CommitteeAssignmentModel;
  directory: UserDirectoryModel | null;
}

export interface CommitteeRoster {
  term: CommitteeTermModel;
  members: CommitteeMemberModel[];
  gallery: CommitteeMediaModel[];
  isBundledPreview: boolean;
}

export interface RegistrationRequestModel {
  authUid: string;
  name: string;
  phone: string;
  email: string | null;
  bloodGroup: string | null;
  profession: string | null;
  address: string | null;
  union: string | null;
  village: string | null;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectedBy: string | null;
  rejectedAt: string | null;
  linkedUserId: string | null;
}

export interface AuditLogModel {
  id: string;
  action: string;
  actorUserId: string;
  actorAuthUid: string;
  targetPath: string;
  occurredAt: string;
  operationId: string;
  outcome: string;
  changes: Record<string, unknown>;
  reason: string | null;
}

export interface OfficialCommitteeRow {
  serial: number;
  position: string;
  name: string;
  phone: string;
  profession: string;
  blood_group: string;
  access_role: AccessRole;
}

export type MainTab = 'home' | 'donors' | 'requests' | 'committee' | 'profile';

export type ScreenRoute =
  | { name: 'tabs'; tab: MainTab }
  | { name: 'add_donor'; editingDonorId?: string }
  | { name: 'new_blood_request' }
  | { name: 'donation_history' }
  | { name: 'member_directory' }
  | { name: 'ranklist' }
  | { name: 'events' }
  | { name: 'event_detail'; eventId: string }
  | { name: 'notices' }
  | { name: 'notice_detail'; noticeId: string }
  | { name: 'pending_registrations' }
  | { name: 'pending_donor_approvals' }
  | { name: 'audit_history' }
  | { name: 'past_committees' }
  | { name: 'past_committee_detail'; termId: string }
  | { name: 'user_guide'; initialTab?: 'testing' | 'presentation' | 'video' };
