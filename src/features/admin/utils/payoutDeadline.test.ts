import { describe, expect, it } from 'vitest';

import { getPayoutDueAt, getWaitingLabel, isPayoutLate } from './payoutDeadline';

describe('payoutDeadline', () => {
  it('counts 3 working days and skips the weekend', () => {
    // Thursday 2026-12-24 -> Fri 25, (Sat, Sun skipped) Mon 28, Tue 29
    expect(getPayoutDueAt(new Date('2026-12-24T03:00:00Z')).toISOString()).toBe('2026-12-29T03:00:00.000Z');
  });

  it('is late only after the due moment', () => {
    const decidedAt = '2026-12-21T03:00:00Z'; // Monday -> due Thursday 24th
    expect(isPayoutLate(decidedAt, new Date('2026-12-24T02:59:00Z'))).toBe(false);
    expect(isPayoutLate(decidedAt, new Date('2026-12-24T03:01:00Z'))).toBe(true);
  });

  it('has nothing late without a decision date', () => {
    expect(isPayoutLate(null)).toBe(false);
  });

  it('labels the waiting time', () => {
    const now = new Date('2026-12-26T12:00:00Z');
    expect(getWaitingLabel('2026-12-23T12:00:00Z', now)).toBe('3 hari');
    expect(getWaitingLabel('2026-12-26T07:00:00Z', now)).toBe('5 jam');
    expect(getWaitingLabel('2026-12-26T11:40:00Z', now)).toBe('20 menit');
  });
});
