import { ApprovalStatus, EntryCategory, LedgerEntry } from '../types/farm';

export interface ShepherdSettlement {
  daysInMonth: number;
  days: number;
  earned: number;
  outstandingAdvance: number;
  recovery: number;
  netPayable: number;
  carryForward: number;
  settled: boolean;
  pendingCount: number;
}

export const salaryTag = (monthKey: string) => `[SAL:${monthKey}]`;

export function monthKeyOf(millis: number): string {
  const d = new Date(millis);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Salaries are usually settled at month end, so early in a month show the previous one. */
export function defaultSalaryMonth(now = new Date()): string {
  const back = now.getDate() <= 10 ? 1 : 0;
  return monthKeyOf(new Date(now.getFullYear(), now.getMonth() - back, 1).getTime());
}

/** Date for the settlement entries: month end, or now while the month is still running. */
export function salaryEntryDate(monthKey: string, now = Date.now()): number {
  const [y, m] = monthKey.split('-').map(Number);
  return Math.min(new Date(y, m, 0, 12).getTime(), now);
}

/**
 * One shepherd's salary for one month. Advances given up to month end, less all
 * recoveries so far, are deducted; whatever is not deducted carries forward.
 */
export function computeShepherdSettlement(params: {
  entries: LedgerEntry[];
  name: string;
  monthKey: string;
  monthlySalary: number;
  days?: number | null;
  recovery?: number | null;
}): ShepherdSettlement {
  const [y, m] = params.monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const monthEnd = new Date(y, m, 0, 23, 59, 59, 999).getTime();
  const key = params.name.trim().toLowerCase();
  const own = params.entries.filter(
    (e) => e.shepherdName.trim().toLowerCase() === key && e.approvalStatus !== ApprovalStatus.REJECTED,
  );
  const approved = own.filter((e) => e.approvalStatus === ApprovalStatus.APPROVED);
  const total = (category: EntryCategory, until = Infinity) =>
    approved
      .filter((e) => e.category === category && e.entryDateMillis <= until)
      .reduce((n, e) => n + e.amount, 0);

  const days = Math.min(daysInMonth, Math.max(0, params.days ?? daysInMonth));
  const earned = Math.round((Math.max(0, params.monthlySalary) * days) / daysInMonth);
  const outstandingAdvance = Math.max(
    0,
    total(EntryCategory.SHEPHERD_ADVANCE, monthEnd) - total(EntryCategory.SHEPHERD_ADVANCE_RECOVERY),
  );
  const maxRecovery = Math.min(outstandingAdvance, earned);
  const recovery = Math.min(maxRecovery, Math.max(0, params.recovery ?? maxRecovery));
  // A salary entry still waiting for approval also counts, so it cannot be paid twice.
  const settled = own.some(
    (e) =>
      e.category === EntryCategory.SHEPHERD_SALARY &&
      (e.note.includes(salaryTag(params.monthKey)) ||
        (!e.note.includes('[SAL:') && monthKeyOf(e.entryDateMillis) === params.monthKey)),
  );

  return {
    daysInMonth,
    days,
    earned,
    outstandingAdvance,
    recovery,
    netPayable: earned - recovery,
    carryForward: outstandingAdvance - recovery,
    settled,
    pendingCount: own.length - approved.length,
  };
}
