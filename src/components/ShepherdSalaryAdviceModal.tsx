import React, { useState } from 'react';
import {
  Printer,
  Share2,
  X,
  User,
  Phone,
  CreditCard,
  FileText,
  DollarSign,
  TrendingDown,
  Gift,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { MergedShepherdRow } from './ShepherdModals';
import { ShepherdLedgerSummary, LedgerEntry, EntryCategory } from '../types/farm';
import { formatDateShort, formatPKR } from '../utils/farmCalculations';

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
  const { s, activeFarm, showToast } = useFlock();
  const [copied, setCopied] = useState(false);

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const monthPeriodStr = now.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });

  const fixedSalary = shepherd.fixedSalary || 10000;
  const totalAdvance = stats?.totalAdvance ?? 0;
  const advanceRecovery = stats?.advanceRecovery ?? 0;
  const outstandingAdvance = stats?.outstandingAdvance ?? Math.max(0, totalAdvance - advanceRecovery);
  const totalBonus = stats?.totalBonus ?? 0;
  const grossEarnings = fixedSalary + totalBonus;
  const netPayable = Math.max(0, grossEarnings - advanceRecovery);
  const salaryPaidToDate = stats?.totalSalary ?? 0;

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

  const slipNumber = `SA-${shepherd.name.slice(0, 3).toUpperCase()}-${now.getFullYear()}${String(
    now.getMonth() + 1,
  ).padStart(2, '0')}`;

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
      `💰 *مقرر ماهوار پگھار:* ${formatPKR(fixedSalary, s.currencyPrefix)}`,
      totalBonus > 0 ? `🎁 *بونس:* ${formatPKR(totalBonus, s.currencyPrefix)}` : '',
      `💵 *ڪل واجب الادا (Gross):* ${formatPKR(grossEarnings, s.currencyPrefix)}`,
      `🔻 *ايڊوانس ڪٽوتي / واپسي:* ${formatPKR(advanceRecovery, s.currencyPrefix)}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `✅ *صاف نيٽ پگھار ادا ٿيندڙ:* ${formatPKR(netPayable, s.currencyPrefix)}`,
      `⚠️ *باقي رهيل ايڊوانس بيلينس:* ${formatPKR(outstandingAdvance, s.currencyPrefix)}`,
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

          {/* Main Calculation Breakdown Table */}
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] overflow-hidden">
            <div className="px-4 py-3 bg-[var(--card-hi)] border-b border-[var(--outline)] font-bold text-sm flex items-center justify-between">
              <span>{s.salaryAdviceTitle} تفصيل</span>
              <span className="text-xs text-[var(--muted)]">حساب ڪتاب پگھار ۽ ايڊوانس</span>
            </div>
            <div className="divide-y divide-[var(--outline)] text-sm">
              <div className="p-3.5 flex items-center justify-between">
                <span className="text-[var(--muted)] font-medium flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  {s.shepherdFixedSalary} ({s.shepherdFixedSalaryLabel}):
                </span>
                <span className="font-black text-base tabular-nums">
                  {formatPKR(fixedSalary, s.currencyPrefix)}
                </span>
              </div>

              {totalBonus > 0 && (
                <div className="p-3.5 flex items-center justify-between">
                  <span className="text-[var(--muted)] font-medium flex items-center gap-2">
                    <Gift className="w-4 h-4 text-amber-500" />
                    {s.shepherdBonus}:
                  </span>
                  <span className="font-bold text-base tabular-nums text-amber-600 dark:text-amber-400">
                    + {formatPKR(totalBonus, s.currencyPrefix)}
                  </span>
                </div>
              )}

              <div className="p-3.5 flex items-center justify-between bg-[var(--card)] font-bold">
                <span>{s.salaryAdviceGross}:</span>
                <span className="font-black text-base tabular-nums">
                  {formatPKR(grossEarnings, s.currencyPrefix)}
                </span>
              </div>

              <div className="p-3.5 flex items-center justify-between">
                <span className="text-[var(--muted)] font-medium flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-rose-500" />
                  {s.shepherdDeductions}:
                </span>
                <span className="font-bold text-base tabular-nums text-rose-600 dark:text-rose-400">
                  - {formatPKR(advanceRecovery, s.currencyPrefix)}
                </span>
              </div>

              <div className="p-4 flex items-center justify-between bg-emerald-500/10 text-emerald-950 dark:text-emerald-100 border-t-2 border-emerald-500/30">
                <span className="font-black text-base">{s.salaryAdviceNetPayable}:</span>
                <span className="font-black text-xl tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatPKR(netPayable, s.currencyPrefix)}
                </span>
              </div>
            </div>
          </div>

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
                  {formatPKR(outstandingAdvance, s.currencyPrefix)}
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
