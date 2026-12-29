import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Edit3,
  MessageSquarePlus,
  Printer,
  Trash2,
} from 'lucide-react';
import { AdminReviewMode } from '../components/ApprovalAndNotificationModals';
import { EntryModalSeed } from '../components/EntryModals';
import { LedgerEntryCard } from '../components/LedgerEntryCard';
import { useFlock } from '../context/FlockContext';
import {
  getCategoryLabel,
  getLandSubCategoryLabel,
  getSubCategoryLabel,
} from '../i18n/strings';
import {
  ApprovalStatus,
  CommentStatus,
  EntryCategory,
  ExpenseSubCategory,
  LandExpenseSubCategory,
  LedgerEntry,
  PaymentMethod,
  ReportFilterMode,
} from '../types/farm';
import {
  computeCashRunningBalances,
  filterLedgerEntriesForReport,
  formatDateShort,
  formatDateTime,
  formatMonthYear,
  formatPKR,
  fromDateInputValue,
  isCashInflowCategory,
  toDateInputValue,
} from '../utils/farmCalculations';
import { exportElementAsPdf } from '../utils/pdfExport';

interface ReportsScreenProps {
  onOpenEntryModal: (seed: EntryModalSeed) => void;
  onViewReceipt: (base64: string) => void;
  onReviewEntry?: (entry: LedgerEntry, mode: AdminReviewMode) => void;
  onReplyQuestion?: (entry: LedgerEntry) => void;
  onAdjustJV?: (entry: LedgerEntry) => void;
}

export const ReportsScreen: React.FC<ReportsScreenProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
  onAdjustJV,
}) => {
  const {
    s,
    isAdmin,
    activeFarm,
    entries,
    comments,
    summary,
    approveEntry,
    rejectEntry,
    submitComment,
    resolveComment,
    deleteComment,
    exportCsv,
    exportFilteredJson,
    showToast,
  } = useFlock();

  const now = new Date();
  const [filterMode, setFilterMode] = useState<ReportFilterMode>(ReportFilterMode.DAILY);
  const [selectedDateStr, setSelectedDateStr] = useState(toDateInputValue(now.getTime()));
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedCategory, setSelectedCategory] = useState<EntryCategory | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [startDateStr, setStartDateStr] = useState(
    toDateInputValue(new Date(now.getFullYear(), now.getMonth(), 1).getTime()),
  );
  const [endDateStr, setEndDateStr] = useState(toDateInputValue(now.getTime()));
  const [includePending, setIncludePending] = useState(true);
  const [showDateBreakdown, setShowDateBreakdown] = useState(true);

  const [linkedEntryId, setLinkedEntryId] = useState<string>('');
  const [commentText, setCommentText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const [exportingPdf, setExportingPdf] = useState(false);
  const pdfSheetRef = useRef<HTMLDivElement>(null);

  const runningBalances = useMemo(() => computeCashRunningBalances(entries), [entries]);

  const filteredEntries = useMemo(
    () =>
      filterLedgerEntriesForReport({
        entries,
        mode: filterMode,
        selectedDateMillis: fromDateInputValue(selectedDateStr),
        year,
        monthZeroBased: month,
        filterCategory: selectedCategory,
        filterSubCategory: selectedSubCategory,
        customStartMillis: fromDateInputValue(startDateStr),
        customEndMillis: fromDateInputValue(endDateStr),
        includePending,
      }),
    [
      entries,
      filterMode,
      selectedDateStr,
      year,
      month,
      selectedCategory,
      selectedSubCategory,
      startDateStr,
      endDateStr,
      includePending,
    ],
  );

  const pdfTotals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    for (const e of filteredEntries) {
      if (e.approvalStatus === ApprovalStatus.REJECTED) continue;
      if (isCashInflowCategory(e.category)) inflow += e.amount;
      else outflow += e.amount;
    }
    return { inflow, outflow };
  }, [filteredEntries]);

  const handleExportPdf = async () => {
    const el = pdfSheetRef.current;
    if (!el || exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportElementAsPdf(
        el,
        `FlockLedger_Report_${toDateInputValue(Date.now())}.pdf`,
        `${s.appTitle} — ${activeFarm.name}`,
      );
      showToast(s.pdfGeneratedSuccess);
    } catch (err) {
      console.error('PDF export failed', err);
      showToast('Could not create the PDF. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const dateWiseGroups = useMemo(() => {
    const map = new Map<
      string,
      { dateKey: string; entries: LedgerEntry[]; inflows: number; outflows: number }
    >();
    for (const e of entries) {
      if (e.approvalStatus === ApprovalStatus.REJECTED) continue;
      if (!includePending && e.approvalStatus === ApprovalStatus.PENDING) continue;
      const dateKey = toDateInputValue(e.entryDateMillis);
      let group = map.get(dateKey);
      if (!group) {
        group = { dateKey, entries: [], inflows: 0, outflows: 0 };
        map.set(dateKey, group);
      }
      group.entries.push(e);
      if (
        e.approvalStatus === ApprovalStatus.APPROVED &&
        e.paymentMethod === PaymentMethod.CASH &&
        e.category !== EntryCategory.LIVESTOCK_DEATH
      ) {
        if (isCashInflowCategory(e.category)) group.inflows += e.amount;
        else group.outflows += e.amount;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [entries, includePending]);

  const filteredTotals = useMemo(() => {
    let inflows = 0;
    let outflows = 0;
    for (const e of filteredEntries) {
      if (e.approvalStatus !== ApprovalStatus.APPROVED) continue;
      if (e.paymentMethod !== PaymentMethod.CASH) continue;
      if (e.category === EntryCategory.LIVESTOCK_DEATH) continue;
      if (isCashInflowCategory(e.category)) inflows += e.amount;
      else outflows += e.amount;
    }
    return { inflows, outflows, net: inflows - outflows };
  }, [filteredEntries]);

  const stepMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  const stepDay = (delta: number) => {
    const baseMs = fromDateInputValue(selectedDateStr) ?? Date.now();
    const d = new Date(baseMs);
    d.setDate(d.getDate() + delta);
    setSelectedDateStr(toDateInputValue(d.getTime()));
  };

  const exportTag = useMemo(() => {
    if (filterMode === ReportFilterMode.DAILY) return selectedDateStr;
    if (filterMode === ReportFilterMode.MONTHLY) {
      return `${year}-${String(month + 1).padStart(2, '0')}`;
    }
    if (filterMode === ReportFilterMode.YEARLY) return String(year);
    if (filterMode === ReportFilterMode.CUSTOM) return `${startDateStr}_to_${endDateStr}`;
    return selectedCategory ?? 'all';
  }, [filterMode, selectedDateStr, year, month, startDateStr, endDateStr, selectedCategory]);

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await submitComment(linkedEntryId || null, commentText);
    setCommentText('');
    setLinkedEntryId('');
  };

  const openCommentsCount = comments.filter((c) => c.status === CommentStatus.OPEN).length;

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold">{s.reportsPageTitle}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => exportCsv(filteredEntries, `flockledger-1_${exportTag}.xlsx`)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
          >
            <Download className="w-4 h-4 shrink-0 text-[var(--emerald)]" />
            <span className="truncate">{s.exportCsvShare}</span>
          </button>
          <button
            type="button"
            onClick={() => exportFilteredJson(filteredEntries, exportTag)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
          >
            <Download className="w-4 h-4 shrink-0 text-[var(--emerald)]" />
            <span className="truncate">{s.exportJsonLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="disabled:opacity-60 min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-[15px] font-bold cursor-pointer hover:opacity-95 shadow-sm transition"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span className="truncate">{s.printA4Action}</span>
          </button>
        </div>
      </div>

      {/* Print-only A4 Header */}
      <div className="hidden print-only border-b border-neutral-300 pb-3 mb-3">
        <h1 className="text-xl font-bold">
          {s.appTitle} — {activeFarm.name}
        </h1>
        <p className="text-xs text-neutral-600">
          {s.reportsPageTitle} · {formatDateTime(Date.now())} · {s.currentFlock}:{' '}
          {summary.currentFlockCount} {s.sheepUnit}
        </p>
      </div>

      {/* Off-screen light A4 sheet used to build the PDF (browser shapes Sindhi/Urdu text) */}
      <div
        ref={pdfSheetRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          width: '794px',
          background: '#ffffff',
          color: '#111111',
          padding: '24px',
          fontFamily: '"Noto Sans Arabic", "Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: '12px',
          lineHeight: 1.5,
          pointerEvents: 'none',
        }}
      >
        <div data-pdf-row style={{ borderBottom: '2px solid #111', paddingBottom: '10px', marginBottom: '12px' }}>
          <div dir="auto" style={{ fontSize: '20px', fontWeight: 700 }}>
            {s.appTitle} — {activeFarm.name}
          </div>
          <div dir="auto" style={{ color: '#555', fontSize: '11px' }}>
            {s.reportsPageTitle} · {formatDateTime(Date.now())} · {s.currentFlock}:{' '}
            {summary.currentFlockCount} {s.sheepUnit}
          </div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f1f1f1' }}>
              {['Date', 'Category', 'Title', 'Pay', 'Status', 'Amount'].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: h === 'Amount' ? 'right' : 'left',
                    padding: '6px 8px',
                    border: '1px solid #d4d4d4',
                    fontSize: '11px',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredEntries.map((e) => (
              <tr key={e.id} data-pdf-row>
                <td style={{ padding: '6px 8px', border: '1px solid #e5e5e5', whiteSpace: 'nowrap' }}>
                  {formatDateShort(e.entryDateMillis)}
                </td>
                <td dir="auto" style={{ padding: '6px 8px', border: '1px solid #e5e5e5' }}>
                  {getCategoryLabel(e.category, s)}
                </td>
                <td dir="auto" style={{ padding: '6px 8px', border: '1px solid #e5e5e5' }}>
                  {e.title}
                  {e.shepherdName ? ` · ${e.shepherdName}` : ''}
                </td>
                <td style={{ padding: '6px 8px', border: '1px solid #e5e5e5' }}>
                  {e.paymentMethod === PaymentMethod.CASH ? 'Cash' : 'Credit'}
                </td>
                <td dir="auto" style={{ padding: '6px 8px', border: '1px solid #e5e5e5' }}>
                  {e.approvalStatus === ApprovalStatus.APPROVED
                    ? s.approvedBadge
                    : e.approvalStatus === ApprovalStatus.REJECTED
                      ? s.rejectedBadge
                      : s.pendingApprovalBadge}
                </td>
                <td
                  style={{
                    padding: '6px 8px',
                    border: '1px solid #e5e5e5',
                    textAlign: 'right',
                    whiteSpace: 'nowrap',
                    fontWeight: 600,
                  }}
                >
                  {formatPKR(e.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div data-pdf-row style={{ marginTop: '12px', textAlign: 'right', fontWeight: 700 }}>
          <div>Entries: {filteredEntries.length}</div>
          <div>In: {formatPKR(pdfTotals.inflow)} · Out: {formatPKR(pdfTotals.outflow)}</div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="no-print rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 sm:p-5 space-y-4">
        {/* Main Filter Modes - Aligned Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { mode: ReportFilterMode.DAILY, label: s.filterDaily },
            { mode: ReportFilterMode.MONTHLY, label: s.filterMonthly },
            { mode: ReportFilterMode.YEARLY, label: s.filterYearly },
            { mode: ReportFilterMode.CATEGORY, label: s.filterCategories },
            { mode: ReportFilterMode.CUSTOM, label: s.filterCustom },
          ].map((m, idx) => (
            <button
              key={m.mode}
              type="button"
              onClick={() => setFilterMode(m.mode)}
              className={`min-h-[50px] px-3.5 py-2.5 rounded-xl text-[15px] sm:text-base font-bold border cursor-pointer flex items-center justify-center text-center leading-snug transition-all ${
                idx === 4 ? 'col-span-2 sm:col-span-1' : ''
              } ${
                filterMode === m.mode
                  ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] shadow-sm'
                  : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)] text-[var(--ink)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {filterMode === ReportFilterMode.DAILY && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-[auto_1fr_auto] items-center gap-2.5">
              <button
                type="button"
                onClick={() => stepDay(-1)}
                className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
              >
                <ChevronLeft className="w-5 h-5 shrink-0" />
                <span>{s.previousDayAction}</span>
              </button>
              <div className="col-span-2 sm:col-span-1 order-first sm:order-none flex items-center justify-center gap-2 min-w-0">
                <label className="text-[15px] font-bold text-[var(--muted)] hidden sm:inline shrink-0">
                  {s.selectedDateLabel}:
                </label>
                <input
                  type="date"
                  value={selectedDateStr}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDateStr(e.target.value);
                  }}
                  className="w-full sm:w-auto min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold tabular-nums text-center"
                />
              </div>
              <button
                type="button"
                onClick={() => stepDay(1)}
                className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
              >
                <span>{s.nextDayAction}</span>
                <ChevronRight className="w-5 h-5 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {filterMode === ReportFilterMode.MONTHLY && (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              <ChevronLeft className="w-5 h-5 shrink-0" />
              <span className="truncate">{s.previousMonthAction}</span>
            </button>
            <span className="text-base sm:text-lg font-bold tabular-nums px-3 text-center">
              {formatMonthYear(year, month)}
            </span>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              <span className="truncate">{s.nextMonthAction}</span>
              <ChevronRight className="w-5 h-5 shrink-0" />
            </button>
          </div>
        )}

        {filterMode === ReportFilterMode.YEARLY && (
          <div className="grid grid-cols-3 items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setYear((y) => y - 1)}
              className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              -1 سال
            </button>
            <span className="text-lg font-bold tabular-nums text-center">{year}</span>
            <button
              type="button"
              onClick={() => setYear((y) => y + 1)}
              className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              +1 سال
            </button>
          </div>
        )}

        {filterMode === ReportFilterMode.CATEGORY && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between border-b border-[var(--outline)]/80 pb-2">
              <span className="text-base font-bold text-[var(--ink)]">
                {s.filterCategories}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedSubCategory(null);
                }}
                className={`min-h-[46px] px-4 py-2 rounded-xl text-[15px] font-bold border cursor-pointer flex items-center justify-center transition ${
                  selectedCategory === null
                    ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] shadow-sm'
                    : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)] text-[var(--ink)]'
                }`}
              >
                {s.catAll} (سڀ داخلائون)
              </button>
            </div>

            {/* Aligned 2-col on mobile, 3-col on sm, 4-col on lg */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {Object.values(EntryCategory).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setSelectedSubCategory(null);
                  }}
                  className={`min-h-[50px] px-3.5 py-2.5 rounded-xl text-[15px] sm:text-base font-bold border cursor-pointer flex items-center justify-center text-center leading-snug transition-all ${
                    selectedCategory === cat
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] shadow-sm ring-2 ring-[var(--emerald)]/30'
                      : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)] text-[var(--ink)]'
                  }`}
                >
                  {getCategoryLabel(cat, s)}
                </button>
              ))}
            </div>

            {selectedCategory === EntryCategory.EXPENSE && (
              <div className="space-y-2.5 pt-3 border-t border-[var(--outline)]">
                <p className="text-[15px] font-bold text-[var(--muted)]">
                  فارم خرچ جا ذيلي قسم (Sub-categories):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {Object.values(ExpenseSubCategory).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() =>
                        setSelectedSubCategory((prev) => (prev === sub ? null : sub))
                      }
                      className={`min-h-[48px] px-3 py-2.5 rounded-xl text-[14px] sm:text-[15px] font-bold border cursor-pointer flex items-center justify-center text-center leading-snug transition-all ${
                        selectedSubCategory === sub
                          ? 'bg-[var(--amber)] text-white border-[var(--amber)] shadow-sm ring-2 ring-[var(--amber)]/30'
                          : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)] text-[var(--ink)]'
                      }`}
                    >
                      {getSubCategoryLabel(sub, s)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedCategory === EntryCategory.LAND_EXPENSE && (
              <div className="max-w-md pt-2">
                <label className="block text-[15px] font-bold text-[var(--muted)] mb-1.5">
                  {s.fieldLandSubCategory}:
                </label>
                <select
                  value={selectedSubCategory ?? ''}
                  onChange={(e) => setSelectedSubCategory(e.target.value || null)}
                  aria-label={s.fieldLandSubCategory}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                >
                  <option value="">{s.catAll} (سڀ زمين خرچ)</option>
                  {Object.values(LandExpenseSubCategory).map((sub) => (
                    <option key={sub} value={sub}>
                      {getLandSubCategoryLabel(sub, s)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {filterMode === ReportFilterMode.CUSTOM && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[15px] font-bold text-[var(--muted)]">
                {s.startDateLabel}
              </label>
              <input
                type="date"
                value={startDateStr}
                onChange={(e) => setStartDateStr(e.target.value)}
                className="w-full min-w-0 max-w-full min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <label className="block text-[15px] font-bold text-[var(--muted)]">
                {s.endDateLabel}
              </label>
              <input
                type="date"
                value={endDateStr}
                onChange={(e) => setEndDateStr(e.target.value)}
                className="w-full min-w-0 max-w-full min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold"
              />
            </div>
          </div>
        )}

        <label className="inline-flex items-center gap-3 text-[15px] font-bold text-[var(--ink)] pt-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includePending}
            onChange={(e) => setIncludePending(e.target.checked)}
            className="w-5 h-5 rounded border-[var(--outline)] text-[var(--emerald)] focus:ring-[var(--emerald)]"
          />
          <span>{s.includePendingPdfLabel}</span>
        </label>
      </div>

      {/* Date-Wise Summary from Live Firebase */}
      {dateWiseGroups.length > 0 && (
        <div className="no-print rounded-2xl border border-[var(--outline)] bg-[var(--card)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowDateBreakdown((v) => !v)}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-sm font-bold cursor-pointer hover:bg-[var(--surface)]"
          >
            <span className="inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--emerald)] shrink-0" />
              <span>{s.dateWiseBreakdownHeading.replace('%d', String(dateWiseGroups.length))}</span>
            </span>
            {showDateBreakdown ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {showDateBreakdown && (
            <div className="px-4 pb-3.5 pt-2 border-t border-[var(--outline)] space-y-2.5 max-h-72 overflow-y-auto">
              {dateWiseGroups.map((group) => {
                const isActiveDay =
                  filterMode === ReportFilterMode.DAILY && selectedDateStr === group.dateKey;
                return (
                  <div
                    key={group.dateKey}
                    className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition ${
                      isActiveDay
                        ? 'border-[var(--emerald)] bg-[var(--emerald-container)]/40'
                        : 'border-[var(--outline)] bg-[var(--surface)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFilterMode(ReportFilterMode.DAILY);
                        setSelectedDateStr(group.dateKey);
                      }}
                      className="text-start min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-sm font-bold tabular-nums">
                        {group.dateKey} ·{' '}
                        {s.filteredCountLabel.replace('%d', String(group.entries.length))}
                      </p>
                      <p className="text-xs text-[var(--muted)] tabular-nums truncate">
                        +{formatPKR(group.inflows, s.currencyPrefix)} · -
                        {formatPKR(group.outflows, s.currencyPrefix)}
                      </p>
                    </button>
                    <div className="grid grid-cols-2 gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          exportCsv(group.entries, `flockledger-1_${group.dateKey}.xlsx`)
                        }
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>Excel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportFilteredJson(group.entries, group.dateKey)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>JSON</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Filtered Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="min-w-0 print-card rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-3.5">
          <p className="text-xs text-[var(--muted)] truncate">{s.totalCashAvailableLabel}</p>
          <p className="text-sm sm:text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400 break-words">
            {formatPKR(filteredTotals.inflows, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0 print-card rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-3.5">
          <p className="text-xs text-[var(--muted)] truncate">{s.totalSpent}</p>
          <p className="text-sm sm:text-base font-bold tabular-nums text-[#C04235] break-words">
            {formatPKR(filteredTotals.outflows, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0 print-card rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-3.5">
          <p className="text-xs text-[var(--muted)] truncate">{s.remainingBalance}</p>
          <p className="text-sm sm:text-base font-bold tabular-nums break-words">
            {formatPKR(filteredTotals.net, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0 print-card rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-3.5">
          <p className="text-xs text-[var(--muted)] truncate">{s.recentEntries}</p>
          <p className="text-sm sm:text-base font-bold tabular-nums break-words">
            {s.filteredCountLabel.replace('%d', String(filteredEntries.length))}
          </p>
        </div>
      </div>

      {/* Filtered Entries List */}
      <div className="space-y-2.5">
        {filteredEntries.length === 0 ? (
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-6 text-center text-sm text-[var(--muted)]">
            {s.emptyEntriesTitle}
          </div>
        ) : (
          filteredEntries.map((entry) => (
            <LedgerEntryCard
              key={entry.id}
              entry={entry}
              s={s}
              isAdmin={isAdmin}
              runningCashBalance={runningBalances[entry.id]}
              onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
              onViewReceipt={onViewReceipt}
              onApprove={approveEntry}
              onReject={rejectEntry}
              onReviewEntry={onReviewEntry}
              onReplyQuestion={onReplyQuestion}
              onAdjustJV={onAdjustJV}
            />
          ))
        )}
      </div>

      {/* Report Comments & Correction Thread */}
      <div className="no-print rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold">{s.reportCommentsHeading}</h3>
          {openCommentsCount > 0 && (
            <span className="text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              {s.openCommentsCountLabel.replace('%d', String(openCommentsCount))}
            </span>
          )}
        </div>

        <form onSubmit={handleSendComment} className="space-y-3 min-w-0">
          <select
            value={linkedEntryId}
            onChange={(e) => setLinkedEntryId(e.target.value)}
            className="w-full min-w-0 max-w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
          >
            <option value="">{s.generalReportComment}</option>
            {filteredEntries.slice(0, 40).map((entry) => (
              <option key={entry.id} value={entry.id}>
                {formatDateShort(entry.entryDateMillis)} — {entry.title} (
                {formatPKR(entry.amount, s.currencyPrefix)})
              </option>
            ))}
          </select>

          <textarea
            rows={2}
            maxLength={600}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={s.commentPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
            required
          />

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            {s.sendCommentAction}
          </button>
        </form>

        {comments.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">{s.noCommentsYet}</p>
        ) : (
          <div className="space-y-3">
            {comments.map((comment) => {
              const linked = comment.entryId
                ? entries.find((e) => e.id === comment.entryId)
                : undefined;
              const resolved = comment.status === CommentStatus.RESOLVED;

              return (
                <div
                  key={comment.id}
                  className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold">
                      {comment.authorRole}
                      {comment.entryTitleSnapshot
                        ? ` · ${comment.entryTitleSnapshot}`
                        : ` · ${s.generalReportComment}`}
                    </span>
                    <span
                      className={`font-semibold ${
                        resolved
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {resolved ? s.commentResolvedBadge : s.pendingApprovalBadge} ·{' '}
                      {formatDateTime(comment.createdAtMillis)}
                    </span>
                  </div>

                  <p className="text-sm">{comment.commentText}</p>

                  {comment.adminResponse && (
                    <p className="text-xs text-[var(--emerald)] font-medium">
                      Admin: {comment.adminResponse}
                    </p>
                  )}

                  {isAdmin && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {linked && (
                        <button
                          type="button"
                          onClick={() => onOpenEntryModal({ editingEntry: linked })}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                          {s.editFlaggedEntryAction}
                        </button>
                      )}
                      {!resolved && (
                        <>
                          <input
                            type="text"
                            maxLength={400}
                            value={replyDrafts[comment.id] ?? ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [comment.id]: e.target.value,
                              }))
                            }
                            placeholder={s.adminReplyHint}
                            className="min-w-0 min-h-[40px] w-full sm:w-auto sm:flex-1 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              resolveComment(comment.id, replyDrafts[comment.id] ?? '')
                            }
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {s.markResolvedAction}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteComment(comment.id)}
                        className="min-w-[40px] min-h-[40px] p-2 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-500/10 flex items-center justify-center cursor-pointer"
                        aria-label={s.deleteEntry}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
