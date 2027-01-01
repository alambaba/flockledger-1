import React from 'react';
import { getCategoryLabel } from '../i18n/strings';
import type { AppStrings } from '../i18n/strings';
import { ApprovalStatus, EntryCategory, LedgerEntry, PaymentMethod } from '../types/farm';
import { formatDateShort, formatPKR, isCashInflowCategory } from '../utils/farmCalculations';
import { userText } from '../user/text';

interface Props {
  entries: LedgerEntry[];
  s: AppStrings;
  language: Parameters<typeof userText>[0];
  /** When true, entries that are not yet approved are listed but left out of the totals. */
  approvedOnly?: boolean;
}

const cell: React.CSSProperties = { border: '1px solid #555', padding: '7px 8px', textAlign: 'start' };
const num: React.CSSProperties = { ...cell, textAlign: 'end', whiteSpace: 'nowrap', fontWeight: 700 };
const head: React.CSSProperties = { ...cell, background: '#e4e4e4', fontWeight: 700 };
const table: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', marginBottom: '16px' };

/** Printable report body: a category summary, then one table per category. */
export const CategoryPdfReport: React.FC<Props> = ({ entries, s, language, approvedOnly = false }) => {
  const t = userText(language);
  const money = (n: number) => <bdi dir="ltr">{formatPKR(n, s.currencyPrefix)}</bdi>;
  const counts = (e: LedgerEntry) => !approvedOnly || e.approvalStatus === ApprovalStatus.APPROVED;
  const sum = (rows: LedgerEntry[], method: PaymentMethod) =>
    rows.filter((e) => counts(e) && e.paymentMethod === method).reduce((n, e) => n + e.amount, 0);

  const groups = Object.values(EntryCategory)
    .map((category) => {
      const rows = entries
        .filter((e) => e.category === category)
        .sort((a, b) => a.entryDateMillis - b.entryDateMillis);
      return {
        category,
        rows,
        cash: sum(rows, PaymentMethod.CASH),
        credit: sum(rows, PaymentMethod.CREDIT),
      };
    })
    .filter((g) => g.rows.length > 0);

  // Deaths are not money received or paid, so they stay out of the in/out totals.
  const moneyGroups = groups.filter((g) => g.category !== EntryCategory.LIVESTOCK_DEATH);
  const grand = (inflow: boolean) => {
    const list = moneyGroups.filter((g) => isCashInflowCategory(g.category) === inflow);
    const cash = list.reduce((n, g) => n + g.cash, 0);
    const credit = list.reduce((n, g) => n + g.credit, 0);
    return { cash, credit };
  };

  const statusText = (e: LedgerEntry) =>
    e.approvalStatus === ApprovalStatus.APPROVED
      ? ''
      : e.approvalStatus === ApprovalStatus.QUESTION
        ? t.question
        : t.pending;

  const totalsRow = (label: string, cash: number, credit: number) => (
    <tr key={label} data-pdf-row>
      <td style={head}>{label}</td>
      <td style={{ ...num, background: '#e4e4e4' }}>{money(cash)}</td>
      <td style={{ ...num, background: '#e4e4e4' }}>{money(credit)}</td>
      <td style={{ ...num, background: '#e4e4e4' }}>{money(cash + credit)}</td>
    </tr>
  );

  const columns = (first: string) => (
    <tr>
      {[first, t.cash, t.credit, t.total].map((h) => (
        <th key={h} style={head}>{h}</th>
      ))}
    </tr>
  );

  const income = grand(true);
  const expense = grand(false);

  return (
    <div dir={language === 'sd' ? 'rtl' : 'ltr'} style={{ color: '#000', fontSize: '14px' }}>
      <table style={table}>
        <tbody>
          {columns(t.category)}
          {groups.map((g) => (
            <tr key={g.category} data-pdf-row>
              <td style={cell}>{getCategoryLabel(g.category, s)}</td>
              <td style={num}>{money(g.cash)}</td>
              <td style={num}>{money(g.credit)}</td>
              <td style={num}>{money(g.cash + g.credit)}</td>
            </tr>
          ))}
          {totalsRow(`${t.total} ${t.income}`, income.cash, income.credit)}
          {totalsRow(`${t.total} ${t.expense}`, expense.cash, expense.credit)}
        </tbody>
      </table>

      {groups.map((g) => (
        <div key={g.category}>
          <div style={{ fontSize: '17px', fontWeight: 700, padding: '6px 0' }}>
            {getCategoryLabel(g.category, s)} ({g.rows.length})
          </div>
          <table style={{ ...table, marginBottom: '6px' }}>
            <tbody>
              <tr>
                {[t.date, t.detail, `${t.cash} / ${t.credit}`, t.amount].map((h) => (
                  <th key={h} style={head}>{h}</th>
                ))}
              </tr>
              {g.rows.map((e, i) => (
                // No page break after the last row, so the totals stay with it.
                <tr key={e.id} {...(i < g.rows.length - 1 ? { 'data-pdf-row': true } : {})}>
                  <td style={{ ...cell, whiteSpace: 'nowrap' }}><bdi dir="ltr">{formatDateShort(e.entryDateMillis)}</bdi></td>
                  <td style={cell}>
                    {e.title}
                    {e.shepherdName ? ` (${e.shepherdName})` : ''}
                    {statusText(e) ? ` — ${statusText(e)}` : ''}
                  </td>
                  <td style={cell}>{e.paymentMethod === PaymentMethod.CREDIT ? t.credit : t.cash}</td>
                  <td style={num}>{money(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table style={table}>
            <tbody>
              {columns('')}
              {totalsRow(t.total, g.cash, g.credit)}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};
