import React from 'react';
import { useFlock } from '../context/FlockContext';
import { ApprovalStatus, EntryCategory, LedgerEntry, PaymentMethod } from '../types/farm';
import { computeCashRunningBalances, formatPKR } from '../utils/farmCalculations';
import { userText } from './text';
import { UserEntryList } from './UserEntryList';

interface BookProps {
  onViewReceipt: (base64: string) => void;
  onReply: (entry: LedgerEntry) => void;
}

export const CashBook: React.FC<BookProps> = (props) => {
  const { s, prefs, entries, summary } = useFlock();
  const t = userText(prefs.language);
  const list = entries.filter(
    (e) => e.paymentMethod === PaymentMethod.CASH && e.category !== EntryCategory.LIVESTOCK_DEATH && e.amount > 0,
  );

  return (
    <div className="space-y-3">
      <div className="rounded-3xl border-2 border-[var(--emerald)] bg-[var(--card)] p-4 text-center">
        <p className="text-sm text-[var(--muted)]">{t.balance}</p>
        <p className="text-3xl font-extrabold tabular-nums">
          {formatPKR(summary.remainingCashBalance, s.currencyPrefix)}
        </p>
      </div>
      <UserEntryList entries={list} balances={computeCashRunningBalances(entries)} {...props} />
    </div>
  );
};

const PAYABLE: EntryCategory[] = [
  EntryCategory.EXPENSE,
  EntryCategory.LAND_EXPENSE,
  EntryCategory.MEDICINE_VET,
  EntryCategory.LIVESTOCK_BUY,
];

export const CreditBook: React.FC<BookProps> = (props) => {
  const { s, prefs, entries } = useFlock();
  const t = userText(prefs.language);
  const money = (n: number) => formatPKR(n, s.currencyPrefix);

  // Same supplier balance rule as the admin's supplier ledger.
  const parties = new Map<string, { billed: number; paid: number }>();
  for (const e of entries) {
    if (e.approvalStatus !== ApprovalStatus.APPROVED) continue;
    const isPayment = e.category === EntryCategory.SUPPLIER_PAYMENT;
    const isBill = e.paymentMethod === PaymentMethod.CREDIT && PAYABLE.includes(e.category);
    if (!isPayment && !isBill) continue;
    const name = (e.shepherdName || e.title).trim();
    if (!name) continue;
    const item = parties.get(name) ?? { billed: 0, paid: 0 };
    if (isPayment) item.paid += e.amount;
    else item.billed += e.amount;
    parties.set(name, item);
  }

  const list = entries.filter(
    (e) =>
      e.paymentMethod === PaymentMethod.CREDIT || e.category === EntryCategory.SUPPLIER_PAYMENT,
  );

  return (
    <div className="space-y-3">
      {Array.from(parties.entries()).map(([name, p]) => (
        <div key={name} className="rounded-2xl border-2 border-[var(--outline)] bg-[var(--card)] p-3">
          <p className="font-extrabold text-lg">🏪 {name}</p>
          <div className="grid grid-cols-3 gap-2 text-center text-sm mt-1">
            <p>{t.credit}<br /><b className="tabular-nums">{money(p.billed)}</b></p>
            <p>{t.paid}<br /><b className="tabular-nums">{money(p.paid)}</b></p>
            <p>{t.owed}<br /><b className="tabular-nums text-[var(--clay)]">{money(Math.max(0, p.billed - p.paid))}</b></p>
          </div>
        </div>
      ))}
      <UserEntryList entries={list} {...props} />
    </div>
  );
};
