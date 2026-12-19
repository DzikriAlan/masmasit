import { describe, expect, it } from 'vitest';

import { getDynamicQris, getQrisCrc, getQrisMerchantName, getQrisTags, getQrisValidationError } from './qris';

const tlv = (tag: string, value: string) => `${tag}${String(value.length).padStart(2, '0')}${value}`;

/** Synthetic static QRIS shaped like a GoPay merchant one (not a real merchant). */
const buildStatic = (extra = '') => {
  const body =
    tlv('00', '01') +
    tlv('01', '11') +
    tlv('26', tlv('00', 'COM.GO-JEK.WWW') + tlv('01', '936009140000000000') + tlv('02', 'G000000000') + tlv('03', 'UMI')) +
    tlv('51', tlv('00', 'ID.CO.QRIS.WWW') + tlv('02', 'ID1000000000000') + tlv('03', 'UMI')) +
    tlv('52', '5732') +
    tlv('53', '360') +
    extra +
    tlv('58', 'ID') +
    tlv('59', 'MASMASIT TEST') +
    tlv('60', 'BANDUNG') +
    tlv('61', '40000') +
    '6304';
  return body + getQrisCrc(body);
};

describe('getQrisCrc', () => {
  it('matches the CRC-16/CCITT-FALSE check value', () => {
    expect(getQrisCrc('123456789')).toBe('29B1');
  });
});

describe('getQrisValidationError', () => {
  it('accepts a well-formed static QRIS', () => {
    expect(getQrisValidationError(buildStatic())).toBeNull();
  });

  it('rejects a payload whose CRC does not match', () => {
    const good = buildStatic();
    expect(getQrisValidationError(`${good.slice(0, -4)}0000`)).toMatch(/CRC/);
  });

  it('rejects text that is not TLV', () => {
    expect(getQrisValidationError('hello world')).not.toBeNull();
    expect(getQrisValidationError('')).not.toBeNull();
  });
});

describe('getDynamicQris', () => {
  it('sets dynamic initiation, inserts the amount before 58 and recomputes the CRC', () => {
    const dynamic = getDynamicQris(buildStatic(), 150123);
    const tags = getQrisTags(dynamic);

    expect(tags.find((t) => t.tag === '01')?.value).toBe('12');
    expect(tags.find((t) => t.tag === '54')?.value).toBe('150123');
    const order = tags.map((t) => t.tag);
    expect(order.indexOf('54')).toBeLessThan(order.indexOf('58'));
    expect(order[order.length - 1]).toBe('63');
    expect(getQrisValidationError(dynamic)).toBeNull();
  });

  it('drops tip tags and replaces an existing amount', () => {
    const withTip = buildStatic(tlv('54', '5000') + tlv('55', '02') + tlv('56', '1000'));
    const tags = getQrisTags(getDynamicQris(withTip, 20000));

    expect(tags.filter((t) => t.tag === '54')).toEqual([{ tag: '54', value: '20000' }]);
    expect(tags.some((t) => ['55', '56', '57'].includes(t.tag))).toBe(false);
  });

  it('keeps merchant data untouched', () => {
    const original = getQrisTags(buildStatic());
    const dynamic = getQrisTags(getDynamicQris(buildStatic(), 1000));
    for (const tag of ['26', '51', '52', '53', '58', '59', '60', '61']) {
      expect(dynamic.find((t) => t.tag === tag)).toEqual(original.find((t) => t.tag === tag));
    }
    expect(getQrisMerchantName(buildStatic())).toBe('MASMASIT TEST');
  });

  it('refuses invalid amounts', () => {
    expect(() => getDynamicQris(buildStatic(), 0)).toThrow();
    expect(() => getDynamicQris(buildStatic(), 10.5)).toThrow();
  });
});
