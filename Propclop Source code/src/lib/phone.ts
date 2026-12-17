
export function normalizeIndianMobile(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

// Canonical storage format: "+919876543210".
export function toE164India(input: string): string | null {
  const mobile = normalizeIndianMobile(input);
  return mobile ? `+91${mobile}` : null;
}

// wa.me needs the full international number with no "+". Numbers stored before validation
// existed may be bare 10-digit mobiles, which would otherwise open a chat in the wrong country.
export function whatsappLink(phone: string, text?: string): string {
  const mobile = normalizeIndianMobile(phone);
  const number = mobile ? `91${mobile}` : phone.replace(/\D/g, '');
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function telLink(phone: string): string {
  const mobile = normalizeIndianMobile(phone);
  return `tel:${mobile ? `+91${mobile}` : phone.replace(/[^\d+]/g, '')}`;
}
