import React from 'react';
import { useFlock } from '../context/FlockContext';
import { getCategoryLabel } from '../i18n/strings';
import { ApprovalStatus, LedgerEntry, PaymentMethod } from '../types/farm';
import { formatDateShort, formatPKR, isCashInflowCategory } from '../utils/farmCalculations';
import { userText } from './text';

export const UserEntryList: React.FC<{
  entries: LedgerEntry[];
  onViewReceipt: (base64: string) => void;
  onReply: (entry: LedgerEntry) => void;
  balances?: Record<string, number>;
  limit?: number;
}> = ({ entries, onViewReceipt, onReply, balances, limit = 30 }) => {
  const { s, prefs } = useFlock();
  const t = userText(prefs.language);
  const [shown, setShown] = React.useState(limit);

  if (entries.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-[var(--outline)] p-5 text-center text-sm text-[var(--muted)]">
        {t.empty}
      </p>
    );
  }

  const status = {
    [ApprovalStatus.PENDING]: { icon: '⏳', label: t.pending },
    [ApprovalStatus.APPROVED]: { icon: '✅', label: t.approved },
    [ApprovalStatus.REJECTED]: { icon: '❌', label: t.rejected },
    [ApprovalStatus.QUESTION]: { icon: '❓', label: t.question },
  };

  const sorted = [...entries].sort(
    (a, b) => b.entryDateMillis - a.entryDateMillis || b.createdAtMillis - a.createdAtMillis,
  );

  return (
    <div className="space-y-2">
      {sorted.slice(0, shown).map((e) => {
        const inflow = isCashInflowCategory(e.category);
        const photo = e.receiptBase64 || e.biometricPhotoBase64;
        return (
          <div key={e.id} className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 space-y-1.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-base break-words">{e.title}</p>
                <p className="text-xs text-[var(--muted)]">
                  {formatDateShort(e.entryDateMillis)} · {getCategoryLabel(e.category, s)} ·{' '}
                  {e.paymentMethod === PaymentMethod.CREDIT ? t.credit : t.cash}
                  {e.shepherdName ? ` · ${e.shepherdName}` : ''}
                </p>
              </div>
              <div className="text-end shrink-0">
                <p
                  className={`text-base font-extrabold tabular-nums ${
                    inflow ? 'text-emerald-700 dark:text-emerald-400' : ''
                  }`}
                >
                  {inflow ? '+ ' : ''}
                  {formatPKR(e.amount, s.currencyPrefix)}
                </p>
                <p className="text-xs font-semibold">
                  {status[e.approvalStatus].icon} {status[e.approvalStatus].label}
                </p>
              </div>
            </div>
            {balances && e.approvalStatus === ApprovalStatus.APPROVED && (
              <p className="text-xs text-[var(--muted)] tabular-nums">
                {t.balance}: {formatPKR(balances[e.id] ?? 0, s.currencyPrefix)}
              </p>
            )}
            {e.adminNote && <p className="text-sm rounded-xl bg-amber-500/10 px-3 py-1.5">{e.adminNote}</p>}
            <div className="flex flex-wrap gap-2">
              {photo && (
                <button
                  type="button"
                  onClick={() => onViewReceipt(photo)}
                  className="min-h-[40px] px-3 rounded-xl border border-[var(--outline)] text-sm font-semibold cursor-pointer"
                >
                  📷 {t.photo}
                </button>
              )}
              {e.approvalStatus === ApprovalStatus.QUESTION && (
                <button
                  type="button"
                  onClick={() => onReply(e)}
                  className="min-h-[40px] px-4 rounded-xl bg-amber-600 text-white text-sm font-bold cursor-pointer"
                >
                  {t.reply}
                </button>
              )}
            </div>
          </div>
        );
      })}
      {sorted.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + 30)}
          className="w-full min-h-[48px] rounded-2xl border border-[var(--outline)] font-bold cursor-pointer"
        >
          + {sorted.length - shown}
        </button>
      )}
    </div>
  );
};
