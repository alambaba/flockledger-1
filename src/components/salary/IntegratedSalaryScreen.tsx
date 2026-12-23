import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Filter,
  History,
  Plus,
  Printer,
  Search,
  Share2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSalary } from '../../context/SalaryContext';
import { CalculatedEmployeeMonthlySalary } from '../../types/salary';
import {
  formatMonthLabel,
  formatNumber,
  getCurrentMonthKey,
  getNextMonthKey,
  getPreviousMonthKey,
} from '../../utils/salaryCalculations';
import { EditSalaryModal } from './EditSalaryModal';
import { EmployeeManagerModal } from './EmployeeManagerModal';
import { EmployeeSalaryCard } from './EmployeeSalaryCard';
import { OwnerFundsModal } from './OwnerFundsModal';
import { SalaryReportModal } from './SalaryReportModal';

export const IntegratedSalaryScreen: React.FC = () => {
  const {
    employees,
    selectedMonth,
    setSelectedMonth,
    currentMonthCalculations,
    monthlySummary,
    overallFundSummary,
    saveMonthlySalary,
    resetMonthlySalary,
  } = useSalary();

  // Modals state
  const [activeCalculation, setActiveCalculation] =
    useState<CalculatedEmployeeMonthlySalary | null>(null);
  const [showOwnerFunds, setShowOwnerFunds] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [whatsappCopied, setWhatsappCopied] = useState(false);

  // Filters state
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PROCESSED' | 'PENDING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const handlePrevMonth = () => {
    setSelectedMonth(getPreviousMonthKey(selectedMonth));
  };

  const handleNextMonth = () => {
    setSelectedMonth(getNextMonthKey(selectedMonth));
  };

  const handleCurrentMonth = () => {
    setSelectedMonth(getCurrentMonthKey());
  };

  const isCurrentMonth = selectedMonth === getCurrentMonthKey();

  // Filter calculations based on status and search query
  const filteredCalculations = useMemo(() => {
    let list = currentMonthCalculations;
    if (statusFilter === 'PROCESSED') {
      list = list.filter((c) => c.isProcessed);
    } else if (statusFilter === 'PENDING') {
      list = list.filter((c) => !c.isProcessed);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.employee.name.toLowerCase().includes(q) ||
          (c.employee.designation && c.employee.designation.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [currentMonthCalculations, statusFilter, searchQuery]);

  // Quick WhatsApp Share Handler
  const handleShareMonthlyWhatsApp = () => {
    const formattedMonth = formatMonthLabel(selectedMonth);
    const lines = [
      `📊 *MONTHLY SALARY SUMMARY — ${formattedMonth.toUpperCase()}*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `💰 *Total Net Salary Payable:* Rs. ${formatNumber(monthlySummary.totalNetSalaryPayable)}`,
      `💵 *Fund Balance:* Rs. ${formatNumber(overallFundSummary.fundBalance)} ${
        overallFundSummary.isNegative ? '⚠️ (DEFICIT)' : '✅'
      }`,
      `👥 *Processing:* ${monthlySummary.processedCount} / ${monthlySummary.totalEmployees} Employees Processed`,
      `➕ *Advances This Month:* Rs. ${formatNumber(monthlySummary.totalAdvanceThisMonth)}`,
      `🔻 *Recoveries Deducted:* Rs. ${formatNumber(monthlySummary.totalRecovery)}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `✨ Generated via Flockledger-1 Salary Manager`,
    ];

    const text = lines.join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setWhatsappCopied(true);
      setTimeout(() => setWhatsappCopied(false), 2500);
    }

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // fallback
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* TOP HIGHLIGHT: FUND BALANCE CARD (Red if Negative) */}
      <section
        aria-label="Owner Fund Balance"
        className={`rounded-3xl border-2 p-5 sm:p-6 transition-colors shadow-sm ${
          overallFundSummary.isNegative
            ? 'bg-rose-500/10 border-rose-500/50 text-rose-950 dark:text-rose-100 shadow-rose-500/5'
            : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-950 dark:text-emerald-100 shadow-emerald-500/5'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {overallFundSummary.isNegative ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-600 text-white">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>DEFICIT</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-600 text-white">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>HEALTHY BALANCE</span>
                </span>
              )}
              <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                Fund Balance
              </span>
            </div>

            {/* Fund balance value (Bold, red if negative) */}
            <div
              className={`text-2xl sm:text-4xl font-black tabular-nums tracking-tight ${
                overallFundSummary.isNegative
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              Rs. {formatNumber(overallFundSummary.fundBalance)}
            </div>

            <p className="text-xs opacity-80">
              Total Owner Funds (Rs. {formatNumber(overallFundSummary.totalOwnerFunds)}) − Total Net Salaries (Rs.{' '}
              {formatNumber(overallFundSummary.totalNetSalaryAllSavedMonths)})
            </p>
          </div>

          {/* Quick Action Buttons for Owner Funds & Employees - Aligned Grid */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 pt-2 sm:pt-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setShowOwnerFunds(true)}
              className="col-span-2 sm:col-span-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-[15px] font-bold cursor-pointer hover:bg-indigo-700 transition shadow-sm"
            >
              <Plus className="w-5 h-5 shrink-0" />
              <span>Add Owner Funds</span>
            </button>

            <button
              type="button"
              onClick={() => setShowOwnerFunds(true)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] text-[14px] sm:text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
              title="View Owner Funds History"
            >
              <History className="w-4 h-4 text-indigo-600" />
              <span>Deposits</span>
            </button>

            <button
              type="button"
              onClick={() => setShowEmployeeModal(true)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] text-[14px] sm:text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Employees ({employees.length})</span>
            </button>
          </div>
        </div>
      </section>

      {/* MONTH SELECTOR & ACTION TOOLBAR */}
      <section
        aria-label="Month Selection & Actions"
        className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3.5 sm:p-4 shadow-sm space-y-3.5"
      >
        {/* Month Navigator + Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Prev / Current / Next Month */}
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--card-hi)] font-semibold text-xs sm:text-sm flex items-center gap-1 cursor-pointer transition-colors"
              aria-label="Previous Month"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            <div className="flex flex-col items-center text-center px-1">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base sm:text-lg font-black text-[var(--ink)]">
                  {formatMonthLabel(selectedMonth)}
                </h2>
              </div>
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={handleCurrentMonth}
                  className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                >
                  Current Month
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--card-hi)] font-semibold text-xs sm:text-sm flex items-center gap-1 cursor-pointer transition-colors"
              aria-label="Next Month"
            >
              <span className="hidden sm:inline">Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Generate Report, Print A4, and WhatsApp Buttons - Aligned Grid */}
          <div className="grid grid-cols-3 sm:flex sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-[14px] sm:text-[15px] font-bold cursor-pointer hover:bg-indigo-700 transition shadow-sm"
              title="Generate complete monthly payroll report"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>Report</span>
            </button>

            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] text-[14px] sm:text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
              title="Print A4 size paper or Save as PDF"
            >
              <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Print A4</span>
            </button>

            <button
              type="button"
              onClick={handleShareMonthlyWhatsApp}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 text-[14px] sm:text-[15px] font-bold cursor-pointer hover:bg-emerald-600/20 transition"
              title="Send monthly summary on WhatsApp"
            >
              {whatsappCopied ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Share2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              <span className="truncate">{whatsappCopied ? 'Copied' : 'WhatsApp'}</span>
            </button>
          </div>
        </div>

        {/* Monthly Summary Indicators */}
        <div className="pt-2 border-t border-[var(--outline)]/50 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="bg-[var(--surface)] p-2.5 rounded-xl">
            <span className="text-[var(--muted)] block text-[11px]">Processing Status</span>
            <span className="font-bold text-sm text-[var(--ink)]">
              {monthlySummary.processedCount} / {monthlySummary.totalEmployees} Processed
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2.5 rounded-xl">
            <span className="text-[var(--muted)] block text-[11px]">Month Net Salary</span>
            <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
              Rs. {formatNumber(monthlySummary.totalNetSalaryPayable)}
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2.5 rounded-xl">
            <span className="text-[var(--muted)] block text-[11px]">Advances Given</span>
            <span className="font-bold text-sm text-amber-700 dark:text-amber-400 tabular-nums">
              Rs. {formatNumber(monthlySummary.totalAdvanceThisMonth)}
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2.5 rounded-xl">
            <span className="text-[var(--muted)] block text-[11px]">Recoveries</span>
            <span className="font-bold text-sm text-[var(--ink)] tabular-nums">
              Rs. {formatNumber(monthlySummary.totalRecovery)}
            </span>
          </div>
        </div>
      </section>

      {/* SEARCH & FILTERS BAR */}
      <section
        aria-label="Filter Controls"
        className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
      >
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter employees by name or role..."
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 shrink-0 bg-[var(--surface)] p-1 rounded-xl border border-[var(--outline)]">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              statusFilter === 'ALL'
                ? 'bg-[var(--card)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            All ({currentMonthCalculations.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('PROCESSED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              statusFilter === 'PROCESSED'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Processed ({monthlySummary.processedCount})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('PENDING')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              statusFilter === 'PENDING'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Pending ({monthlySummary.totalEmployees - monthlySummary.processedCount})
          </button>
        </div>
      </section>

      {/* EMPLOYEE CARDS SECTION */}
      <section aria-label="Employee Salaries" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            <span>
              Showing {filteredCalculations.length} of {employees.length} Employees
            </span>
          </h3>
          <span className="text-xs text-[var(--muted)]">
            Tap any card to edit
          </span>
        </div>

        {filteredCalculations.length === 0 ? (
          <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-600 mx-auto flex items-center justify-center">
              <UserPlus className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-[var(--ink)]">
              {searchQuery || statusFilter !== 'ALL'
                ? 'No employees match the current filter'
                : 'No employees found'}
            </p>
            <p className="text-xs text-[var(--muted)]">
              {searchQuery || statusFilter !== 'ALL'
                ? 'Try clearing the search or changing the filter above.'
                : 'Click "Add Employee" to add employees with fixed pay (default 10,000 each).'}
            </p>
            {searchQuery || statusFilter !== 'ALL' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-bold cursor-pointer"
              >
                Reset Filter
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowEmployeeModal(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer hover:bg-indigo-700 shadow-sm"
              >
                Add Employee
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {filteredCalculations.map((calc) => (
              <EmployeeSalaryCard
                key={calc.employee.id}
                calculation={calc}
                onEdit={(selected) => setActiveCalculation(selected)}
              />
            ))}
          </div>
        )}
      </section>

      {/* EDIT SALARY MODAL */}
      {activeCalculation && (
        <EditSalaryModal
          calculation={activeCalculation}
          onSave={(data) => {
            saveMonthlySalary(activeCalculation.month, activeCalculation.employee.id, data);
            setActiveCalculation(null);
          }}
          onReset={() => {
            resetMonthlySalary(activeCalculation.month, activeCalculation.employee.id);
            setActiveCalculation(null);
          }}
          onClose={() => setActiveCalculation(null)}
        />
      )}

      {/* OWNER FUNDS MODAL */}
      {showOwnerFunds && (
        <OwnerFundsModal onClose={() => setShowOwnerFunds(false)} />
      )}

      {/* EMPLOYEE MANAGEMENT MODAL */}
      {showEmployeeModal && (
        <EmployeeManagerModal onClose={() => setShowEmployeeModal(false)} />
      )}

      {/* MONTHLY PAYROLL REPORT MODAL (A4 PRINT & WHATSAPP) */}
      {showReportModal && (
        <SalaryReportModal onClose={() => setShowReportModal(false)} />
      )}
    </div>
  );
};
