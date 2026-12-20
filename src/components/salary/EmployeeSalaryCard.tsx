import React from 'react';
import { CheckCircle2, ChevronRight, Clock, Edit3, Share2, User } from 'lucide-react';
import { CalculatedEmployeeMonthlySalary } from '../../types/salary';
import { formatMonthLabel, formatNumber } from '../../utils/salaryCalculations';

interface EmployeeSalaryCardProps {
  calculation: CalculatedEmployeeMonthlySalary;
  onEdit: (calc: CalculatedEmployeeMonthlySalary) => void;
}

export const EmployeeSalaryCard: React.FC<EmployeeSalaryCardProps> = ({
  calculation,
  onEdit,
}) => {
  const {
    employee,
    isProcessed,
    fixedPay,
    bonus,
    openingAdvance,
    advanceThisMonth,
    advanceTotal,
    recovery,
    advanceBalance,
    netSalaryPayable,
  } = calculation;

  const handleShareWhatsAppSlip = (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = [
      `💼 *Salary Slip — ${formatMonthLabel(calculation.month)}*`,
      `👤 *Employee:* ${employee.name}${employee.designation ? ` (${employee.designation})` : ''}`,
      `━━━━━━━━━━━━━━━━━━`,
      `💵 *Fixed Pay:* Rs. ${formatNumber(fixedPay)}`,
      bonus > 0 ? `🎁 *Bonus:* +Rs. ${formatNumber(bonus)}` : null,
      openingAdvance > 0 ? `⏳ *Opening Advance:* Rs. ${formatNumber(openingAdvance)}` : null,
      advanceThisMonth > 0 ? `➕ *Advance This Month:* +Rs. ${formatNumber(advanceThisMonth)}` : null,
      `📊 *Advance Total:* Rs. ${formatNumber(advanceTotal)}`,
      recovery > 0 ? `🔻 *Recovery Deducted:* -Rs. ${formatNumber(recovery)}` : null,
      `⚠️ *Remaining Advance Balance:* Rs. ${formatNumber(advanceBalance)}`,
      `━━━━━━━━━━━━━━━━━━`,
      `💰 *Net Salary Payable:* *Rs. ${formatNumber(netSalaryPayable)}*`,
      `Status: ${isProcessed ? '✅ Processed' : '⏳ Pending'}`,
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // fallback
    }
  };

  return (
    <div
      onClick={() => onEdit(calculation)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(calculation);
        }
      }}
      className={`relative w-full rounded-2xl border transition-all duration-150 p-4 sm:p-5 text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm active:scale-[0.99] ${
        isProcessed
          ? 'bg-[var(--card)] border-emerald-500/40 hover:border-emerald-500 hover:shadow-md'
          : 'bg-[var(--card)] border-[var(--outline)] hover:border-indigo-400 hover:shadow-md'
      }`}
    >
      {/* Header: Employee Name, Status & Actions */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-[var(--outline)]/60">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 font-bold text-sm ${
              isProcessed
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
            }`}
          >
            <User className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-base text-[var(--ink)] truncate">
              {employee.name}
            </h3>
            {employee.designation && (
              <p className="text-xs text-[var(--muted)] truncate">
                {employee.designation}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick WhatsApp slip button */}
          <button
            type="button"
            onClick={handleShareWhatsAppSlip}
            className="w-8 h-8 rounded-xl border border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 flex items-center justify-center cursor-pointer transition-colors"
            title="Send slip via WhatsApp"
            aria-label="Send slip via WhatsApp"
          >
            <Share2 className="w-4 h-4" />
          </button>

          {isProcessed ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Processed</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
              <Clock className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Pending</span>
            </span>
          )}

          <div className="w-8 h-8 rounded-xl bg-[var(--surface)] flex items-center justify-center text-[var(--muted)] group-hover:text-indigo-600">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Salary & Advance Metrics Breakdown */}
      <div className="space-y-3">
        {/* Row 1: Fixed Pay & Bonus */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-[var(--surface)] p-2.5 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[11px] font-medium">Fixed Pay</span>
            <span className="font-bold text-sm text-[var(--ink)] tabular-nums">
              {formatNumber(fixedPay)}
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2.5 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[11px] font-medium">Bonus</span>
            <span
              className={`font-bold text-sm tabular-nums ${
                bonus > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--ink)]'
              }`}
            >
              +{formatNumber(bonus)}
            </span>
          </div>
        </div>

        {/* Row 2: Advance Flow (Opening, This Month, Total) */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[10px] font-medium truncate" title="Earlier months advance minus recovery">
              Opening Adv.
            </span>
            <span className="font-semibold text-xs tabular-nums text-[var(--ink)]">
              {formatNumber(openingAdvance)}
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[10px] font-medium truncate" title="Advance taken this month">
              Adv. This Mo.
            </span>
            <span
              className={`font-semibold text-xs tabular-nums ${
                advanceThisMonth > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-[var(--ink)]'
              }`}
            >
              +{formatNumber(advanceThisMonth)}
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[10px] font-medium truncate" title="Opening + Advance this month">
              Adv. Total
            </span>
            <span className="font-bold text-xs tabular-nums text-[var(--ink)]">
              {formatNumber(advanceTotal)}
            </span>
          </div>
        </div>

        {/* Row 3: Advance Settlement (Recovery, Advance Balance) */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-[var(--surface)] p-2.5 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[11px] font-medium">Recovery (Deduction)</span>
            <span
              className={`font-bold text-sm tabular-nums ${
                recovery > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--ink)]'
              }`}
            >
              -{formatNumber(recovery)}
            </span>
          </div>

          <div className="bg-[var(--surface)] p-2.5 rounded-xl border border-[var(--outline)]/40">
            <span className="text-[var(--muted)] block text-[11px] font-medium">Advance Balance</span>
            <span
              className={`font-bold text-sm tabular-nums ${
                advanceBalance > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-[var(--muted)]'
              }`}
            >
              {formatNumber(advanceBalance)}
            </span>
          </div>
        </div>

        {/* Net Salary Payable Highlight */}
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">
              Net Salary Payable
            </span>
            <span className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">
              Fixed ({formatNumber(fixedPay)}) + Bonus ({formatNumber(bonus)}) - Rec ({formatNumber(recovery)})
            </span>
          </div>

          <div className="text-right">
            <span className="text-lg sm:text-xl font-black tabular-nums text-emerald-900 dark:text-emerald-100">
              Rs. {formatNumber(netSalaryPayable)}
            </span>
          </div>
        </div>
      </div>

      {/* Tap hint */}
      <div className="mt-3 pt-2 text-center border-t border-[var(--outline)]/30 text-[11px] text-[var(--muted)] flex items-center justify-center gap-1">
        <Edit3 className="w-3 h-3 text-indigo-500" />
        <span>Tap card to edit bonus, advance & recovery</span>
      </div>
    </div>
  );
};
