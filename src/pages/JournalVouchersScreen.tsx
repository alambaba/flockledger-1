import React, { useMemo, useState } from 'react';
import {
  Plus,
  Printer,
  Receipt,
  Scale,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import { JournalVoucherModal } from '../components/JournalVoucherModal';
import { JournalVoucherPrintSlip } from '../components/JournalVoucherPrintSlip';
import { useFlock } from '../context/FlockContext';
import { JVAdjustmentType, LedgerEntry, PaymentMethod } from '../types/farm';
import { formatDateShort, formatPKR } from '../utils/farmCalculations';
import {
  formatJVWhatsAppText,
  getJVTypeLabel,
  isJournalVoucher,
  parseJVMetadata,
} from '../utils/jvHelper';

interface JournalVouchersScreenProps {
  onOpenEntryModal?: (seed: { editingEntry?: LedgerEntry | null }) => void;
  onViewReceipt?: (base64: string) => void;
}

export const JournalVouchersScreen: React.FC<JournalVouchersScreenProps> = ({
  onOpenEntryModal,
  onViewReceipt,
}) => {
  const { s, isAdmin, activeFarm, entries, deleteEntry } = useFlock();

  const [activeFilter, setActiveFilter] = useState<'ALL' | JVAdjustmentType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingSlipEntry, setViewingSlipEntry] = useState<LedgerEntry | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filter only JVs belonging to the active farm
  const jvEntries = useMemo(() => {
    return entries
      .filter((e) => e.farmId === activeFarm.id && isJournalVoucher(e))
      .sort((a, b) => b.entryDateMillis - a.entryDateMillis || b.createdAtMillis - a.createdAtMillis);
  }, [entries, activeFarm.id]);

  // Map of all farm entries by ID to easily look up linked original entries
  const entriesById = useMemo(() => {
    const map = new Map<string, LedgerEntry>();
    for (const e of entries) {
      if (e.farmId === activeFarm.id) {
        map.set(e.id, e);
      }
    }
    return map;
  }, [entries, activeFarm.id]);

  // KPI calculations
  const kpis = useMemo(() => {
    let totalAdjusted = 0;
    let reversals = 0;
    let headTransfers = 0;

    for (const jv of jvEntries) {
      totalAdjusted += jv.amount;
      const meta = parseJVMetadata(jv);
      if (meta?.adjustmentType === 'ENTRY_REVERSAL') reversals += 1;
      if (meta?.adjustmentType === 'HEAD_TRANSFER') headTransfers += 1;
    }

    return {
      totalCount: jvEntries.length,
      totalAdjusted,
      reversals,
      headTransfers,
    };
  }, [jvEntries]);

  // Filtered list
  const filteredJVs = useMemo(() => {
    return jvEntries.filter((jv) => {
      const meta = parseJVMetadata(jv);
      if (activeFilter !== 'ALL' && meta?.adjustmentType !== activeFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const vNum = (meta?.voucherNumber || jv.title).toLowerCase();
        const narration = (meta?.narration || jv.note || '').toLowerCase();
        const shepherd = (jv.shepherdName || '').toLowerCase();
        const linked = (meta?.linkedEntryTitle || '').toLowerCase();
        if (
          !vNum.includes(q) &&
          !narration.includes(q) &&
          !shepherd.includes(q) &&
          !linked.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [jvEntries, activeFilter, searchQuery]);

  const handleDeleteJV = async (id: string) => {
    if (!isAdmin) return;
    await deleteEntry(id);
    setDeletingId(null);
  };

  const handleShareWhatsApp = (jv: LedgerEntry) => {
    const meta = parseJVMetadata(jv);
    const text = formatJVWhatsAppText(jv, meta, activeFarm.name, s);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto min-w-0">
      {/* Top Header Banner */}
      <div className="rounded-3xl border border-violet-500/30 bg-linear-to-r from-violet-600/10 via-purple-600/10 to-indigo-600/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg shadow-violet-600/25 shrink-0">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[var(--ink)] flex items-center gap-2">
              <span>{s.jvTitle}</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-violet-600 text-white font-bold">
                {kpis.totalCount}
              </span>
            </h2>
            <p className="text-xs text-[var(--muted)]">{s.jvSubtitle}</p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-violet-600 text-white font-bold text-xs sm:text-sm hover:bg-violet-700 shadow-md inline-flex items-center gap-2 cursor-pointer transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>{s.jvCreateAction}</span>
          </button>
        )}
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3.5 space-y-1">
          <span className="text-xs font-semibold text-[var(--muted)] block">{s.jvTotalCount}</span>
          <span className="text-xl sm:text-2xl font-black font-mono text-[var(--ink)]">
            {kpis.totalCount}
          </span>
        </div>
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3.5 space-y-1">
          <span className="text-xs font-semibold text-[var(--muted)] block">{s.jvTotalAdjusted}</span>
          <span className="text-xl sm:text-2xl font-black font-mono text-violet-700 dark:text-violet-300">
            {formatPKR(kpis.totalAdjusted, s.currencyPrefix)}
          </span>
        </div>
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3.5 space-y-1">
          <span className="text-xs font-semibold text-[var(--muted)] block">{s.jvReversalsCount}</span>
          <span className="text-xl sm:text-2xl font-black font-mono text-red-600 dark:text-red-400">
            {kpis.reversals}
          </span>
        </div>
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3.5 space-y-1">
          <span className="text-xs font-semibold text-[var(--muted)] block">{s.jvTransfersCount}</span>
          <span className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {kpis.headTransfers}
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Voucher No., reason, shepherd or transaction..."
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { key: 'ALL', label: s.catAll },
              { key: 'AMOUNT_ADJUSTMENT', label: s.jvTypeAmountAdjustment },
              { key: 'HEAD_TRANSFER', label: s.jvTypeHeadTransfer },
              { key: 'ENTRY_REVERSAL', label: s.jvTypeEntryReversal },
              { key: 'SHEPHERD_OFFSET', label: s.jvTypeShepherdOffset },
              { key: 'DISCOUNT_ALLOWANCE', label: s.jvTypeDiscountAllowance },
              { key: 'GENERAL_ADJUSTMENT', label: s.jvTypeGeneralAdjustment },
            ] as const
          ).map((filter) => {
            const active = activeFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setActiveFilter(filter.key)}
                className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white font-bold shadow-xs'
                    : 'border border-[var(--outline)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--card-hi)]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Journal Vouchers List */}
      {filteredJVs.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--outline)] bg-[var(--card)] p-8 sm:p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-violet-600/10 text-violet-600 mx-auto flex items-center justify-center">
            <Scale className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-base text-[var(--ink)]">{s.jvNoVouchersYet}</h3>
          <p className="text-xs text-[var(--muted)] max-w-sm mx-auto">
            Journal Vouchers allow rectifying transaction amounts, transferring heads, reversing entries, and auditing adjustments formally.
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-2 min-h-[42px] px-4 py-2 rounded-xl bg-violet-600 text-white font-bold text-xs sm:text-sm hover:bg-violet-700 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{s.jvCreateAction}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJVs.map((jv) => {
            const meta = parseJVMetadata(jv);
            const vNum = meta?.voucherNumber || (jv.title.startsWith('JV-') ? jv.title.split(' ')[0] : 'JV-ENTRY');
            const typeLabel = meta ? getJVTypeLabel(meta.adjustmentType, s) : s.jvTitle;
            const linkedOriginal = meta?.linkedEntryId ? entriesById.get(meta.linkedEntryId) : null;

            return (
              <div
                key={jv.id}
                className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-4 sm:p-5 shadow-xs transition hover:border-violet-500/40 space-y-3"
                style={{ borderInlineStartWidth: '5px', borderInlineStartColor: '#8B5CF6' }}
              >
                {/* Header Row */}
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs sm:text-sm px-2.5 py-0.5 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-200 font-extrabold">
                        {vNum}
                      </span>
                      <span className="text-xs font-bold text-[var(--ink)]">
                        {typeLabel}
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        · {formatDateShort(jv.entryDateMillis)}
                      </span>
                      {jv.paymentMethod && (
                        <span className="text-[11px] font-semibold text-neutral-500">
                          · {jv.paymentMethod === PaymentMethod.CREDIT ? s.methodCredit : s.methodCash}
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-sm text-[var(--ink)] break-words">
                      {jv.title}
                    </h4>
                  </div>

                  <div className="text-end shrink-0">
                    <span className="text-base sm:text-lg font-black font-mono text-violet-700 dark:text-violet-300">
                      {formatPKR(jv.amount, s.currencyPrefix)}
                    </span>
                  </div>
                </div>

                {/* Double-Entry Debit / Credit Chips */}
                {meta && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 font-bold border border-emerald-500/20 font-mono">
                      <span>Dr:</span> {meta.debitHead}
                    </span>
                    <span className="text-[var(--muted)] font-bold">➔</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-neutral-500/10 text-neutral-800 dark:text-neutral-200 font-bold border border-neutral-500/20 font-mono">
                      <span>Cr:</span> {meta.creditHead}
                    </span>
                    {jv.shepherdName && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-500/10 text-violet-800 dark:text-violet-200 font-semibold border border-violet-500/20">
                        👤 {jv.shepherdName}
                      </span>
                    )}
                  </div>
                )}

                {/* Linked Original Entry Banner (Clickable to view) */}
                {(linkedOriginal || meta?.linkedEntryId) && (
                  <div
                    onClick={() => linkedOriginal && onOpenEntryModal?.({ editingEntry: linkedOriginal })}
                    className={`rounded-2xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                      linkedOriginal ? 'cursor-pointer hover:bg-amber-500/20 transition' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-amber-800 dark:text-amber-200">🔗 {s.jvOriginalEntryLabel}:</span>
                      <span className="font-semibold text-[var(--ink)]">
                        {linkedOriginal ? linkedOriginal.title : meta?.linkedEntryTitle || meta?.linkedEntryId}
                      </span>
                    </div>
                    {linkedOriginal && (
                      <span className="font-bold font-mono text-amber-900 dark:text-amber-200">
                        {formatPKR(linkedOriginal.amount, s.currencyPrefix)}
                      </span>
                    )}
                  </div>
                )}

                {/* Narration */}
                {(meta?.narration || jv.note) && (
                  <p className="text-xs text-[var(--muted)] leading-relaxed italic bg-[var(--surface)] p-2.5 rounded-xl border border-[var(--outline)]">
                    {meta?.narration || jv.note}
                  </p>
                )}

                {/* Card Actions Toolbar */}
                <div className="no-print pt-2 border-t border-[var(--outline)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[11px] text-[var(--muted)]">
                    {s.jvPreparedBy}: <span className="font-semibold">{jv.createdByName || 'Admin'}</span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 ms-auto">
                    {jv.receiptBase64 && onViewReceipt && (
                      <button
                        type="button"
                        onClick={() => onViewReceipt(jv.receiptBase64!)}
                        className="min-h-[36px] px-2.5 py-1 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
                        title={s.viewReceipt}
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{s.viewReceipt}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(jv)}
                      className="min-h-[36px] px-2.5 py-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/20"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{s.jvShareWhatsAppAction}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setViewingSlipEntry(jv)}
                      className="min-h-[36px] px-3 py-1 rounded-xl bg-violet-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-violet-700 shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{s.jvPrintAction}</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          if (deletingId === jv.id) {
                            void handleDeleteJV(jv.id);
                          } else {
                            setDeletingId(jv.id);
                          }
                        }}
                        className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
                          deletingId === jv.id
                            ? 'border-red-600 bg-red-600 text-white font-bold'
                            : 'border-[var(--outline)] bg-[var(--surface)] text-red-600 dark:text-red-400 hover:bg-red-500/10'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deletingId === jv.id ? s.confirm : ''}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Journal Voucher Creation Modal */}
      {isModalOpen && (
        <JournalVoucherModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
        />
      )}

      {/* Printable Voucher Slip Modal */}
      {viewingSlipEntry && (
        <JournalVoucherPrintSlip
          entry={viewingSlipEntry}
          linkedEntry={
            parseJVMetadata(viewingSlipEntry)?.linkedEntryId
              ? entriesById.get(parseJVMetadata(viewingSlipEntry)!.linkedEntryId!)
              : null
          }
          onClose={() => setViewingSlipEntry(null)}
        />
      )}
    </div>
  );
};
