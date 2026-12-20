import {
  CalculatedEmployeeMonthlySalary,
  Employee,
  MonthlySalaryRecord,
  MonthlySalarySummary,
  OverallFundSummary,
  OwnerFundEntry,
} from '../types/salary';

/**
 * Format any number with commas, e.g. 10000 -> "10,000"
 */
export function formatNumber(value: number): string {
  if (isNaN(value) || !isFinite(value)) return '0';
  const rounded = Math.round(value);
  return rounded.toLocaleString('en-US');
}

/**
 * Format currency with prefix, e.g. 10000 -> "Rs. 10,000"
 */
export function formatCurrency(value: number, prefix: string = 'Rs.'): string {
  const formatted = formatNumber(value);
  return prefix ? `${prefix} ${formatted}` : formatted;
}

/**
 * Get current year-month string, e.g. "2026-12"
 */
export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Format month key "2026-12" into human-friendly "December 2026"
 */
export function formatMonthLabel(monthKey: string): string {
  if (!monthKey || !monthKey.includes('-')) return monthKey;
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const date = new Date(year, month, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Get previous month key, e.g. "2026-12" -> "2026-11"
 */
export function getPreviousMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) - 1; // 0-indexed
  if (month === 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Get next month key, e.g. "2026-11" -> "2026-12"
 */
export function getNextMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  let year = parseInt(yearStr, 10);
  let month = parseInt(monthStr, 10) + 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Calculate Opening Advance for an employee for a specific month.
 * Opening advance = sum of all earlier months' advance given minus recovery.
 */
export function calculateOpeningAdvance(
  employeeId: string,
  targetMonthKey: string,
  allRecords: MonthlySalaryRecord[],
): number {
  const earlierRecords = allRecords.filter(
    (r) =>
      r.employeeId === employeeId &&
      r.month < targetMonthKey &&
      r.isProcessed === true,
  );

  const netAdvance = earlierRecords.reduce((sum, r) => {
    const advGiven = Number(r.advanceThisMonth) || 0;
    const rec = Number(r.recovery) || 0;
    return sum + advGiven - rec;
  }, 0);

  return Math.max(0, netAdvance);
}

/**
 * Calculate complete monthly salary metrics for an employee
 */
export function calculateEmployeeMonthlySalary(
  employee: Employee,
  monthKey: string,
  allRecords: MonthlySalaryRecord[],
): CalculatedEmployeeMonthlySalary {
  const recordId = `${monthKey}_${employee.id}`;
  const existingRecord = allRecords.find((r) => r.id === recordId);

  // Opening advance = sum of all earlier months' advance given minus recovery
  const openingAdvance = calculateOpeningAdvance(employee.id, monthKey, allRecords);

  const isProcessed = Boolean(existingRecord?.isProcessed);
  const fixedPay = existingRecord ? Number(existingRecord.fixedPaySnapshot) : Number(employee.fixedPay);
  const bonus = existingRecord ? Number(existingRecord.bonus) || 0 : 0;
  const advanceThisMonth = existingRecord ? Number(existingRecord.advanceThisMonth) || 0 : 0;

  // Advance total = opening + advance this month
  const advanceTotal = openingAdvance + advanceThisMonth;

  // Recovery (cannot exceed advance total)
  const rawRecovery = existingRecord ? Number(existingRecord.recovery) || 0 : 0;
  const recovery = Math.min(Math.max(0, rawRecovery), advanceTotal);

  // Advance balance = advance total - recovery
  const advanceBalance = Math.max(0, advanceTotal - recovery);

  // Net salary payable = fixed pay + bonus - recovery
  const netSalaryPayable = fixedPay + bonus - recovery;

  return {
    employee,
    month: monthKey,
    record: existingRecord,
    isProcessed,
    fixedPay,
    bonus,
    openingAdvance,
    advanceThisMonth,
    advanceTotal,
    recovery,
    advanceBalance,
    netSalaryPayable,
  };
}

/**
 * Calculate monthly summary for all employees
 */
export function calculateMonthlySummary(
  calculations: CalculatedEmployeeMonthlySalary[],
  monthKey: string,
): MonthlySalarySummary {
  return calculations.reduce(
    (acc, curr) => {
      acc.totalEmployees += 1;
      if (curr.isProcessed) acc.processedCount += 1;
      acc.totalFixedPay += curr.fixedPay;
      acc.totalBonus += curr.bonus;
      acc.totalOpeningAdvance += curr.openingAdvance;
      acc.totalAdvanceThisMonth += curr.advanceThisMonth;
      acc.totalAdvanceTotal += curr.advanceTotal;
      acc.totalRecovery += curr.recovery;
      acc.totalAdvanceBalance += curr.advanceBalance;
      acc.totalNetSalaryPayable += curr.netSalaryPayable;
      return acc;
    },
    {
      month: monthKey,
      totalEmployees: 0,
      processedCount: 0,
      totalFixedPay: 0,
      totalBonus: 0,
      totalOpeningAdvance: 0,
      totalAdvanceThisMonth: 0,
      totalAdvanceTotal: 0,
      totalRecovery: 0,
      totalAdvanceBalance: 0,
      totalNetSalaryPayable: 0,
    },
  );
}

/**
 * Calculate overall owner funds & net salary balance across all saved months.
 * Fund balance = total owner funds - total net salary of all saved months.
 */
export function calculateOverallFundSummary(
  ownerFunds: OwnerFundEntry[],
  allRecords: MonthlySalaryRecord[],
): OverallFundSummary {
  const totalOwnerFunds = ownerFunds.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);

  // Total net salary of all saved months
  const totalNetSalaryAllSavedMonths = allRecords
    .filter((r) => r.isProcessed === true)
    .reduce((sum, r) => {
      const fixed = Number(r.fixedPaySnapshot) || 0;
      const bon = Number(r.bonus) || 0;
      const rec = Number(r.recovery) || 0;
      const net = fixed + bon - rec;
      return sum + net;
    }, 0);

  const fundBalance = totalOwnerFunds - totalNetSalaryAllSavedMonths;

  return {
    totalOwnerFunds,
    totalNetSalaryAllSavedMonths,
    fundBalance,
    isNegative: fundBalance < 0,
  };
}
