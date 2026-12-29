import { AppStrings } from '../i18n/strings';
import {
  EntryCategory,
  JournalVoucherMeta,
  JVAdjustmentType,
  LedgerEntry,
  PaymentMethod,
} from '../types/farm';
import { formatPKR, toDateInputValue } from './farmCalculations';

const JV_TAG_REGEX = /^\[JV:([^|]+)\|([^|]+)\|([^|]*)\|([^|]+)\|([^|]+)\|([^|]*)\|([^|]*)\](?:\r?\n)?([\s\S]*)$/;

/**
 * Encodes Journal Voucher metadata into a standardized, safe note string.
 */
export function encodeJVNote(meta: JournalVoucherMeta): string {
  const vNum = (meta.voucherNumber || '').trim();
  const type = meta.adjustmentType || 'GENERAL_ADJUSTMENT';
  const refId = (meta.linkedEntryId || '').trim();
  const debit = (meta.debitHead || 'EXPENSE').trim();
  const credit = (meta.creditHead || 'CASH').trim();
  const orig = meta.originalAmount !== undefined ? String(meta.originalAmount) : '';
  const adj = meta.adjustedAmount !== undefined ? String(meta.adjustedAmount) : '';
  const narration = (meta.narration || '').trim();

  const tag = `[JV:${vNum}|${type}|${refId}|${debit}|${credit}|${orig}|${adj}]`;
  const cleanNarration = narration ? `\n${narration}` : '';
  return `${tag}${cleanNarration}`.slice(0, 500);
}

/**
 * Parses Journal Voucher metadata from an entry's note or title.
 */
export function parseJVMetadata(entry: LedgerEntry): JournalVoucherMeta | null {
  if (!entry) return null;

  // 1. Try matching the compact note tag
  if (entry.note) {
    const match = entry.note.match(JV_TAG_REGEX);
    if (match) {
      return {
        voucherNumber: match[1],
        adjustmentType: match[2] as JVAdjustmentType,
        linkedEntryId: match[3] || undefined,
        debitHead: match[4],
        creditHead: match[5],
        originalAmount: match[6] ? Number(match[6]) : undefined,
        adjustedAmount: match[7] ? Number(match[7]) : undefined,
        narration: (match[8] || '').trim(),
      };
    }
  }

  // 2. Check title fallback if category is JOURNAL_VOUCHER or title starts with JV-
  if (entry.category === EntryCategory.JOURNAL_VOUCHER || entry.title.startsWith('JV-')) {
    const titleMatch = entry.title.match(/^(JV-\d{4}-\d{3,4})/i);
    const voucherNumber = titleMatch ? titleMatch[1].toUpperCase() : 'JV-ENTRY';
    return {
      voucherNumber,
      adjustmentType: 'GENERAL_ADJUSTMENT',
      debitHead: 'EXPENSE',
      creditHead: entry.paymentMethod === PaymentMethod.CREDIT ? 'CREDIT' : 'CASH',
      narration: entry.note || entry.title,
    };
  }

  return null;
}

/**
 * Checks if an entry is a Journal Voucher.
 */
export function isJournalVoucher(entry: LedgerEntry): boolean {
  if (!entry) return false;
  return (
    entry.category === EntryCategory.JOURNAL_VOUCHER ||
    entry.title.startsWith('JV-') ||
    Boolean(parseJVMetadata(entry))
  );
}

/**
 * Finds if an existing entry was adjusted by a Journal Voucher.
 */
export function getAdjustingJVForEntry(
  entries: LedgerEntry[],
  targetEntryId: string,
): LedgerEntry | undefined {
  if (!targetEntryId) return undefined;
  return entries.find((e) => {
    if (!isJournalVoucher(e)) return false;
    const meta = parseJVMetadata(e);
    return meta?.linkedEntryId === targetEntryId;
  });
}

/**
 * Generates the next sequential JV number for a farm in a given year.
 * Format: JV-YYYY-0001 (e.g. JV-2026-0001)
 */
export function generateNextJVNumber(
  entries: LedgerEntry[],
  farmId: string,
  targetYear?: number,
): string {
  const year = targetYear || new Date().getFullYear();
  const prefix = `JV-${year}-`;

  let maxSeq = 0;
  for (const e of entries) {
    if (e.farmId !== farmId) continue;
    const meta = parseJVMetadata(e);
    const vNum = (meta?.voucherNumber || (e.title.startsWith('JV-') ? e.title : '')).toUpperCase();
    if (vNum.startsWith(prefix)) {
      const seqStr = vNum.replace(prefix, '').split(/[^0-9]/)[0];
      const seqNum = parseInt(seqStr, 10);
      if (!isNaN(seqNum) && seqNum > maxSeq) {
        maxSeq = seqNum;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(4, '0');
  return `${prefix}${nextSeq}`;
}

/**
 * Localized plain text label for adjustment types.
 */
export function getJVTypeLabel(type: JVAdjustmentType, s: AppStrings): string {
  switch (type) {
    case 'AMOUNT_ADJUSTMENT':
      return s.jvTypeAmountAdjustment;
    case 'HEAD_TRANSFER':
      return s.jvTypeHeadTransfer;
    case 'ENTRY_REVERSAL':
      return s.jvTypeEntryReversal;
    case 'SHEPHERD_OFFSET':
      return s.jvTypeShepherdOffset;
    case 'DISCOUNT_ALLOWANCE':
      return s.jvTypeDiscountAllowance;
    case 'GENERAL_ADJUSTMENT':
    default:
      return s.jvTypeGeneralAdjustment;
  }
}

/**
 * Formats a clean WhatsApp text message for a Journal Voucher.
 */
export function formatJVWhatsAppText(
  jv: LedgerEntry,
  meta: JournalVoucherMeta | null,
  farmName: string,
  s: AppStrings,
): string {
  const vNum = meta?.voucherNumber || jv.title;
  const dateStr = toDateInputValue(jv.entryDateMillis);
  const typeStr = meta?.adjustmentType ? getJVTypeLabel(meta.adjustmentType, s) : s.jvTitle;
  const amountStr = formatPKR(jv.amount, s.currencyPrefix);
  const narration = meta?.narration || jv.note || '';

  const lines: string[] = [
    `📜 *${farmName}*`,
    `*${s.jvTitle} (Journal Voucher)*`,
    `━━━━━━━━━━━━━━━━━━`,
    `🔢 *${s.jvNumberLabel}:* ${vNum}`,
    `📅 *${s.jvDateLabel}:* ${dateStr}`,
    `🏷️ *${s.jvTypeLabel}:* ${typeStr}`,
    `💰 *${s.jvAdjustmentAmountLabel}:* ${amountStr}`,
    `🔄 *Debit:* ${meta?.debitHead || 'EXPENSE'} | *Credit:* ${meta?.creditHead || (jv.paymentMethod === PaymentMethod.CREDIT ? 'CREDIT' : 'CASH')}`,
  ];

  if (meta?.linkedEntryTitle) {
    lines.push(`🔗 *${s.jvOriginalEntryLabel}:* ${meta.linkedEntryTitle}`);
  }
  if (jv.shepherdName) {
    lines.push(`👤 *${s.shepherdsHeading}:* ${jv.shepherdName}`);
  }
  if (narration) {
    lines.push(`📝 *${s.jvNarrationLabel}:* ${narration}`);
  }

  lines.push(`━━━━━━━━━━━━━━━━━━`);
  lines.push(`✅ _FlockLedger Journal Voucher System_`);

  return lines.join('\n');
}
