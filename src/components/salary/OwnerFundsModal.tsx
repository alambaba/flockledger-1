import React, { useState } from 'react';
import {
  Calendar,
  Landmark,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useSalary } from '../../context/SalaryContext';
import { formatNumber } from '../../utils/salaryCalculations';

interface OwnerFundsModalProps {
  onClose: () => void;
}

export const OwnerFundsModal: React.FC<OwnerFundsModalProps> = ({ onClose }) => {
  const { ownerFunds, addOwnerFund, deleteOwnerFund, overallFundSummary } = useSalary();

  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(amountText);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    addOwnerFund(parsed, note || 'Owner Capital Deposit', date);
    setAmountText('');
    setNote('');
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[var(--card)] rounded-t-3xl sm:rounded-3xl border border-[var(--outline)] max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[var(--card)] border-b border-[var(--outline)] px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-[var(--ink)]">
                Owner Funds Management
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Deposit funds to cover salaries & track net fund balance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Fund Balance Banner */}
          <div
            className={`p-4 rounded-2xl border ${
              overallFundSummary.isNegative
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-200'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-950 dark:text-emerald-100'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider block opacity-80">
                  Current Fund Balance
                </span>
                <span className="text-xl sm:text-2xl font-black tabular-nums">
                  Rs. {formatNumber(overallFundSummary.fundBalance)}
                </span>
              </div>
              <div className="text-right text-xs">
                <div>
                  <span className="opacity-75">Total Deposited: </span>
                  <span className="font-bold tabular-nums">
                    Rs. {formatNumber(overallFundSummary.totalOwnerFunds)}
                  </span>
                </div>
                <div>
                  <span className="opacity-75">Salaries Paid: </span>
                  <span className="font-bold tabular-nums">
                    Rs. {formatNumber(overallFundSummary.totalNetSalaryAllSavedMonths)}
                  </span>
                </div>
              </div>
            </div>
            {overallFundSummary.isNegative && (
              <p className="text-xs font-semibold mt-2 text-rose-700 dark:text-rose-300">
                Warning: Fund balance is negative. Additional owner funds are required to cover processed salaries.
              </p>
            )}
          </div>

          {/* Add Owner Funds Form */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] space-y-3"
          >
            <h4 className="text-xs font-bold text-[var(--muted)] uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-indigo-600" />
              <span>Add New Owner Funds</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1 sm:col-span-1">
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  Amount (Rs.) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="500"
                  required
                  value={amountText}
                  onChange={(e) => {
                    setAmountText(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. 50000"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1 sm:col-span-1">
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1 sm:col-span-1">
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  Note / Description
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Bank transfer"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-600 font-semibold">{error}</p>
            )}

            <button
              type="submit"
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-bold cursor-pointer hover:bg-indigo-700 transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Record Owner Funds</span>
            </button>
          </form>

          {/* List of Owner Funds Entries */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-[var(--muted)] uppercase tracking-wider">
              Deposit History ({ownerFunds.length} entries)
            </h4>

            {ownerFunds.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--muted)] rounded-2xl border border-[var(--outline)] bg-[var(--surface)]">
                No owner funds recorded yet. Add funds using the form above.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pe-1">
                {ownerFunds.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[var(--ink)] tabular-nums">
                          Rs. {formatNumber(entry.amount)}
                        </span>
                        <span className="text-[11px] text-[var(--muted)] flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[var(--muted)]" />
                          <span>{entry.date}</span>
                        </span>
                      </div>
                      <p className="text-xs text-[var(--muted)] truncate">
                        {entry.note || 'Owner Deposit'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteOwnerFund(entry.id)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
