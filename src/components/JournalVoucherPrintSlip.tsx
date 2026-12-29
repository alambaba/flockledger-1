import React, { useRef, useState } from 'react';
import { Download, Printer, Share2, X } from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { toImageSrc } from '../services/imageHelper';
import { JournalVoucherMeta, LedgerEntry, PaymentMethod } from '../types/farm';
import { formatDateShort, formatDateTime, formatPKR, toDateInputValue } from '../utils/farmCalculations';
import {
  formatJVWhatsAppText,
  getJVTypeLabel,
  parseJVMetadata,
} from '../utils/jvHelper';
import { exportElementAsPdf } from '../utils/pdfExport';

interface JournalVoucherPrintSlipProps {
  entry: LedgerEntry;
  linkedEntry?: LedgerEntry | null;
  onClose: () => void;
}

export const JournalVoucherPrintSlip: React.FC<JournalVoucherPrintSlipProps> = ({
  entry,
  linkedEntry,
  onClose,
}) => {
  const { s, activeFarm } = useFlock();
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const meta: JournalVoucherMeta = parseJVMetadata(entry) || {
    voucherNumber: entry.title.startsWith('JV-') ? entry.title.split(' ')[0] : 'JV-ENTRY',
    adjustmentType: 'GENERAL_ADJUSTMENT',
    debitHead: 'EXPENSE',
    creditHead: entry.paymentMethod === PaymentMethod.CREDIT ? 'CREDIT' : 'CASH',
    narration: entry.note || entry.title,
    originalAmount: linkedEntry?.amount,
  };

  const vNum = meta.voucherNumber || 'JV-ENTRY';
  const typeLabel = getJVTypeLabel(meta.adjustmentType, s);
  const slipImgSrc = toImageSrc(entry.receiptBase64);

  const handlePrintPdf = async () => {
    if (!printAreaRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const fileName = `${activeFarm.name.replace(/\s+/g, '_')}_${vNum}_${toDateInputValue(entry.entryDateMillis)}.pdf`;
      await exportElementAsPdf(printAreaRef.current, fileName, `${s.jvTitle} - ${vNum}`);
    } catch (err) {
      console.error('JV PDF export error:', err);
      window.print();
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareWhatsApp = () => {
    const text = formatJVWhatsAppText(entry, meta, activeFarm.name, s);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="relative w-full max-w-2xl bg-[var(--surface)] border border-[var(--outline)] rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Action Header */}
        <div className="no-print flex items-center justify-between border-b border-[var(--outline)] px-4 py-3 bg-[var(--card)]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-600 animate-pulse" />
            <h3 className="font-bold text-sm sm:text-base text-[var(--ink)]">
              {s.jvTitle} · {vNum}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold hover:bg-emerald-500/20 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{s.jvShareWhatsAppAction}</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handlePrintPdf()}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-600 text-white text-xs sm:text-sm font-semibold hover:bg-violet-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isExporting ? (
                <Printer className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{s.jvPrintAction}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card-hi)] cursor-pointer"
              aria-label={s.closeAction}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Voucher Slip */}
        <div className="max-h-[80vh] overflow-y-auto p-4 sm:p-6 bg-white text-neutral-900 select-text">
          <div
            ref={printAreaRef}
            className="w-full bg-white text-neutral-900 p-4 sm:p-6 rounded-2xl border-2 border-neutral-300 font-sans"
            style={{ minHeight: '650px' }}
          >
            {/* Top Ajrak Header Accent */}
            <div className="h-2 w-full rounded-full bg-linear-to-r from-red-700 via-neutral-900 to-blue-900 mb-4" />

            {/* Farm & Voucher Header */}
            <div className="border-b-2 border-neutral-800 pb-3 mb-4 text-center">
              <h1 className="text-xl sm:text-2xl font-black tracking-wide text-neutral-900 uppercase">
                {activeFarm.name}
              </h1>
              <p className="text-xs text-neutral-600 font-semibold tracking-wider uppercase mt-0.5">
                FlockLedger Farm Financials & Accounting
              </p>
              <div className="mt-2 inline-block px-4 py-1 rounded-full bg-violet-100 border border-violet-400 text-violet-900 font-extrabold text-sm uppercase tracking-widest">
                JOURNAL VOUCHER / جرنل واؤچر
              </div>
            </div>

            {/* Voucher Metadata Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-neutral-50 border border-neutral-200 rounded-xl p-3 mb-4 text-xs" data-pdf-row>
              <div>
                <span className="text-neutral-500 block uppercase font-medium">{s.jvNumberLabel}</span>
                <span className="font-bold text-sm font-mono text-violet-900">{vNum}</span>
              </div>
              <div>
                <span className="text-neutral-500 block uppercase font-medium">{s.jvDateLabel}</span>
                <span className="font-semibold text-neutral-800">{formatDateShort(entry.entryDateMillis)}</span>
              </div>
              <div>
                <span className="text-neutral-500 block uppercase font-medium">{s.jvTypeLabel}</span>
                <span className="font-semibold text-neutral-800 truncate block">{typeLabel}</span>
              </div>
              <div>
                <span className="text-neutral-500 block uppercase font-medium">{s.fieldPaymentMethod}</span>
                <span className="font-semibold text-neutral-800">
                  {entry.paymentMethod === PaymentMethod.CREDIT ? s.methodCredit : s.methodCash}
                </span>
              </div>
            </div>

            {/* Linked Entry Reference Box (if adjustment) */}
            {(meta.linkedEntryId || linkedEntry) && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50/80 border border-amber-300 text-xs" data-pdf-row>
                <div className="flex items-center justify-between font-bold text-amber-900 mb-1">
                  <span>🔗 {s.jvOriginalEntryLabel}:</span>
                  <span className="font-mono text-[11px] text-amber-700">ID: {meta.linkedEntryId || linkedEntry?.id}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between text-neutral-700">
                  <span>{linkedEntry ? linkedEntry.title : (meta.linkedEntryTitle || 'Referenced Transaction')}</span>
                  {(linkedEntry?.amount || meta.originalAmount) && (
                    <span className="font-bold font-mono">
                      {s.totalSpent}: {formatPKR(linkedEntry?.amount ?? meta.originalAmount ?? 0, s.currencyPrefix)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Double-Entry Debit / Credit Ledger Table */}
            <div className="mb-4 overflow-x-auto" data-pdf-row>
              <table className="w-full text-xs border border-neutral-300 border-collapse">
                <thead>
                  <tr className="bg-neutral-100 text-neutral-800 font-bold border-b border-neutral-300">
                    <th className="py-2 px-3 text-start w-10">Sr.</th>
                    <th className="py-2 px-3 text-start">{s.jvDebitHeadLabel} & Particulars</th>
                    <th className="py-2 px-3 text-end w-28">Debit (PKR)</th>
                    <th className="py-2 px-3 text-end w-28">Credit (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {/* Debit Line */}
                  <tr>
                    <td className="py-2.5 px-3 text-neutral-500 font-mono">01</td>
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-neutral-900">{meta.debitHead || 'EXPENSE'}</p>
                      <p className="text-[11px] text-neutral-600 font-medium">
                        Dr. To {entry.shepherdName ? `Shepherd: ${entry.shepherdName} · ` : ''}{typeLabel}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-end font-bold font-mono text-emerald-800">
                      {formatPKR(entry.amount, '')}
                    </td>
                    <td className="py-2.5 px-3 text-end font-mono text-neutral-400">-</td>
                  </tr>

                  {/* Credit Line */}
                  <tr>
                    <td className="py-2.5 px-3 text-neutral-500 font-mono">02</td>
                    <td className="py-2.5 px-3 ps-6">
                      <p className="font-bold text-neutral-900">
                        {meta.creditHead || (entry.paymentMethod === PaymentMethod.CREDIT ? 'CREDIT / PAYABLE' : 'CASH IN HAND')}
                      </p>
                      <p className="text-[11px] text-neutral-600 font-medium">
                        Cr. By {entry.paymentMethod === PaymentMethod.CREDIT ? s.methodCredit : s.methodCash}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-end font-mono text-neutral-400">-</td>
                    <td className="py-2.5 px-3 text-end font-bold font-mono text-neutral-800">
                      {formatPKR(entry.amount, '')}
                    </td>
                  </tr>

                  {/* Total Balanced Line */}
                  <tr className="bg-neutral-50 font-bold border-t-2 border-neutral-400">
                    <td colSpan={2} className="py-2 px-3 text-end uppercase text-neutral-700">
                      Total Balanced / ڪل ميزان:
                    </td>
                    <td className="py-2 px-3 text-end font-mono text-emerald-900 border-t border-neutral-400">
                      {formatPKR(entry.amount, '')}
                    </td>
                    <td className="py-2 px-3 text-end font-mono text-neutral-900 border-t border-neutral-400">
                      {formatPKR(entry.amount, '')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Narration Block */}
            <div className="mb-5 p-3 rounded-xl border border-neutral-300 bg-neutral-50 text-xs" data-pdf-row>
              <span className="font-bold text-neutral-700 block mb-1">
                📝 {s.jvNarrationLabel}:
              </span>
              <p className="text-neutral-900 leading-relaxed font-medium whitespace-pre-wrap">
                {meta.narration || entry.note || entry.title}
              </p>
            </div>

            {/* Attached Photo Evidence if available */}
            {slipImgSrc && (
              <div className="mb-5 p-3 rounded-xl border border-neutral-300 bg-neutral-50 text-xs" data-pdf-row>
                <span className="font-bold text-neutral-700 block mb-2">
                  📎 {s.jvAttachSlipLabel}:
                </span>
                <img
                  src={slipImgSrc}
                  alt="Voucher Evidence"
                  className="max-h-48 rounded-lg border object-contain mx-auto"
                />
              </div>
            )}

            {/* Audit & Authorization Signatures */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t-2 border-neutral-300 text-center text-xs" data-pdf-row>
              <div className="space-y-1">
                <div className="h-10 border-b border-dashed border-neutral-400 flex items-end justify-center pb-1 text-[11px] font-semibold text-neutral-800">
                  {entry.createdByName || 'Admin'}
                </div>
                <p className="font-semibold text-neutral-700">{s.jvPreparedBy}</p>
                <p className="text-[10px] text-neutral-500">{formatDateTime(entry.createdAtMillis)}</p>
              </div>

              <div className="space-y-1">
                <div className="h-10 border-b border-dashed border-neutral-400 flex items-end justify-center pb-1 text-[11px] font-semibold text-neutral-600">
                  Verified & Logged
                </div>
                <p className="font-semibold text-neutral-700">{s.jvCheckedBy}</p>
                <p className="text-[10px] text-neutral-500">Audit Check</p>
              </div>

              <div className="space-y-1">
                <div className="h-10 border-b border-dashed border-neutral-400 flex items-end justify-center pb-1 text-[11px] font-bold text-emerald-800">
                  Approved
                </div>
                <p className="font-semibold text-neutral-700">{s.jvApprovedBy}</p>
                <p className="text-[10px] text-neutral-500">{activeFarm.name} Admin</p>
              </div>
            </div>

            {/* Footer watermark */}
            <div className="mt-6 pt-2 border-t border-neutral-200 text-[10px] text-neutral-500 flex justify-between items-center">
              <span>FlockLedger Journal Voucher · Voucher ID: {entry.id}</span>
              <span>Generated on {new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
