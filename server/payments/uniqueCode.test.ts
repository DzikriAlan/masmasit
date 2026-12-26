import { describe, expect, it } from 'vitest';

import { getFreeUniqueCode } from './uniqueCode';

describe('getFreeUniqueCode', () => {
  it('never returns a code whose amount was used recently', () => {
    const base = 100_000;
    const used = [base + 1, base + 2, base + 3];
    for (let i = 0; i < 200; i++) {
      const code = getFreeUniqueCode(base, used)!;
      expect(code).toBeGreaterThanOrEqual(4);
      expect(code).toBeLessThanOrEqual(999);
    }
  });

  it('returns null when all 999 amounts are taken', () => {
    const base = 50_000;
    const used = Array.from({ length: 999 }, (_, i) => base + i + 1);
    expect(getFreeUniqueCode(base, used)).toBeNull();
  });
});
