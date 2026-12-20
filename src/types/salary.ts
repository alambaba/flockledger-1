export interface Employee {
  id: string;
  name: string;
  fixedPay: number; // default 10,000
  phone?: string;
  designation?: string;
  createdAt: number;
}

export interface MonthlySalaryRecord {
  id: string; // format: `${month}_${employeeId}`
  month: string; // format: 'YYYY-MM', e.g. '2026-12'
  employeeId: string;
  fixedPaySnapshot: number; // fixed pay at time of processing
  bonus: number;
  advanceThisMonth: number;
  recovery: number;
  isProcessed: boolean;
  notes?: string;
  savedAt: number;
}

export interface OwnerFundEntry {
  id: string;
  amount: number;
  note: string;
  date: string; // format: 'YYYY-MM-DD'
  createdAt: number;
}

export interface CalculatedEmployeeMonthlySalary {
  employee: Employee;
  month: string;
  record?: MonthlySalaryRecord;
  isProcessed: boolean;
  fixedPay: number;
  bonus: number;
  openingAdvance: number;
  advanceThisMonth: number;
  advanceTotal: number;
  recovery: number;
  advanceBalance: number;
  netSalaryPayable: number;
}

export interface MonthlySalarySummary {
  month: string;
  totalEmployees: number;
  processedCount: number;
  totalFixedPay: number;
  totalBonus: number;
  totalOpeningAdvance: number;
  totalAdvanceThisMonth: number;
  totalAdvanceTotal: number;
  totalRecovery: number;
  totalAdvanceBalance: number;
  totalNetSalaryPayable: number;
}

export interface OverallFundSummary {
  totalOwnerFunds: number;
  totalNetSalaryAllSavedMonths: number;
  fundBalance: number;
  isNegative: boolean;
}
