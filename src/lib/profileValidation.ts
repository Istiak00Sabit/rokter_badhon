import { BLOOD_GROUPS } from './constants';

export interface CleanProfileInput {
  name: string;
  email: string | null;
  bloodGroup: string | null;
  profession: string | null;
  address: string | null;
  preferredLanguage: 'bn' | 'en';
}

export type ProfileValidationResult =
  | { ok: true; value: CleanProfileInput }
  | { ok: false; errorKey: string; messageBn: string; messageEn: string };

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\s@"]+@[^\s@<>()[\]\\,;:\s@"]+\.[^\s@<>()[\]\\,;:\s@"]{2,}$/;
const URL_LIKE_RE = /(https?:\/\/|www\.|javascript:|data:|vbscript:|\.[a-z]{2,6}\/\S+)/i;
const FORBIDDEN_MARKUP_RE = /[<>`{}]/;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const ONLY_SYMBOLS_RE = /^[\p{P}\p{S}\s\d]+$/u;
const REPEATED_CHAR_RE = /(.)\1{6,}/u;

function hasUnwantedContent(value: string): boolean {
  return (
    URL_LIKE_RE.test(value) ||
    FORBIDDEN_MARKUP_RE.test(value) ||
    CONTROL_CHAR_RE.test(value)
  );
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function validateProfileUpdate(input: {
  name: string;
  email?: string | null;
  bloodGroup?: string | null;
  profession?: string | null;
  address?: string | null;
  preferredLanguage?: string | null;
}): ProfileValidationResult {
  const name = normalizeText(input.name ?? '');
  if (name.length < 2 || name.length > 80) {
    return {
      ok: false,
      errorKey: 'invalid_input',
      messageBn: 'নাম কমপক্ষে ২ এবং সর্বোচ্চ ৮০ অক্ষরের মধ্যে হতে হবে।',
      messageEn: 'Name must be between 2 and 80 characters.',
    };
  }
  if (hasUnwantedContent(name) || ONLY_SYMBOLS_RE.test(name) || REPEATED_CHAR_RE.test(name)) {
    return {
      ok: false,
      errorKey: 'invalid_input',
      messageBn: 'নামে কোনো লিংক, কোড, চিহ্ন বা অপ্রয়োজনীয় তথ্য দেওয়া যাবে না।',
      messageEn: 'Name cannot contain links, markup, junk symbols, or unwanted text.',
    };
  }

  const emailRaw = input.email ? normalizeText(input.email) : '';
  if (emailRaw) {
    if (
      emailRaw.length > 160 ||
      hasUnwantedContent(emailRaw) ||
      !EMAIL_RE.test(emailRaw)
    ) {
      return {
        ok: false,
        errorKey: 'invalid_input',
        messageBn: 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন (যেমন: name@example.com) অথবা খালি রাখুন।',
        messageEn: 'Please enter a valid email address (e.g. name@example.com) or leave it blank.',
      };
    }
  }

  const bloodRaw = input.bloodGroup ? normalizeText(input.bloodGroup).toUpperCase() : '';
  if (bloodRaw && !BLOOD_GROUPS.includes(bloodRaw as (typeof BLOOD_GROUPS)[number])) {
    return {
      ok: false,
      errorKey: 'invalid_input',
      messageBn: 'তালিকা থেকে সঠিক রক্তের গ্রুপ নির্বাচন করুন।',
      messageEn: 'Please select a valid blood group from the list.',
    };
  }

  const professionRaw = input.profession ? normalizeText(input.profession) : '';
  if (professionRaw) {
    if (
      professionRaw.length > 80 ||
      hasUnwantedContent(professionRaw) ||
      ONLY_SYMBOLS_RE.test(professionRaw) ||
      REPEATED_CHAR_RE.test(professionRaw)
    ) {
      return {
        ok: false,
        errorKey: 'invalid_input',
        messageBn: 'পেশার ঘরে কোনো লিংক, কোড বা অপ্রয়োজনীয় তথ্য দেওয়া যাবে না (সর্বোচ্চ ৮০ অক্ষর)।',
        messageEn: 'Profession cannot contain links, code, or unwanted text (max 80 chars).',
      };
    }
  }

  const addressRaw = input.address ? normalizeText(input.address) : '';
  if (addressRaw) {
    if (
      addressRaw.length > 200 ||
      hasUnwantedContent(addressRaw) ||
      ONLY_SYMBOLS_RE.test(addressRaw) ||
      REPEATED_CHAR_RE.test(addressRaw)
    ) {
      return {
        ok: false,
        errorKey: 'invalid_input',
        messageBn: 'ঠিকানায় কোনো লিংক, কোড বা অপ্রয়োজনীয় তথ্য দেওয়া যাবে না (সর্বোচ্চ ২০০ অক্ষর)।',
        messageEn: 'Address cannot contain links, code, or unwanted text (max 200 chars).',
      };
    }
  }

  const lang: 'bn' | 'en' = input.preferredLanguage === 'en' ? 'en' : 'bn';

  return {
    ok: true,
    value: {
      name,
      email: emailRaw || null,
      bloodGroup: bloodRaw || null,
      profession: professionRaw || null,
      address: addressRaw || null,
      preferredLanguage: lang,
    },
  };
}
