/**
 * QRIS (EMVCo merchant-presented QR) helpers.
 *
 * The MasmasIT GoPay merchant only gives a static QRIS: the payer types the
 * amount. To pre-fill the amount we turn that static payload into a dynamic
 * one: point-of-initiation "11" -> "12", tag 54 (transaction amount) added,
 * tip tags 55/56/57 dropped, and the CRC (tag 63) recomputed. The money still
 * settles to the same merchant account; only the amount is filled in.
 */

export interface QrisTag {
  tag: string;
  value: string;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as QRIS tag 63 uses. */
export const getQrisCrc = (input: string): string => {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

/** Splits a payload into its top-level TLV tags. Throws on malformed input. */
export const getQrisTags = (payload: string): QrisTag[] => {
  const tags: QrisTag[] = [];
  let i = 0;
  while (i < payload.length) {
    const tag = payload.slice(i, i + 2);
    const length = Number(payload.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(tag) || !Number.isInteger(length) || payload.slice(i + 2, i + 4).length !== 2) {
      throw new Error('QRIS payload is malformed.');
    }
    const value = payload.slice(i + 4, i + 4 + length);
    if (value.length !== length) throw new Error('QRIS payload is malformed.');
    tags.push({ tag, value });
    i += 4 + length;
  }
  return tags;
};

const getEncodedTag = ({ tag, value }: QrisTag) => `${tag}${String(value.length).padStart(2, '0')}${value}`;

/**
 * Checks a static QRIS string before an admin saves it: parses, has the
 * payload-format tag 00, a merchant account, country ID, and a valid CRC.
 */
export const getQrisValidationError = (payload: string): string | null => {
  const trimmed = payload.trim();
  if (!trimmed) return 'QRIS kosong.';
  let tags: QrisTag[];
  try {
    tags = getQrisTags(trimmed);
  } catch {
    return 'Format QRIS tidak dikenali. Tempel teks hasil scan QRIS apa adanya.';
  }
  const last = tags[tags.length - 1];
  if (tags[0]?.tag !== '00' || last?.tag !== '63') return 'QRIS harus diawali tag 00 dan diakhiri tag 63 (CRC).';
  if (getQrisCrc(trimmed.slice(0, -4)) !== last.value.toUpperCase()) return 'CRC QRIS tidak cocok; pastikan teksnya utuh.';
  if (!tags.some((t) => t.tag === '58' && t.value === 'ID')) return 'QRIS bukan QRIS Indonesia (tag 58 harus ID).';
  if (!tags.some((t) => Number(t.tag) >= 26 && Number(t.tag) <= 51)) return 'QRIS tidak memuat data merchant.';
  return null;
};

/** Static (or dynamic) QRIS + amount in rupiah -> dynamic QRIS with that amount. */
export const getDynamicQris = (staticPayload: string, amount: number): string => {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error('Amount must be a positive whole number of rupiah.');
  const error = getQrisValidationError(staticPayload);
  if (error) throw new Error(error);

  const kept = getQrisTags(staticPayload.trim())
    .filter((t) => !['54', '55', '56', '57', '63'].includes(t.tag))
    .map((t) => (t.tag === '01' ? { tag: '01', value: '12' } : t));
  if (!kept.some((t) => t.tag === '01')) kept.splice(1, 0, { tag: '01', value: '12' });
  kept.push({ tag: '54', value: String(amount) });
  kept.sort((a, b) => Number(a.tag) - Number(b.tag));

  const body = `${kept.map(getEncodedTag).join('')}6304`;
  return `${body}${getQrisCrc(body)}`;
};

/** Merchant name (tag 59) of a QRIS payload, or null. */
export const getQrisMerchantName = (payload: string): string | null => {
  try {
    return getQrisTags(payload.trim()).find((t) => t.tag === '59')?.value ?? null;
  } catch {
    return null;
  }
};
