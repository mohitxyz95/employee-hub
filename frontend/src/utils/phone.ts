export function normalizePhoneNumber(value: string): string {
  let phone = value.trim().replace(/[\s().-]/g, '');
  if (!/^(?:\+|00)?\d+$/.test(phone)) return phone;

  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;

  if (!phone.startsWith('+')) {
    return `+91${phone.replace(/^0/, '')}`;
  }

  if (phone.startsWith('+91')) {
    return `+91${phone.slice(3).replace(/^0/, '')}`;
  }

  return phone;
}

export function isValidMobileNumber(value: string): boolean {
  const phone = normalizePhoneNumber(value);
  if (phone.startsWith('+91')) return /^\+91[6-9]\d{9}$/.test(phone);
  return /^\+[1-9]\d{7,14}$/.test(phone);
}
