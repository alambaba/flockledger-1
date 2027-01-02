import React, { useState } from 'react';
import {
  Printer,
  Share2,
  X,
  User,
  Phone,
  CreditCard,
  FileText,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { MergedShepherdRow } from './ShepherdModals';
import { ShepherdLedgerSummary, LedgerEntry, EntryCategory, PaymentMethod } from '../types/farm';
import { formatDateShort, formatPKR } from '../utils/farmCalculations';
import {
  computeShepherdSettlement,
  defaultSalaryMonth,
  monthKeyOf,
  salaryEntryDate,
  salaryTag,
} from '../utils/shepherdSalary';

interface Props {
  shepherd: MergedShepherdRow;
  stats?: ShepherdLedgerSummary;
  entries: LedgerEntry[];
  onClose: () => void;
}

export const ShepherdSalaryAdviceModal: React.FC<Props> = ({
  shepherd,
  stats,
  entries,
  onClose,
}) => {
  const { s, activeFarm, showToast, isAdmin, saveEntry } = useFlock();
  const [copied, setCopied] = useState(false);
  const [monthKey, setMonthKey] = useState(() => defaultSalaryMonth());
  const [salaryText, setSalaryText] = useState(String(shepherd.fixedSalary || 10000));
  const [daysText, setDaysText] = useState('');
  const [recoveryText, setRecoveryText] = useState('');
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const monthPeriodStr = new Date(salaryEntryDate(monthKey)).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  const monthlySalary = Number(salaryText) || 0;
  const calc = computeShepherdSettlement({
    entries,
    name: shepherd.name,
    monthKey,
    monthlySalary,
    days: daysText === '' ? null : Number(daysText),
    recovery: recoveryText === '' ? null : Number(recoveryText),
  });
  const totalAdvance = stats?.totalAdvance ?? 0;
  const advanceRecovery = stats?.advanceRecovery ?? 0;
  const salaryPaidToDate = stats?.totalSalary ?? 0;
  const isFutureMonth = monthKey > monthKeyOf(Date.now());
  const canSave = !calc.settled && !saving && !isFutureMonth && calc.earned > 0;

  // Books the full salary as an expense and the deducted advance as a recovery,
  // so cash drops by exactly the net amount handed over.
  const handleSettle = async () => {
    const question = `${shepherd.name} · ${monthPeriodStr}\nپگھار: ${calc.earned}\nايڊوانس ڪٽوتي: ${calc.recovery}\nهٿ ۾ ڏيڻا: ${calc.netPayable}\n\nمحفوظ ڪريان؟`;
    if (!canSave || !window.confirm(question)) return;
    setSaving(true);
    const base = {
      subCategory: '',
      livestockCount: 0,
      shepherdName: shepherd.name,
      note: `${salaryTag(monthKey)} ${calc.days}/${calc.daysInMonth} ڏينهن`,
      receiptBase64: null,
      entryDateMillis: salaryEntryDate(monthKey),
      paymentMethod: PaymentMethod.CASH,
    };
    const ok = await saveEntry({
      ...base,
      category: EntryCategory.SHEPHERD_SALARY,
      amount: calc.earned,
      title: `پگھار ${monthPeriodStr} - ${shepherd.name}`,
    });
    if (ok && calc.recovery > 0) {
      await saveEntry({
        ...base,
        category: EntryCategory.SHEPHERD_ADVANCE_RECOVERY,
        amount: calc.recovery,
        title: `ايڊوانس ڪٽوتي ${monthPeriodStr} - ${shepherd.name}`,
      });
    }
    setSaving(false);
  };

  // Filter entries for this shepherd
  const shepherdEntries = entries
    .filter(
      (e) =>
        e.shepherdName.trim().toLowerCase() === shepherd.name.trim().toLowerCase() &&
        (e.category === EntryCategory.SHEPHERD_SALARY ||
          e.category === EntryCategory.SHEPHERD_ADVANCE ||
          e.category === EntryCategory.SHEPHERD_ADVANCE_RECOVERY ||
          e.subCategory === 'SHEPHERD_BONUS'),
    )
    .sort((a, b) => b.entryDateMillis - a.entryDateMillis)
    .slice(0, 6);

  const slipNumber = `SA-${shepherd.name.slice(0, 3).toUpperCase()}-${monthKey.replace('-', '')}`;

  const handlePrint = () => {
    window.print();
  };

  const handleShareWhatsApp = () => {
    const textLines = [
      `📜 *${activeFarm.name} — سيليري اڊوائيس / پگھار پرچي*`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👤 *ڌراڙ:* ${shepherd.name}`,
      shepherd.fatherName ? `👨 *پيءُ جو نالو:* ${shepherd.fatherName}` : '',
      shepherd.phoneNumber ? `📞 *فون:* ${shepherd.phoneNumber}` : '',
      shepherd.cnic ? `🪪 *CNIC:* ${shepherd.cnic}` : '',
      `📅 *تاريخ:* ${dateStr} (${monthPeriodStr})`,
      `🔢 *پرچي نمبر:* ${slipNumber}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `💰 *مقرر ماهوار پگھار:* ${formatPKR(monthlySalary, s.currencyPrefix)}`,
      `📆 *ڪم جا ڏينهن:* ${calc.days}/${calc.daysInMonth}`,
      `💵 *هن مهيني جي پگھار:* ${formatPKR(calc.earned, s.currencyPrefix)}`,
      `🔻 *ايڊوانس ڪٽوتي:* ${formatPKR(calc.recovery, s.currencyPrefix)}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `✅ *صاف نيٽ پگھار:* ${formatPKR(calc.netPayable, s.currencyPrefix)}`,
      `⚠️ *اڳتي رهيل ايڊوانس:* ${formatPKR(calc.carryForward, s.currencyPrefix)}`,
      `💵 *ادا ٿيل پگھار:* ${formatPKR(salaryPaidToDate, s.currencyPrefix)}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `✨ Flockledger فارم مئنيجمينٽ سسٽم`,
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(textLines).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      showToast(s.salaryAdviceCopied);
    }

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(textLines)}`;
    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--card)] rounded-3xl border border-[var(--outline)] shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Dialog Bar (Hidden on print) */}
        <div className="no-print px-5 py-3.5 border-b border-[var(--outline)] bg-[var(--card)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center font-bold">
              <FileText className="w-5 h-5 text-[var(--emerald)]" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[var(--ink)]">{s.salaryAdviceTitle}</h3>
              <p className="text-xs text-[var(--muted)]">{shepherd.name} · {monthPeriodStr}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer hover:opacity-90 transition-opacity"
            >
              <Printer className="w-4 h-4" />
              <span>{s.salaryAdvicePrintA4}</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-sm font-bold cursor-pointer hover:bg-emerald-500/20 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{copied ? 'ڪاپي ٿي ويو' : s.salaryAdviceShareWhatsApp}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-[var(--card-hi)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet (Standard A4 formatting) */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 bg-[var(--surface)] text-[var(--ink)] print:p-8 print:bg-white print:text-black">
          {/* Header */}
          <div className="border-b-2 border-dashed border-[var(--outline)] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[var(--emerald)]">
                {activeFarm.name}
              </span>
              <h1 className="text-2xl font-black tracking-tight">{s.salaryAdviceTitle}</h1>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                {s.salaryAdvicePeriod}: <strong className="text-[var(--ink)]">{monthPeriodStr}</strong>
              </p>
            </div>
            <div className="text-start sm:text-end text-xs space-y-1">
              <div className="font-mono font-bold text-sm bg-[var(--card)] px-3 py-1 rounded-lg border border-[var(--outline)] inline-block">
                {slipNumber}
              </div>
              <p className="text-[var(--muted)]">
                {s.salaryAdviceDate}: <span className="font-semibold text-[var(--ink)]">{dateStr}</span>
              </p>
            </div>
          </div>

          {/* Shepherd Identity Box */}
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center font-bold text-xl shrink-0 overflow-hidden border border-[var(--outline)]">
              {shepherd.photoBase64 ? (
                <img
                  src={shepherd.photoBase64}
                  alt={shepherd.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-8 h-8 text-[var(--emerald)]" />
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 flex-1 text-sm">
              <div>
                <span className="text-xs text-[var(--muted)] block">{s.fieldShepherdName}:</span>
                <span className="font-black text-lg text-[var(--ink)]">{shepherd.name}</span>
              </div>
              {shepherd.fatherName && (
                <div>
                  <span className="text-xs text-[var(--muted)] block">{s.shepherdFatherNameLabel}:</span>
                  <span className="font-bold text-[var(--ink)]">{shepherd.fatherName}</span>
                </div>
              )}
              {shepherd.phoneNumber && (
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  <Phone className="w-3.5 h-3.5 text-[var(--emerald)]" />
                  <span>{shepherd.phoneNumber}</span>
                </div>
              )}
              {shepherd.cnic && (
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  <CreditCard className="w-3.5 h-3.5 text-[var(--emerald)]" />
                  <span>{shepherd.cnic}</span>
                </div>
              )}
            </div>
          </div>

          <div className="no-print grid grid-cols-2 gap-2">
            <label className="text-xs font-bold space-y-1">
              <span>مهينو</span>
              <input type="month" value={monthKey} onChange={(e) => { if (e.target.value) { setMonthKey(e.target.value); setDaysText(''); setRecoveryText(''); } }} className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm" />
            </label>
            <label className="text-xs font-bold space-y-1">
              <span>ماهوار پگھار</span>
              <input type="number" inputMode="numeric" value={salaryText} onChange={(e) => setSalaryText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm" />
            </label>
            <label className="text-xs font-bold space-y-1">
              <span>ڪم جا ڏينهن</span>
              <input type="number" inputMode="numeric" value={daysText} placeholder={String(calc.daysInMonth)} onChange={(e) => setDaysText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm" />
            </label>
            <label className="text-xs font-bold space-y-1">
              <span>ايڊوانس ڪٽوتي</span>
              <input type="number" inputMode="numeric" value={recoveryText} placeholder={String(calc.recovery)} onChange={(e) => setRecoveryText(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm" />
            </label>
          </div>

          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] divide-y divide-[var(--outline)] text-sm">
            <div className="p-3.5 flex items-center justify-between gap-3">
              <span>مقرر ماهوار پگھار</span>
              <span className="font-bold tabular-nums">{formatPKR(monthlySalary, s.currencyPrefix)}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <span>هن مهيني جي پگھار ({calc.days}/{calc.daysInMonth} ڏينهن)</span>
              <span className="font-bold tabular-nums">{formatPKR(calc.earned, s.currencyPrefix)}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <span>بقايا ايڊوانس</span>
              <span className="font-bold tabular-nums">{formatPKR(calc.outstandingAdvance, s.currencyPrefix)}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <span>ايڊوانس ڪٽوتي</span>
              <span className="font-bold tabular-nums">- {formatPKR(calc.recovery, s.currencyPrefix)}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <span>هٿ ۾ ڏيڻ جي رقم</span>
              <span className="font-bold tabular-nums">{formatPKR(calc.netPayable, s.currencyPrefix)}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <span>ايندڙ مهيني ڏانهن ايڊوانس</span>
              <span className="font-bold tabular-nums">{formatPKR(calc.carryForward, s.currencyPrefix)}</span>
            </div>
          </div>

          {isAdmin && (
            <div className="no-print space-y-2">
              {calc.pendingCount > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {calc.pendingCount} انٽريون منظوري جي انتظار ۾ آهن ۽ هن حساب ۾ شامل ناهن.
                </p>
              )}
              <button
                type="button"
                disabled={!canSave}
                onClick={handleSettle}
                className="w-full min-h-[48px] rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-bold cursor-pointer disabled:opacity-50"
              >
                {calc.settled ? 'هن مهيني جي پگھار داخل ٿيل آهي ✓' : 'پگھار محفوظ ڪريو'}
              </button>
            </div>
          )}

          {/* Advance Position Box */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-200">
              {s.salaryAdviceOutstandingAdvance}
            </h4>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[var(--card)] p-2 rounded-xl border border-[var(--outline)]">
                <span className="text-[11px] text-[var(--muted)] block">{s.shepherdAdvanceTaken}</span>
                <span className="font-bold text-sm tabular-nums">
                  {formatPKR(totalAdvance, s.currencyPrefix)}
                </span>
              </div>
              <div className="bg-[var(--card)] p-2 rounded-xl border border-[var(--outline)]">
                <span className="text-[11px] text-[var(--muted)] block">{s.shepherdDeductions}</span>
                <span className="font-bold text-sm tabular-nums text-emerald-600 dark:text-emerald-400">
                  {formatPKR(advanceRecovery, s.currencyPrefix)}
                </span>
              </div>
              <div className="bg-[var(--card)] p-2 rounded-xl border border-amber-500/40">
                <span className="text-[11px] text-amber-800 dark:text-amber-200 font-bold block">{s.shepherdBalanceLabel}</span>
                <span className="font-black text-sm tabular-nums text-amber-700 dark:text-amber-300">
                  {formatPKR(Math.max(0, totalAdvance - advanceRecovery), s.currencyPrefix)}
                </span>
              </div>
            </div>
          </div>

          {/* Recent Ledger Transactions */}
          {shepherdEntries.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                {s.salaryAdviceRecentEntries}
              </h4>
              <div className="rounded-xl border border-[var(--outline)] bg-[var(--card)] divide-y divide-[var(--outline)] text-xs">
                {shepherdEntries.map((e) => (
                  <div key={e.id} className="p-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-semibold block">{e.title || e.category}</span>
                      <span className="text-[var(--muted)] text-[10px]">
                        {formatDateShort(e.entryDateMillis)} · {e.paymentMethod}
                      </span>
                    </div>
                    <span className="font-bold font-mono text-sm">
                      {formatPKR(e.amount, s.currencyPrefix)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Signatures Section for A4 Print */}
          <div className="pt-8 border-t border-[var(--outline)] grid grid-cols-2 gap-8 text-center text-xs">
            <div className="space-y-6">
              <div className="h-10 border-b border-dashed border-[var(--ink)]/40 w-3/4 mx-auto" />
              <p className="font-bold text-[var(--muted)]">{s.salaryAdviceShepherdSignature}</p>
            </div>
            <div className="space-y-6">
              <div className="h-10 border-b border-dashed border-[var(--ink)]/40 w-3/4 mx-auto" />
              <p className="font-bold text-[var(--muted)]">{s.salaryAdviceAdminSignature}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
