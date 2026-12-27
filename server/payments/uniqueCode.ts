/** A transfer amount is not reused within this many days, whatever the old checkout's status. */
export const UNIQUE_CODE_REUSE_DAYS = 7;

/**
 * Picks a code in 1..999 whose amount (base + code) is not in `usedAmounts`.
 * Returns null when all 999 are taken. `random` is injectable for tests.
 */
export const getFreeUniqueCode = (baseAmount: number, usedAmounts: Iterable<number>, random: () => number = Math.random) => {
  const used = new Set(usedAmounts);
  const free: number[] = [];
  for (let code = 1; code <= 999; code++) if (!used.has(baseAmount + code)) free.push(code);
  return free.length ? free[Math.floor(random() * free.length)] : null;
};
