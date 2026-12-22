import React, { useRef, useState } from 'react';
import { useFlock } from '../context/FlockContext';
import { getCategoryLabel } from '../i18n/strings';
import { ApprovalStatus, LedgerEntry, PaymentMethod } from '../types/farm';
import {
  filterEntriesByPeriod,
  formatDateShort,
  formatMonthYear,
  formatPKR,
  formatWeekRange,
  isCashInflowCategory,
  toDateInputValue,
} from '../utils/farmCalculations';
import { exportElementAsPdf } from '../utils/pdfExport';
import { inSection, SECTION_STYLE, SectionId } from './sections';
import { exportSheet } from './sheetExport';
import { userText } from './text';
import { Chip } from './ui';
import { UserEntryList } from './UserEntryList';

type Period = 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'ALL';
const SECTIONS: SectionId[] = ['trade', 'stock', 'general', 'medical', 'feed', 'shepherd', 'landExpense', 'landIncome'];

export const UserReports: React.FC<{
  onViewReceipt: (base64: string) => void;
  onReply: (entry: LedgerEntry) => void;
}> = ({ onViewReceipt, onReply }) => {
  const { s, prefs, activeFarm, entries, showToast } = useFlock();
  const t = userText(prefs.language);
  const [period, setPeriod] = useState<Period>('MONTHLY');
  const [anchor, setAnchor] = useState(() => new Date());
  const [section, setSection] = useState<SectionId | 'all'>('all');
  const [busy, setBusy] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const step = (dir: number) =>
    setAnchor((d) =>
      period === 'WEEKLY'
        ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * dir)
        : period === 'MONTHLY'
          ? new Date(d.getFullYear(), d.getMonth() + dir, 1)
          : new Date(d.getFullYear() + dir, 0, 1),
    );

  const periodLabel =
    period === 'WEEKLY'
      ? formatWeekRange(anchor.getTime())
      : period === 'MONTHLY'
        ? formatMonthYear(anchor.getFullYear(), anchor.getMonth())
        : period === 'YEARLY'
          ? String(anchor.getFullYear())
          : t.all;

  const list = filterEntriesByPeriod({
    entries,
    mode: period,
    weekAnchorMillis: anchor.getTime(),
    year: anchor.getFullYear(),
    monthZeroBased: anchor.getMonth(),
  })
    .filter((e) => e.approvalStatus !== ApprovalStatus.REJECTED)
    .filter((e) => section === 'all' || inSection(e, section))
    .sort((a, b) => a.entryDateMillis - b.entryDateMillis);

  // Totals count only what the admin has approved.
  const approved = list.filter((e) => e.approvalStatus === ApprovalStatus.APPROVED);
  const sum = (rows: LedgerEntry[]) => rows.reduce((n, e) => n + e.amount, 0);
  const income = sum(approved.filter((e) => isCashInflowCategory(e.category)));
  const spent = sum(approved.filter((e) => !isCashInflowCategory(e.category)));
  const waiting = list.length - approved.length;
  const money = (n: number) => formatPKR(n, s.currencyPrefix);
  const title = `${activeFarm.name} · ${periodLabel} · ${section === 'all' ? t.all : t[section]}`;
  const fileBase = `FlockLedger_${section}_${toDateInputValue(Date.now())}`;
  const statusText = (e: LedgerEntry) =>
    e.approvalStatus === ApprovalStatus.APPROVED
      ? t.approved
      : e.approvalStatus === ApprovalStatus.QUESTION
        ? t.question
        : t.pending;
  const methodText = (e: LedgerEntry) =>
    e.paymentMethod === PaymentMethod.CREDIT ? t.credit : t.cash;

  const run = async (job: () => Promise<void>) => {
    if (busy || list.length === 0) return;
    setBusy(true);
    try {
      await job();
    } catch (err) {
      console.error('Export failed', err);
      showToast(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  const toPdf = () =>
    run(async () => {
      if (sheetRef.current) await exportElementAsPdf(sheetRef.current, `${fileBase}.pdf`, title);
    });

  const toSheet = () =>
    run(() =>
      exportSheet(`${fileBase}.xlsx`, [
        [title],
        [t.date, t.category, t.detail, t.amount, `${t.cash} / ${t.credit}`, ''],
        ...list.map((e) => [
          toDateInputValue(e.entryDateMillis),
          getCategoryLabel(e.category, s),
          e.shepherdName ? `${e.title} (${e.shepherdName})` : e.title,
          e.amount,
          methodText(e),
          statusText(e),
        ]),
        [],
        ['', '', `${t.income} (${t.approved})`, income],
        ['', '', `${t.expense} (${t.approved})`, spent],
      ]),
    );

  const cell: React.CSSProperties = { border: '1px solid #999', padding: '6px', fontSize: '13px' };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {(['WEEKLY', 'MONTHLY', 'YEARLY', 'ALL'] as Period[]).map((p) => (
          <Chip
            key={p}
            active={period === p}
            onClick={() => {
              setPeriod(p);
              setAnchor(new Date());
            }}
            className="!px-1"
          >
            {p === 'WEEKLY' ? t.week : p === 'MONTHLY' ? t.month : p === 'YEARLY' ? t.year : t.all}
          </Chip>
        ))}
      </div>

      {period !== 'ALL' && (
        <div className="flex items-center justify-between gap-2" dir="ltr">
          <Chip active={false} onClick={() => step(-1)} className="w-16">◀</Chip>
          <span className="font-extrabold text-center">{periodLabel}</span>
          <Chip active={false} onClick={() => step(1)} className="w-16">▶</Chip>
        </div>
      )}

      <div>
        <p className="font-extrabold mb-2">{t.category}</p>
        <div className="grid grid-cols-2 gap-2">
          <Chip active={section === 'all'} onClick={() => setSection('all')} className="col-span-2">
            {t.all}
          </Chip>
          {SECTIONS.map((id) => (
            <Chip key={id} active={section === id} onClick={() => setSection(id)} className="!text-sm">
              {SECTION_STYLE[id].icon}{' '}
              {id === 'landExpense' || id === 'landIncome' ? `${t.landFarm}: ${t[id]}` : t[id]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3">
          <p className="text-sm text-[var(--muted)]">{t.income}</p>
          <p className="text-lg font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">{money(income)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3">
          <p className="text-sm text-[var(--muted)]">{t.expense}</p>
          <p className="text-lg font-extrabold tabular-nums">{money(spent)}</p>
        </div>
      </div>
      {waiting > 0 && <p className="text-center text-sm font-bold">⏳ {t.pending}: {waiting}</p>}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={toPdf}
          disabled={busy || list.length === 0}
          className="min-h-[60px] rounded-2xl bg-[#a8302c] text-white text-lg font-extrabold cursor-pointer disabled:opacity-50"
        >
          🖨️ {t.pdf}
        </button>
        <button
          type="button"
          onClick={toSheet}
          disabled={busy || list.length === 0}
          className="min-h-[60px] rounded-2xl bg-[#2e7d4f] text-white text-lg font-extrabold cursor-pointer disabled:opacity-50"
        >
          📊 {t.sheet}
        </button>
      </div>

      <UserEntryList
        key={`${period}-${section}-${periodLabel}`}
        entries={list}
        onViewReceipt={onViewReceipt}
        onReply={onReply}
      />

      {/* Off-screen printable sheet used for the PDF */}
      <div style={{ position: 'fixed', left: '-10000px', top: 0 }} aria-hidden="true">
        <div
          ref={sheetRef}
          dir={prefs.language === 'sd' ? 'rtl' : 'ltr'}
          style={{ width: '760px', padding: '16px', background: '#fff', color: '#111' }}
        >
          <h2 data-pdf-row style={{ fontSize: '20px', fontWeight: 700, paddingBottom: '10px' }}>{title}</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <tr data-pdf-row>
                {[t.date, t.category, t.detail, `${t.cash} / ${t.credit}`, t.amount].map((h) => (
                  <th key={h} style={cell}>{h}</th>
                ))}
              </tr>
              {list.map((e) => (
                <tr key={e.id} data-pdf-row>
                  <td style={cell}>{formatDateShort(e.entryDateMillis)}</td>
                  <td style={cell}>{getCategoryLabel(e.category, s)}</td>
                  <td style={cell}>
                    {e.title}
                    {e.shepherdName ? ` (${e.shepherdName})` : ''}
                    {e.approvalStatus !== ApprovalStatus.APPROVED ? ` — ${statusText(e)}` : ''}
                  </td>
                  <td style={cell}>{methodText(e)}</td>
                  <td style={cell}>{money(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p data-pdf-row style={{ marginTop: '12px', fontWeight: 700 }}>
            {t.income}: {money(income)} · {t.expense}: {money(spent)}
          </p>
        </div>
      </div>
    </div>
  );
};
