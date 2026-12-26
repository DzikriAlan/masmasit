/** Payouts are due this many working days (Mon to Fri) after the payment was decided (blueprint BP2). */
export const PAYOUT_WORKING_DAYS = 3;

/** The moment a payout becomes late: `workingDays` Mon-Fri days after `from`, same time of day. */
export const getPayoutDueAt = (from: Date, workingDays = PAYOUT_WORKING_DAYS) => {
  const due = new Date(from.getTime());
  let left = workingDays;
  while (left > 0) {
    due.setUTCDate(due.getUTCDate() + 1);
    const day = due.getUTCDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return due;
};

export const isPayoutLate = (decidedAt: string | null, now: Date = new Date()) =>
  !!decidedAt && now.getTime() > getPayoutDueAt(new Date(decidedAt)).getTime();

/** "3 hari", "5 jam", "20 menit" since `from`, for the queue ("lama menunggu"). */
export const getWaitingLabel = (from: string, now: Date = new Date(), lang: 'en' | 'id' = 'id') => {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(from).getTime()) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60);
  if (days >= 1) return lang === 'id' ? `${days} hari` : `${days} d`;
  if (hours >= 1) return lang === 'id' ? `${hours} jam` : `${hours} h`;
  return lang === 'id' ? `${minutes} menit` : `${minutes} min`;
};
