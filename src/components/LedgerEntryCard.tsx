import React from 'react';
import {
  Camera,
  Check,
  Edit3,
  HelpCircle,
  MessageSquareReply,
  Receipt,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AppStrings,
  getAnySubCategoryLabel,
  getCategoryColor,
  getCategoryLabel,
} from '../i18n/strings';
import {
  ApprovalStatus,
  EntryCategory,
  LedgerEntry,
  PaymentMethod,
} from '../types/farm';
import {
  formatDateShort,
  formatDateTime,
  formatPKR,
} from '../utils/farmCalculations';
import { isJournalVoucher, parseJVMetadata } from '../utils/jvHelper';
import { AdminReviewMode } from './ApprovalAndNotificationModals';
import { getBiometricMethodLabel } from './ShepherdBiometricPanel';

interface LedgerEntryCardProps {
  entry: LedgerEntry;
  s: AppStrings;
  isAdmin: boolean;
  onEdit?: (entry: LedgerEntry) => void;
  onViewReceipt?: (base64: string) => void;
  onApprove?: (entryId: string) => void;
  onReject?: (entryId: string) => void;
  onReviewEntry?: (entry: LedgerEntry, mode: AdminReviewMode) => void;
  onReplyQuestion?: (entry: LedgerEntry) => void;
  onAdjustJV?: (entry: LedgerEntry) => void;
  runningCashBalance?: number;
}

export const LedgerEntryCard: React.FC<LedgerEntryCardProps> = ({
  entry,
  s,
  isAdmin,
  onEdit,
  onViewReceipt,
  onApprove,
  onReject,
  onReviewEntry,
  onReplyQuestion,
  onAdjustJV,
  runningCashBalance,
}) => {
  const isJV = isJournalVoucher(entry);
  const jvMeta = isJV ? parseJVMetadata(entry) : null;
  const isAdjustedByJV = Boolean(
    entry.note && (entry.note.includes('[ADJUSTED_BY:') || entry.note.includes('JV-'))
  );

  const accentColor = isJV ? '#8B5CF6' : getCategoryColor(entry.category);
  const subLabel = getAnySubCategoryLabel(entry.category, entry.subCategory, s);

  const metaParts: string[] = [
    getCategoryLabel(entry.category, s),
    ...(subLabel ? [subLabel] : []),
    formatDateShort(entry.entryDateMillis),
    entry.paymentMethod === PaymentMethod.CREDIT ? s.methodCredit : s.methodCash,
  ];
  if (entry.createdByName) {
    metaParts.push(`${s.loggedByPrefix} ${entry.createdByName}`);
  }

  const canAdminReview =
    isAdmin &&
    (entry.approvalStatus === ApprovalStatus.PENDING ||
      entry.approvalStatus === ApprovalStatus.QUESTION) &&
    (onReviewEntry || onApprove || onReject);

  const canUserReply =
    !isAdmin && entry.approvalStatus === ApprovalStatus.QUESTION && Boolean(onReplyQuestion);

  return (
    <div
      className="print-card max-w-full min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3.5 sm:px-4 py-3.5 transition hover:border-[var(--emerald)]/40"
      style={{ borderInlineStartWidth: '4px', borderInlineStartColor: accentColor }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4
              dir="auto"
              className="w-full font-semibold text-sm text-[var(--ink)] break-words"
            >
              {entry.title}
            </h4>
            {isJV && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                <Scale className="w-3 h-3 shrink-0" />
                <span>{jvMeta?.voucherNumber || 'JV'}</span>
              </span>
            )}
            {!isJV && isAdjustedByJV && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                <Scale className="w-3 h-3 shrink-0" />
                <span>{s.jvAdjustedBadge}</span>
              </span>
            )}
            {!isAdmin && entry.approvalStatus === ApprovalStatus.APPROVED && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                · <Check className="w-3 h-3" /> {s.approvedBadge}
              </span>
            )}
            {entry.approvalStatus === ApprovalStatus.PENDING && (
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                · {s.pendingApprovalBadge}
              </span>
            )}
            {entry.approvalStatus === ApprovalStatus.QUESTION && (
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-300">
                · {s.questionBadge}
              </span>
            )}
            {entry.approvalStatus === ApprovalStatus.REJECTED && (
              <span className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                · {s.rejectedBadge}
              </span>
            )}
          </div>

          <p className="text-xs text-[var(--muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            {metaParts.map((part, idx) => (
              <React.Fragment key={`${part}-${idx}`}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{part}</span>
              </React.Fragment>
            ))}
          </p>

          {(entry.shepherdName || entry.livestockCount > 0 || entry.note) && (
            <div className="text-xs text-[var(--muted)] pt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
              {entry.shepherdName && (
                <span dir="auto" className="w-full font-medium text-[var(--ink)]/85">
                  {entry.shepherdName}
                </span>
              )}
              {entry.livestockCount > 0 && (
                <span className="tabular-nums font-medium">
                  {entry.livestockCount} {s.sheepUnit}
                </span>
              )}
              {entry.note && (
                <span dir="auto" className="w-full break-words opacity-85">
                  {entry.note}
                </span>
              )}
            </div>
          )}

          {entry.adminNote && (
            <div
              className={`mt-1.5 rounded-xl px-3 py-1.5 text-xs ${
                entry.approvalStatus === ApprovalStatus.REJECTED
                  ? 'bg-red-500/10 text-red-700 dark:text-red-300'
                  : entry.approvalStatus === ApprovalStatus.QUESTION
                    ? 'bg-amber-500/10 text-amber-800 dark:text-amber-200'
                    : 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <span className="font-bold">
                {entry.approvalStatus === ApprovalStatus.REJECTED
                  ? s.adminRejectionLabel
                  : entry.approvalStatus === ApprovalStatus.QUESTION
                    ? s.adminQuestionLabel
                    : s.adminNoteLabel}{' '}
              </span>
              <span>{entry.adminNote}</span>
            </div>
          )}

          {entry.userReply && (
            <div className="mt-1 rounded-xl bg-sky-500/10 text-sky-800 dark:text-sky-200 px-3 py-1.5 text-xs">
              <span className="font-bold">{s.userReplyLabel} </span>
              <span>{entry.userReply}</span>
            </div>
          )}
          {entry.biometricMethod && entry.biometricMethod !== 'NONE' && (
            <div className="mt-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-200 px-3 py-1.5 text-xs flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="inline-flex items-center gap-1 font-bold">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {s.biometricVerifiedBadge}
              </span>
              <span>· {entry.biometricProofNote || getBiometricMethodLabel(entry.biometricMethod, s)}</span>
              {Boolean(entry.biometricVerifiedAtMillis) && (
                <span className="opacity-80 tabular-nums">
                  · {formatDateTime(entry.biometricVerifiedAtMillis!)}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            {!isAdmin && entry.approvalStatus === ApprovalStatus.APPROVED && (
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500 text-white shadow-xs shrink-0"
                title={s.approvedBadge}
                aria-label={s.approvedBadge}
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}
            <span
              className="text-base font-bold tabular-nums"
              style={{ color: accentColor }}
            >
              {entry.category === EntryCategory.LIVESTOCK_DEATH
                ? `${entry.livestockCount} ${s.sheepUnit}`
                : formatPKR(entry.amount, s.currencyPrefix)}
            </span>
          </div>

          {runningCashBalance !== undefined && (
            <span className="text-[11px] text-[var(--muted)] tabular-nums">
              {s.runningBalanceLabel}: {formatPKR(runningCashBalance, s.currencyPrefix)}
            </span>
          )}
        </div>
      </div>

      <div className="no-print mt-2 flex flex-wrap items-center justify-end gap-2 empty:hidden">
        {entry.biometricPhotoBase64 && onViewReceipt && (
          <button
            type="button"
            onClick={() => onViewReceipt(entry.biometricPhotoBase64!)}
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-semibold hover:bg-emerald-500/20 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>{s.biometricViewPhotoBtn}</span>
          </button>
        )}

        {entry.receiptBase64 && onViewReceipt && (
          <button
            type="button"
            onClick={() => onViewReceipt(entry.receiptBase64!)}
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5 shrink-0" />
            <span>{s.viewReceipt}</span>
          </button>
        )}

        {isAdmin && onAdjustJV && !isJV && (
          <button
            type="button"
            onClick={() => onAdjustJV(entry)}
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-500/35 bg-purple-500/10 text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 text-xs sm:text-sm font-semibold cursor-pointer"
            title={s.jvAdjustEntryAction}
            aria-label={s.jvAdjustEntryAction}
          >
            <Scale className="w-3.5 h-3.5 shrink-0" />
            <span>{s.jvAdjustEntryAction}</span>
          </button>
        )}

        {isAdmin && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(entry)}
            className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
            aria-label={s.editEntryTitle}
          >
            <Edit3 className="w-4 h-4" />
          </button>
        )}
      </div>

      {canAdminReview && (
        <div className="no-print mt-3 pt-2.5 border-t border-[var(--outline)] grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end gap-2">
          {(onReviewEntry || onReject) && (
            <button
              type="button"
              onClick={() =>
                onReviewEntry ? onReviewEntry(entry, 'REJECT') : onReject?.(entry.id)
              }
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-500/40 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-500/10 cursor-pointer"
            >
              <X className="w-4 h-4 shrink-0" />
              <span>{s.rejectAction}</span>
            </button>
          )}
          {onReviewEntry && (
            <button
              type="button"
              onClick={() => onReviewEntry(entry, 'QUESTION')}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-500/40 text-amber-700 dark:text-amber-300 text-sm font-semibold hover:bg-amber-500/10 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>{s.askQuestionAction}</span>
            </button>
          )}
          {(onReviewEntry || onApprove) && (
            <button
              type="button"
              onClick={() =>
                onReviewEntry ? onReviewEntry(entry, 'APPROVE') : onApprove?.(entry.id)
              }
              className="col-span-2 sm:col-span-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold hover:opacity-95 cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{s.approveAction}</span>
            </button>
          )}
        </div>
      )}

      {canUserReply && onReplyQuestion && (
        <div className="no-print mt-3 pt-2.5 border-t border-[var(--outline)] flex items-center justify-end">
          <button
            type="button"
            onClick={() => onReplyQuestion(entry)}
            className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:opacity-95 cursor-pointer"
          >
            <MessageSquareReply className="w-4 h-4 shrink-0" />
            <span>{s.replyAndResubmitAction}</span>
          </button>
        </div>
      )}
    </div>
  );
};
