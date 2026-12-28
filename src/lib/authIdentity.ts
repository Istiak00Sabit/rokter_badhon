/**
 * Phone-based identity helpers ported from lib/services/auth_identity.dart.
 * Normalizes Bengali digits, spaces, parentheses, hyphens, and +880/00880 prefixes.
 */
export function normalizePhone(value: string): string {
  let phone = value.trim();
  if (!phone) {
    throw new Error('Phone number is required.');
  }

  const bengaliDigits = '০১২৩৪৫৬৭৮৯';
  const latinDigits = '0123456789';
  for (let i = 0; i < bengaliDigits.length; i += 1) {
    phone = phone.replaceAll(bengaliDigits[i], latinDigits[i]);
  }
  phone = phone.replace(/[\s().-]/g, '');

  if (phone.startsWith('+')) phone = phone.slice(1);
  if (phone.startsWith('00880')) phone = phone.slice(2);
  if (phone.startsWith('880')) phone = `0${phone.slice(3)}`;

  if (!/^01[0-9]{9}$/.test(phone)) {
    throw new Error('Phone number must be a valid Bangladesh number.');
  }
  return phone;
}

export function isValidDonorPhone(phone: string): boolean {
  return /^01[3-9][0-9]{8}$/.test(phone);
}

export function tryNormalizePhone(value: string): string | null {
  try {
    return normalizePhone(value);
  } catch {
    return null;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}
