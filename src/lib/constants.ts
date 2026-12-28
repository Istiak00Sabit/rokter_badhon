import type { AccessRole, LanguageCode } from '../types/models';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export const GENDERS = ['male', 'female', 'other'] as const;

export const ACCESS_ROLES: AccessRole[] = [
  'developer_admin',
  'leader',
  'executive',
  'committee',
  'member',
];

export const UPAZILA_BN = 'ঘাটাইল';
export const DISTRICT_BN = 'টাঙ্গাইল';
export const UPAZILA_EN = 'Ghatail';
export const DISTRICT_EN = 'Tangail';

export function canViewDonationHistory(role?: AccessRole | null): boolean {
  return role === 'developer_admin' || role === 'leader' || role === 'executive';
}

export function canReviewRegistrations(role?: AccessRole | null): boolean {
  return role === 'developer_admin' || role === 'leader';
}

export function canReviewDonors(role?: AccessRole | null): boolean {
  return role === 'developer_admin' || role === 'leader';
}

export function canEditDonor(role?: AccessRole | null): boolean {
  return role === 'developer_admin' || role === 'leader' || role === 'executive';
}

export function canCreateDonor(role?: AccessRole | null): boolean {
  return !!role && role !== 'member';
}

export function canReviewHiddenContent(role?: AccessRole | null): boolean {
  return role === 'developer_admin' || role === 'leader';
}

export function canViewAuditLogs(role?: AccessRole | null): boolean {
  return role === 'developer_admin';
}

export function getUpazilaDisplay(lang: LanguageCode): string {
  return lang === 'en' ? UPAZILA_EN : UPAZILA_BN;
}

export function getDistrictDisplay(lang: LanguageCode): string {
  return lang === 'en' ? DISTRICT_EN : DISTRICT_BN;
}
