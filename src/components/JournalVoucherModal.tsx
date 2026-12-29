import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  ImagePlus,
  Receipt,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { getCategoryLabel } from '../i18n/strings';
import { compressImageFileToBase64 } from '../services/imageHelper';
import {
  ApprovalStatus,
  EntryCategory,
  JournalVoucherMeta,
  JVAdjustmentType,
  LedgerEntry,
  PaymentMethod,
} from '../types/farm';
import {
  formatDateShort,
  formatPKR,
  fromDateInputValue,
  toDateInputValue,
} from '../utils/farmCalculations';
import {
  encodeJVNote,
  generateNextJVNumber,
  getJVTypeLabel,
} from '../utils/jvHelper';

interface JournalVoucherModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetEntry?: LedgerEntry | null;
  onSuccess?: (jvEntry: LedgerEntry) => void;
}

export const JournalVoucherModal: React.FC<JournalVoucherModalProps> = ({
  isOpen,
  onClose,
  targetEntry,
  onSuccess,
}) => {
  const { s, activeFarm, entries, saveEntry, showToast } = useFlock();

  const defaultVoucherNo = generateNextJVNumber(entries, activeFarm.id);
  const isLinked = Boolean(targetEntry);

  const [voucherNumber, setVoucherNumber] = useState(defaultVoucherNo);
  const [dateValue, setDateValue] = useState(toDateInputValue(Date.now()));
  const [adjustmentType, setAdjustmentType] = useState<JVAdjustmentType>(
    isLinked ? 'AMOUNT_ADJUSTMENT' : 'GENERAL_ADJUSTMENT',
  );

  // Amount and Adjustment Calculation
  const originalAmount = targetEntry?.amount ?? 0;
  const [correctedAmountText, setCorrectedAmountText] = useState(
    isLinked && originalAmount > 0 ? String(originalAmount) : '',
  );
  const [adjustmentAmountText, setAdjustmentAmountText] = useState(
    isLinked && originalAmount > 0 ? String(originalAmount) : '',
  );

  // Heads / Accounts
  const [debitHead, setDebitHead] = useState<string>(
    targetEntry ? targetEntry.category : 'EXPENSE',
  );
  const [creditHead, setCreditHead] = useState<string>(
    targetEntry?.paymentMethod === PaymentMethod.CREDIT ? 'CREDIT' : 'CASH',
  );
  const [selectedShepherd, setSelectedShepherd] = useState<string>(
    targetEntry?.shepherdName || '',
  );
  const paymentMethod = targetEntry?.paymentMethod ?? PaymentMethod.CREDIT;

  // Narration
  const defaultNarration = targetEntry
    ? `Adjustment for Entry: ${targetEntry.title} (${getCategoryLabel(targetEntry.category, s)})`
    : '';
  const [narration, setNarration] = useState(defaultNarration);

  // Receipt / Voucher Slip Photo
  const [receiptBase64, setReceiptBase64] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Synchronize fields whenever modal is opened or targetEntry changes
  useEffect(() => {
    if (isOpen) {
      setVoucherNumber(generateNextJVNumber(entries, activeFarm.id));
      setDateValue(toDateInputValue(Date.now()));
      setAdjustmentType(targetEntry ? 'AMOUNT_ADJUSTMENT' : 'GENERAL_ADJUSTMENT');
      setCorrectedAmountText(targetEntry?.amount ? String(targetEntry.amount) : '');
      setAdjustmentAmountText(targetEntry?.amount ? String(targetEntry.amount) : '');
      setDebitHead(targetEntry ? targetEntry.category : 'EXPENSE');
      setCreditHead(targetEntry?.paymentMethod === PaymentMethod.CREDIT ? 'CREDIT' : 'CASH');
      setSelectedShepherd(targetEntry?.shepherdName || '');
      setNarration(
        targetEntry
          ? `Adjustment for Entry: ${targetEntry.title} (${getCategoryLabel(targetEntry.category, s)})`
          : '',
      );
      setReceiptBase64(null);
      setError(null);
    }
  }, [isOpen, targetEntry, entries, activeFarm.id, s]);

  if (!isOpen) return null;

  // Calculate delta amount for AMOUNT_ADJUSTMENT
  const parsedCorrected = Math.max(0, parseFloat(correctedAmountText.replace(/,/g, '')) || 0);
  const amountDelta = Math.abs(parsedCorrected - originalAmount);

  // Determine final voucher amount based on adjustment type
  const finalVoucherAmount =
    adjustmentType === 'AMOUNT_ADJUSTMENT'
      ? amountDelta
      : adjustmentType === 'ENTRY_REVERSAL'
        ? originalAmount
        : Math.max(0, parseFloat(adjustmentAmountText.replace(/,/g, '')) || 0);

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const b64 = await compressImageFileToBase64(file);
      setReceiptBase64(b64);
    } catch {
      setError('Unable to compress voucher photo');
    }
  };

  const applyQuickNarration = (text: string) => {
    if (!narration.trim()) {
      setNarration(text);
    } else {
      setNarration(`${narration.trim()} - ${text}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (!narration.trim()) {
      setError(s.jvNarrationPlaceholder || 'Please provide a narration/reason for this adjustment.');
      return;
    }

    if (finalVoucherAmount <= 0 && adjustmentType !== 'HEAD_TRANSFER') {
      setError('Adjustment amount must be greater than zero.');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const typeLabel = getJVTypeLabel(adjustmentType, s);
      const cleanVNum = voucherNumber.trim().toUpperCase() || defaultVoucherNo;

      const meta: JournalVoucherMeta = {
        voucherNumber: cleanVNum,
        adjustmentType,
        linkedEntryId: targetEntry?.id,
        linkedEntryTitle: targetEntry?.title,
        linkedEntryCategory: targetEntry?.category,
        originalAmount: targetEntry?.amount,
        adjustedAmount: adjustmentType === 'AMOUNT_ADJUSTMENT' ? parsedCorrected : undefined,
        debitHead,
        creditHead,
        narration: narration.trim(),
      };

      const titleSummary = targetEntry
        ? `${cleanVNum}: ${typeLabel} · ${targetEntry.title}`.slice(0, 100)
        : `${cleanVNum}: ${typeLabel} · ${narration.trim()}`.slice(0, 100);

      const jvDraft = {
        category: EntryCategory.JOURNAL_VOUCHER,
        subCategory: adjustmentType,
        amount: finalVoucherAmount,
        livestockCount: targetEntry?.livestockCount ?? 0,
        shepherdName: selectedShepherd.trim(),
        title: titleSummary,
        note: encodeJVNote(meta),
        receiptBase64,
        entryDateMillis: fromDateInputValue(dateValue),
        paymentMethod,
      };

      const ok = await saveEntry(jvDraft);
      if (!ok) {
        setError('Failed to save Journal Voucher.');
        return;
      }

      // If this JV adjusted an existing entry, update original entry's note/adminNote with the JV reference
      if (targetEntry) {
        const adjustmentTag = `[ADJUSTED_BY:${cleanVNum}]`;
        if (!targetEntry.note?.includes(adjustmentTag) && !targetEntry.adminNote?.includes(adjustmentTag)) {
          const updatedNote = targetEntry.note ? `${targetEntry.note}\n${adjustmentTag}` : adjustmentTag;
          await saveEntry({
            id: targetEntry.id,
            category: targetEntry.category,
            subCategory: targetEntry.subCategory,
            amount: adjustmentType === 'AMOUNT_ADJUSTMENT' ? parsedCorrected : targetEntry.amount,
            livestockCount: targetEntry.livestockCount,
            shepherdName: targetEntry.shepherdName,
            title: targetEntry.title,
            note: updatedNote.slice(0, 500),
            receiptBase64: targetEntry.receiptBase64,
            entryDateMillis: targetEntry.entryDateMillis,
            paymentMethod: targetEntry.paymentMethod,
          });
        }
      }

      const createdEntry: LedgerEntry = {
        id: `jv-${Date.now()}`,
        farmId: activeFarm.id,
        createdByName: 'Admin',
        createdByUid: 'admin',
        category: EntryCategory.JOURNAL_VOUCHER,
        subCategory: adjustmentType,
        amount: finalVoucherAmount,
        livestockCount: targetEntry?.livestockCount ?? 0,
        shepherdName: selectedShepherd.trim(),
        title: titleSummary,
        note: encodeJVNote(meta),
        receiptBase64,
        entryDateMillis: fromDateInputValue(dateValue),
        createdAtMillis: Date.now(),
        updatedAtMillis: Date.now(),
        approvalStatus: ApprovalStatus.APPROVED,
        adminNote: '',
        userReply: '',
        paymentMethod,
        allowedEmails: [],
      };

      showToast(s.jvSuccessToast);
      onClose();
      onSuccess?.(createdEntry);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error creating Journal Voucher');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="relative w-full max-w-xl bg-[var(--surface)] border border-[var(--outline)] rounded-3xl shadow-2xl overflow-hidden my-6">
        {/* Modal Top Header */}
        <div className="flex items-center justify-between border-b border-[var(--outline)] px-4 py-3 bg-[var(--card)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-600/15 text-violet-700 dark:text-violet-300 flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-[var(--ink)]">{s.jvTitle}</h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200 font-bold">
                  {voucherNumber}
                </span>
              </div>
              <p className="text-[11px] text-[var(--muted)]">{s.jvSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card-hi)] cursor-pointer"
            aria-label={s.closeAction}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 max-h-[82vh] overflow-y-auto text-xs sm:text-sm">
          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300 font-semibold">
              {error}
            </div>
          )}

          {/* Target Entry Snapshot Card (if adjusting an existing entry) */}
          {targetEntry && (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  {s.jvOriginalEntryLabel}
                </span>
                <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                  {formatDateShort(targetEntry.entryDateMillis)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div>
                  <p className="font-bold text-sm text-[var(--ink)]">{targetEntry.title}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {getCategoryLabel(targetEntry.category, s)}
                    {targetEntry.shepherdName ? ` · ${targetEntry.shepherdName}` : ''} ·{' '}
                    {targetEntry.paymentMethod === PaymentMethod.CREDIT ? s.methodCredit : s.methodCash}
                  </p>
                </div>
                <div className="text-end">
                  <span className="font-bold text-base font-mono text-[var(--ink)]">
                    {formatPKR(targetEntry.amount, s.currencyPrefix)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Voucher Details Row: Voucher Number & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.jvNumberLabel}
              </label>
              <input
                type="text"
                value={voucherNumber}
                onChange={(e) => setVoucherNumber(e.target.value.toUpperCase())}
                placeholder={defaultVoucherNo}
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] font-mono text-xs uppercase font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.jvDateLabel}
              </label>
              <input
                type="date"
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Adjustment Type Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.jvTypeLabel}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  'AMOUNT_ADJUSTMENT',
                  'HEAD_TRANSFER',
                  'ENTRY_REVERSAL',
                  'SHEPHERD_OFFSET',
                  'DISCOUNT_ALLOWANCE',
                  'GENERAL_ADJUSTMENT',
                ] as JVAdjustmentType[]
              ).map((type) => {
                const active = adjustmentType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAdjustmentType(type)}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold text-start flex flex-col justify-center transition cursor-pointer ${
                      active
                        ? 'border-violet-600 bg-violet-600/15 text-violet-800 dark:text-violet-200 font-bold'
                        : 'border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--card-hi)]'
                    }`}
                  >
                    <span>{getJVTypeLabel(type, s)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Amount Inputs depending on Adjustment Type */}
          {adjustmentType === 'AMOUNT_ADJUSTMENT' && isLinked ? (
            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-[var(--muted)] block">Original Amount</span>
                  <span className="font-bold text-sm font-mono text-[var(--ink)]">
                    {formatPKR(originalAmount, s.currencyPrefix)}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    New Corrected Amount
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={correctedAmountText}
                    onChange={(e) => setCorrectedAmountText(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] font-mono text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-[var(--outline)] flex items-center justify-between text-xs">
                <span className="text-[var(--muted)] font-semibold">
                  JV Adjustment Delta ({parsedCorrected >= originalAmount ? 'Debit / Add' : 'Credit / Reduce'}):
                </span>
                <span className="font-bold font-mono text-violet-700 dark:text-violet-300 text-sm">
                  {formatPKR(amountDelta, s.currencyPrefix)}
                </span>
              </div>
            </div>
          ) : adjustmentType === 'ENTRY_REVERSAL' && isLinked ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-red-700 dark:text-red-300">
                  Full Reversal of {targetEntry?.title}
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  Creates an offsetting credit voucher to nullify this transaction.
                </p>
              </div>
              <span className="font-bold font-mono text-sm text-red-700 dark:text-red-300">
                {formatPKR(originalAmount, s.currencyPrefix)}
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.jvAdjustmentAmountLabel} ({s.currencyPrefix})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={adjustmentAmountText}
                onChange={(e) => setAdjustmentAmountText(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          )}

          {/* Account Heads: Debit & Credit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.jvDebitHeadLabel}
              </label>
              <select
                value={debitHead}
                onChange={(e) => setDebitHead(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="EXPENSE">Expense (General)</option>
                <option value="FEED">Feed (چارو / گاهه)</option>
                <option value="MEDICINE_VET">Medicine / Vet (علاج / دوائون)</option>
                <option value="LAND_EXPENSE">Land Expense (زمين خرچ)</option>
                <option value="SHEPHERD_ADVANCE">Shepherd Advance (ڌراڙ ايڊوانس)</option>
                <option value="SHEPHERD_SALARY">Shepherd Salary (ڌراڙ پگھار)</option>
                <option value="LIVESTOCK_BUY">Livestock Purchase (مال خريداري)</option>
                <option value="LOSS_WRITEOFF">Loss / Write-off (نقصان رائٽ آف)</option>
                <option value="OTHER_EXPENSE">Other Expense (ٻيو خرچ)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.jvCreditHeadLabel}
              </label>
              <select
                value={creditHead}
                onChange={(e) => setCreditHead(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="CREDIT">Credit / Payable (اوڌر اڪائونٽ)</option>
                <option value="CASH">Cash in Hand (نقد کاتو)</option>
                <option value="OWNER_FUNDS">Owner Capital (مالڪ موڙي)</option>
                <option value="SHEPHERD_ADVANCE_RECOVERY">Shepherd Advance Recovery (ايڊوانس ڪٽوتي)</option>
                <option value="LIVESTOCK_SELL">Livestock Sale (مال وڪرو)</option>
                <option value="DISCOUNT_INCOME">Discount / Rebate (رعايت آمدني)</option>
              </select>
            </div>
          </div>

          {/* Shepherd / Party Selector */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.shepherdsHeading} / Party (Optional)
            </label>
            <select
              value={selectedShepherd}
              onChange={(e) => setSelectedShepherd(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">None / General Farm Ledger</option>
              {(activeFarm.shepherds ?? []).map((sh) => (
                <option key={sh} value={sh}>
                  {sh}
                </option>
              ))}
            </select>
          </div>

          {/* Narration / Reason (Mandatory) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.jvNarrationLabel} *
            </label>
            <textarea
              rows={2}
              value={narration}
              onChange={(e) => setNarration(e.target.value)}
              placeholder={s.jvNarrationPlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 leading-relaxed"
            />
            {/* Quick Narration Chips */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[
                'غلطي درستگي (Error correction)',
                'سپلائر رعايت (Supplier discount)',
                'خرچ هيڊ تبديلي (Category reclassification)',
                'اڳواٽ ايڊوانس سيٽنگ (Advance offset)',
                'انٽري منسوخي (Entry cancelled)',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => applyQuickNarration(chip.split(' (')[0])}
                  className="px-2 py-0.5 rounded-lg border border-[var(--outline)] bg-[var(--card)] text-[10px] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card-hi)] cursor-pointer"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Voucher Slip Attachment */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.jvAttachSlipLabel}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handlePhotoFile(e.target.files?.[0])}
            />

            {receiptBase64 ? (
              <div className="relative rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-violet-600" />
                  <span className="text-xs font-semibold">{s.photoAttached}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptBase64(null)}
                  className="p-1 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--card-hi)] cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-violet-600" />
                  <span>{s.takePhotoCamera}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--card-hi)] cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-violet-600" />
                  <span>{s.pickFromGallery}</span>
                </button>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--outline)]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
            >
              {s.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 text-white text-xs sm:text-sm font-bold hover:bg-violet-700 shadow-md inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? s.loadingText : s.jvSaveAction}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
