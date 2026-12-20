import React, { useState } from 'react';
import { AlertCircle, Check, Info, RotateCcw, X } from 'lucide-react';
import { CalculatedEmployeeMonthlySalary } from '../../types/salary';
import { formatMonthLabel, formatNumber } from '../../utils/salaryCalculations';

interface EditSalaryModalProps {
  calculation: CalculatedEmployeeMonthlySalary;
  onSave: (data: {
    bonus: number;
    advanceThisMonth: number;
    recovery: number;
    notes?: string;
  }) => void;
  onReset: () => void;
  onClose: () => void;
}

export const EditSalaryModal: React.FC<EditSalaryModalProps> = ({
  calculation,
  onSave,
  onReset,
  onClose,
}) => {
  const { employee, month, openingAdvance, fixedPay, record } = calculation;

  const [bonusText, setBonusText] = useState(
    record && record.bonus !== undefined ? String(record.bonus) : calculation.bonus ? String(calculation.bonus) : '0',
  );
  const [advanceText, setAdvanceText] = useState(
    record && record.advanceThisMonth !== undefined
      ? String(record.advanceThisMonth)
      : calculation.advanceThisMonth
      ? String(calculation.advanceThisMonth)
      : '0',
  );
  const [recoveryText, setRecoveryText] = useState(
    record && record.recovery !== undefined
      ? String(record.recovery)
      : calculation.recovery
      ? String(calculation.recovery)
      : '0',
  );
  const [notes, setNotes] = useState(record?.notes || '');
  const [error, setError] = useState<string | null>(null);

  // Live parsed values
  const parsedBonus = Math.max(0, parseFloat(bonusText) || 0);
  const parsedAdvanceThisMonth = Math.max(0, parseFloat(advanceText) || 0);
  const parsedRecovery = Math.max(0, parseFloat(recoveryText) || 0);

  // Live calculations
  const liveAdvanceTotal = openingAdvance + parsedAdvanceThisMonth;
  const isRecoveryExceeding = parsedRecovery > liveAdvanceTotal;
  const liveAdvanceBalance = Math.max(0, liveAdvanceTotal - parsedRecovery);
  const liveNetSalaryPayable = fixedPay + parsedBonus - parsedRecovery;

  const handleSetMaxRecovery = () => {
    // Cannot exceed advance total, and typically doesn't exceed earnings
    setRecoveryText(String(liveAdvanceTotal));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRecoveryExceeding) {
      setError(`Recovery cannot exceed Advance Total (${formatNumber(liveAdvanceTotal)}).`);
      return;
    }
    setError(null);
    onSave({
      bonus: parsedBonus,
      advanceThisMonth: parsedAdvanceThisMonth,
      recovery: parsedRecovery,
      notes: notes.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[var(--card)] rounded-t-3xl sm:rounded-3xl border border-[var(--outline)] max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 bg-[var(--card)] border-b border-[var(--outline)] px-5 py-4 flex items-center justify-between z-10">
          <div>
            <h3 className="font-bold text-lg text-[var(--ink)]">
              {employee.name}
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Monthly Salary for <span className="font-semibold text-indigo-600 dark:text-indigo-400">{formatMonthLabel(month)}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* Base Info Cards */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[var(--surface)] p-3 rounded-2xl border border-[var(--outline)]">
              <span className="text-[var(--muted)] block text-xs">Fixed Pay</span>
              <span className="text-base font-bold text-[var(--ink)] tabular-nums">
                Rs. {formatNumber(fixedPay)}
              </span>
            </div>

            <div className="bg-[var(--surface)] p-3 rounded-2xl border border-[var(--outline)]">
              <span className="text-[var(--muted)] block text-xs flex items-center gap-1">
                <span>Opening Advance</span>
                <span title="Calculated from earlier months' unrecovered advances">
                  <Info className="w-3.5 h-3.5 text-indigo-500 inline" />
                </span>
              </span>
              <span className="text-base font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                Rs. {formatNumber(openingAdvance)}
              </span>
            </div>
          </div>

          {/* Bonus Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              Bonus (Rs.)
            </label>
            <input
              type="number"
              min="0"
              step="100"
              value={bonusText}
              onChange={(e) => {
                setBonusText(e.target.value);
                setError(null);
              }}
              placeholder="0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Advance This Month Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              Advance this Month (Increases Advance)
            </label>
            <input
              type="number"
              min="0"
              step="500"
              value={advanceText}
              onChange={(e) => {
                setAdvanceText(e.target.value);
                setError(null);
              }}
              placeholder="0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Advance Total Live Summary */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-amber-900 dark:text-amber-200 font-bold block">
                Advance Total
              </span>
              <span className="text-amber-800/80 dark:text-amber-300/80 text-[11px]">
                Opening ({formatNumber(openingAdvance)}) + This Month ({formatNumber(parsedAdvanceThisMonth)})
              </span>
            </div>
            <div className="text-right">
              <span className="text-base font-extrabold text-amber-950 dark:text-amber-100 tabular-nums">
                Rs. {formatNumber(liveAdvanceTotal)}
              </span>
            </div>
          </div>

          {/* Recovery (Decreases Advance) Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--muted)]">
                Recovery (Deduction from Salary)
              </label>
              {liveAdvanceTotal > 0 && (
                <button
                  type="button"
                  onClick={handleSetMaxRecovery}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Max ({formatNumber(liveAdvanceTotal)})
                </button>
              )}
            </div>
            <input
              type="number"
              min="0"
              max={liveAdvanceTotal}
              step="500"
              value={recoveryText}
              onChange={(e) => {
                setRecoveryText(e.target.value);
                setError(null);
              }}
              placeholder="0"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-[var(--surface)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 ${
                isRecoveryExceeding
                  ? 'border-rose-500 focus:ring-rose-500 text-rose-600'
                  : 'border-[var(--outline)] focus:ring-indigo-500'
              }`}
            />
            {isRecoveryExceeding && (
              <p className="text-xs text-rose-600 font-medium flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Recovery cannot exceed Advance Total ({formatNumber(liveAdvanceTotal)}).</span>
              </p>
            )}
          </div>

          {/* Calculated Advance Balance and Net Salary */}
          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="bg-[var(--surface)] p-3 rounded-2xl border border-[var(--outline)]">
              <span className="text-[var(--muted)] block text-xs">Advance Balance</span>
              <span className="text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                Rs. {formatNumber(liveAdvanceBalance)}
              </span>
              <span className="text-[10px] text-[var(--muted)] block mt-0.5">
                Total - Recovery
              </span>
            </div>

            <div className="bg-emerald-500/15 border border-emerald-500/40 p-3 rounded-2xl">
              <span className="text-emerald-800 dark:text-emerald-300 font-bold block text-xs">
                Net Salary Payable
              </span>
              <span className="text-base font-black text-emerald-950 dark:text-emerald-100 tabular-nums">
                Rs. {formatNumber(liveNetSalaryPayable)}
              </span>
              <span className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80 block mt-0.5">
                Fixed + Bonus - Rec.
              </span>
            </div>
          </div>

          {/* Optional Note */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              Note (Optional)
            </label>
            <input
              type="text"
              maxLength={100}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Paid in cash, festive bonus"
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="submit"
              disabled={isRecoveryExceeding}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Save & Mark Processed</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {calculation.isProcessed && (
                <button
                  type="button"
                  onClick={onReset}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer hover:bg-amber-500/20"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset / Unmark</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className={`${
                  calculation.isProcessed ? '' : 'col-span-2'
                } min-h-[42px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--card)]`}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
