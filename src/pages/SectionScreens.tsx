import React, { useMemo, useState } from 'react';
import {
  Calculator,
  ClipboardList,
  CreditCard,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AdminReviewMode } from '../components/ApprovalAndNotificationModals';
import { EntryModalSeed } from '../components/EntryModals';
import { LedgerEntryCard } from '../components/LedgerEntryCard';
import { BudgetAlertBanner, MonthlyBudgetCard } from '../components/MonthlyBudgetCard';
import {
  buildMergedShepherdRows,
  MergedShepherdRow,
  ShepherdDeleteConfirmModal,
  ShepherdEditorModal,
} from '../components/ShepherdModals';
import { useFlock } from '../context/FlockContext';
import {
  getAnySubCategoryLabel,
  getCategoryLabel,
  getLandSubCategoryLabel,
  getSubCategoryLabel,
} from '../i18n/strings';
import {
  EntryCategory,
  ExpenseSubCategory,
  LandExpenseSubCategory,
  LedgerEntry,
  ApprovalStatus,
  PaymentMethod,
} from '../types/farm';
import {
  formatPKR,
  parseExpenseSubCategory,
  parseLandExpenseSubCategory,
} from '../utils/farmCalculations';
import { AnimalRegisterScreen } from './AnimalRegisterScreen';

interface SectionCommonProps {
  onOpenEntryModal: (seed: EntryModalSeed) => void;
  onViewReceipt: (base64: string) => void;
  onReviewEntry?: (entry: LedgerEntry, mode: AdminReviewMode) => void;
  onReplyQuestion?: (entry: LedgerEntry) => void;
}

export const LedgerScreen: React.FC<SectionCommonProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
}) => {
  const { s, isAdmin, entries, approveEntry, rejectEntry } = useFlock();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EntryCategory | 'ALL'>('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (selectedCategory !== 'ALL' && entry.category !== selectedCategory) return false;
      if (
        selectedCategory === EntryCategory.EXPENSE &&
        selectedSubCategory !== 'ALL' &&
        (parseExpenseSubCategory(entry.subCategory) ?? ExpenseSubCategory.OTHER) !==
          selectedSubCategory
      ) {
        return false;
      }
      if (
        selectedCategory === EntryCategory.LAND_EXPENSE &&
        selectedSubCategory !== 'ALL' &&
        parseLandExpenseSubCategory(entry.subCategory) !== selectedSubCategory
      ) {
        return false;
      }
      if (!q) return true;
      const subLabel =
        getAnySubCategoryLabel(entry.category, entry.subCategory, s)?.toLowerCase() ?? '';
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.shepherdName.toLowerCase().includes(q) ||
        entry.note.toLowerCase().includes(q) ||
        subLabel.includes(q)
      );
    });
  }, [entries, search, selectedCategory, selectedSubCategory, s]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{s.navLedger}</h2>
        <button
          type="button"
          onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.EXPENSE })}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{s.addEntryTitle}</span>
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute top-3.5 start-3.5 text-[var(--muted)]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={s.searchPlaceholder}
          className="w-full min-h-[44px] ps-10 pe-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('ALL');
            setSelectedSubCategory('ALL');
          }}
          className={`col-span-2 sm:col-span-3 lg:col-span-4 min-h-[46px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
            selectedCategory === 'ALL'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
              : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
          }`}
        >
          {s.catAll}
        </button>
        {Object.values(EntryCategory).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              setSelectedSubCategory('ALL');
            }}
            className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center leading-snug ${
              selectedCategory === cat
                ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
            }`}
          >
            {getCategoryLabel(cat, s)}
          </button>
        ))}
      </div>

      {selectedCategory === EntryCategory.EXPENSE && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSelectedSubCategory('ALL')}
            className={`col-span-2 sm:col-span-4 min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
              selectedSubCategory === 'ALL'
                ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
            }`}
          >
            {s.catAll}
          </button>
          {Object.values(ExpenseSubCategory).map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubCategory(sub)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center leading-snug ${
                selectedSubCategory === sub
                  ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                  : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
              }`}
            >
              {getSubCategoryLabel(sub, s)}
            </button>
          ))}
        </div>
      )}

      {selectedCategory === EntryCategory.LAND_EXPENSE && (
        <div className="max-w-sm">
          <select
            value={selectedSubCategory}
            onChange={(e) => setSelectedSubCategory(e.target.value)}
            aria-label={s.fieldLandSubCategory}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
          >
            <option value="ALL">{s.catAll}</option>
            {Object.values(LandExpenseSubCategory).map((sub) => (
              <option key={sub} value={sub}>
                {getLandSubCategoryLabel(sub, s)}
              </option>
            ))}
          </select>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-6 text-center text-sm text-[var(--muted)]">
          {s.emptyEntriesTitle}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((entry) => (
            <LedgerEntryCard
              key={entry.id}
              entry={entry}
              s={s}
              isAdmin={isAdmin}
              onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
              onViewReceipt={onViewReceipt}
              onApprove={approveEntry}
              onReject={rejectEntry}
              onReviewEntry={onReviewEntry}
              onReplyQuestion={onReplyQuestion}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const TradeScreen: React.FC<SectionCommonProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
}) => {
  const {
    s,
    isAdmin,
    entries,
    summary,
    animalSummary,
    setActiveRoute,
    approveEntry,
    rejectEntry,
  } = useFlock();

  const [activeTab, setActiveTab] = useState<'LEDGER' | 'REGISTER'>('LEDGER');

  const tradeEntries = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.category === EntryCategory.LIVESTOCK_BUY ||
          e.category === EntryCategory.LIVESTOCK_SELL ||
          e.category === EntryCategory.LIVESTOCK_DEATH,
      ),
    [entries],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{s.navTrade}</h2>
        <button
          type="button"
          onClick={() => setActiveRoute('counter')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
        >
          <Calculator className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <span>{s.navCounter}</span>
        </button>
      </div>

      {/* Segmented Switch: Trade Ledger vs Animal Register */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl border border-[var(--outline)] bg-[var(--surface)]">
        <button
          type="button"
          onClick={() => setActiveTab('LEDGER')}
          className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-bold transition cursor-pointer flex items-center justify-center text-center ${
            activeTab === 'LEDGER'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] shadow-xs'
              : 'text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          {s.tradeLedgerTab}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('REGISTER')}
          className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 text-center ${
            activeTab === 'REGISTER'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] shadow-xs'
              : 'text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          <ClipboardList className="w-4 h-4 shrink-0" />
          <span>
            {s.animalRegisterTab} ({animalSummary.totalActiveCount})
          </span>
        </button>
      </div>

      {activeTab === 'REGISTER' ? (
        <AnimalRegisterScreen onViewPhoto={onViewReceipt} embedded />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs text-[var(--muted)] truncate">{s.currentFlock}</p>
              <p className="text-base sm:text-xl font-bold tabular-nums break-words">
                {summary.currentFlockCount} {s.sheepUnit}
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs text-[var(--muted)] truncate">{s.livestockBought}</p>
              <p className="text-sm sm:text-xl font-bold tabular-nums break-words">
                {summary.livestockBoughtCount} ({formatPKR(summary.livestockBuyCost, s.currencyPrefix)})
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs text-[var(--muted)] truncate">{s.livestockSales}</p>
              <p className="text-sm sm:text-xl font-bold tabular-nums break-words">
                {summary.livestockSoldCount} ({formatPKR(summary.livestockSalesRevenue, s.currencyPrefix)})
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs text-[var(--muted)] truncate">{s.deathsCountLabel}</p>
              <p className="text-base sm:text-xl font-bold tabular-nums break-words">
                {summary.livestockDeathCount} {s.sheepUnit}
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs text-[var(--muted)] truncate">{s.kpiInventoryValue}</p>
              <p className="text-sm sm:text-xl font-bold tabular-nums break-words">
                {formatPKR(summary.livestockInventoryValue, s.currencyPrefix)}
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs text-[var(--muted)] truncate">{s.avgCostPerSheepLabel}</p>
              <p className="text-sm sm:text-xl font-bold tabular-nums break-words">
                {formatPKR(summary.avgPurchaseCostPerSheep, s.currencyPrefix)}
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-2 gap-2.5 ${isAdmin ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}
          >
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_BUY })}
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#0E7466] text-white text-sm font-semibold cursor-pointer flex items-center justify-center text-center"
            >
              + {s.catLivestockBuy}
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_SELL })}
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#237A3F] text-white text-sm font-semibold cursor-pointer flex items-center justify-center text-center"
            >
              + {s.catLivestockSell}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_DEATH })}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#C04235] text-white text-sm font-semibold cursor-pointer flex items-center justify-center text-center"
              >
                + {s.recordDeathAction}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('REGISTER')}
              className={`${
                isAdmin ? '' : 'col-span-2 sm:col-span-1'
              } min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer text-center`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>{s.animalRegisterTab}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {tradeEntries.map((entry) => (
              <LedgerEntryCard
                key={entry.id}
                entry={entry}
                s={s}
                isAdmin={isAdmin}
                onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
                onViewReceipt={onViewReceipt}
                onApprove={approveEntry}
                onReject={rejectEntry}
                onReviewEntry={onReviewEntry}
                onReplyQuestion={onReplyQuestion}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const SalariesScreen: React.FC<SectionCommonProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
}) => {
  const {
    s,
    isAdmin,
    activeFarm,
    shepherds,
    entries,
    summary,
    registerShepherd,
    approveEntry,
    rejectEntry,
  } = useFlock();
  const [newShepherdName, setNewShepherdName] = useState('');
  const [newShepherdCnic, setNewShepherdCnic] = useState('');
  const [newShepherdPhone, setNewShepherdPhone] = useState('');
  const [editorState, setEditorState] = useState<{
    mode: 'create' | 'edit';
    initial?: {
      shepherdId?: string;
      name: string;
      cnic?: string;
      phoneNumber?: string;
      fatherName?: string;
      fixedSalary?: number;
    };
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MergedShepherdRow | null>(null);

  const shepherdEntries = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.category === EntryCategory.SHEPHERD_ADVANCE ||
          e.category === EntryCategory.SHEPHERD_ADVANCE_RECOVERY ||
          e.category === EntryCategory.SHEPHERD_SALARY,
      ),
    [entries],
  );

  const activeRosterRows = useMemo(
    () => buildMergedShepherdRows(shepherds, activeFarm.shepherds),
    [shepherds, activeFarm.shepherds],
  );

  const breakdownByNameLower = useMemo(() => {
    const map = new Map<string, (typeof summary.shepherdBreakdown)[number]>();
    for (const item of summary.shepherdBreakdown) {
      map.set(item.shepherdName.trim().toLowerCase(), item);
    }
    return map;
  }, [summary.shepherdBreakdown]);

  const historicalUnlistedBreakdowns = useMemo(() => {
    const activeNames = new Set(activeRosterRows.map((r) => r.name.trim().toLowerCase()));
    return summary.shepherdBreakdown.filter(
      (b) => !activeNames.has(b.shepherdName.trim().toLowerCase()),
    );
  }, [activeRosterRows, summary.shepherdBreakdown]);

  const handleQuickRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShepherdName.trim()) return;
    const ok = await registerShepherd({
      name: newShepherdName,
      cnic: newShepherdCnic,
      phoneNumber: newShepherdPhone,
    });
    if (ok) {
      setNewShepherdName('');
      setNewShepherdCnic('');
      setNewShepherdPhone('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <h2 className="text-xl font-bold">{s.shepherdsHeading}</h2>
        <div
          className={`w-full sm:w-auto grid gap-2 ${
            isAdmin ? 'grid-cols-2 sm:flex sm:flex-wrap sm:items-center' : 'grid-cols-1 sm:flex'
          }`}
        >
          {isAdmin && (
            <button
              type="button"
              onClick={() => setEditorState({ mode: 'create' })}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--emerald)] bg-[var(--card)] text-[var(--emerald)] text-sm font-bold cursor-pointer hover:bg-[var(--emerald-container)]/35"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>{s.registerShepherdAction}</span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_ADVANCE })}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{s.advanceOption}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_SALARY })}
            className={`${
              isAdmin ? 'col-span-2 sm:col-span-1' : ''
            } inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{s.payShepherdQuick}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
          <p className="text-xs text-[var(--muted)] truncate">{s.shepherdSalaries}</p>
          <p className="text-sm sm:text-lg font-bold tabular-nums break-words">
            {formatPKR(summary.shepherdSalariesTotal, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
          <p className="text-xs text-[var(--muted)] truncate">{s.salaryPayableLabel}</p>
          <p className="text-sm sm:text-lg font-bold tabular-nums break-words">
            {formatPKR(summary.shepherdSalariesPayable, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
          <p className="text-xs text-[var(--muted)] truncate">{s.shepherdAdvances}</p>
          <p className="text-sm sm:text-lg font-bold tabular-nums break-words">
            {formatPKR(summary.shepherdAdvancesTotal, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
          <p className="text-xs text-[var(--muted)] truncate">{s.outstandingAdvanceLabel}</p>
          <p className="text-sm sm:text-lg font-bold tabular-nums break-words">
            {formatPKR(summary.shepherdAdvancesOutstanding, s.currencyPrefix)}
          </p>
        </div>
      </div>

      {isAdmin && (
        <form
          onSubmit={handleQuickRegister}
          className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 grid grid-cols-1 sm:grid-cols-4 gap-2"
        >
          <input
            type="text"
            maxLength={80}
            value={newShepherdName}
            onChange={(e) => setNewShepherdName(e.target.value)}
            placeholder={s.shepherdNameHint}
            className="min-w-0 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
          />
          <input
            type="text"
            dir="ltr"
            maxLength={30}
            value={newShepherdCnic}
            onChange={(e) => setNewShepherdCnic(e.target.value)}
            placeholder={s.shepherdCnicHint}
            className="min-w-0 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono"
          />
          <input
            type="tel"
            dir="ltr"
            maxLength={30}
            value={newShepherdPhone}
            onChange={(e) => setNewShepherdPhone(e.target.value)}
            placeholder={s.shepherdPhoneHint}
            className="min-w-0 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{s.registerShepherdAction}</span>
          </button>
        </form>
      )}

      {activeRosterRows.length === 0 ? (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-5 text-sm text-[var(--muted)] text-center">
          {s.noShepherdsYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {activeRosterRows.map((row) => {
            const stats = breakdownByNameLower.get(row.name.trim().toLowerCase());
            return (
              <div
                key={row.id}
                className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-bold text-base truncate">{row.name}</h3>
                    {row.fatherName ? (
                      <p className="text-xs text-[var(--muted)] truncate">
                        {s.shepherdFatherNameLabel}: {row.fatherName}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                      {row.cnic ? (
                        <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                          <CreditCard className="w-3.5 h-3.5 text-[var(--emerald)]" />
                          <span>{row.cnic}</span>
                        </span>
                      ) : null}
                      {row.phoneNumber ? (
                        <a
                          href={`tel:${row.phoneNumber.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 font-mono text-[var(--emerald)] hover:underline"
                          dir="ltr"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{row.phoneNumber}</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenEntryModal({
                          initialCategory: EntryCategory.SHEPHERD_SALARY,
                          initialShepherdName: row.name,
                        })
                      }
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer"
                    >
                      {s.payShepherdQuick}
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setEditorState({
                              mode: 'edit',
                              initial: {
                                shepherdId: row.id,
                                name: row.name,
                                cnic: row.cnic,
                                phoneNumber: row.phoneNumber,
                                fatherName: row.fatherName,
                                fixedSalary: row.fixedSalary,
                              },
                            })
                          }
                          title={s.editShepherdTitle}
                          aria-label={s.editShepherdTitle}
                          className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] flex items-center justify-center hover:bg-[var(--card-hi)] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4 text-[var(--emerald)]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          title={s.deleteShepherdTitle}
                          aria-label={s.deleteShepherdTitle}
                          className="w-10 h-10 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {(() => {
                  const fixedSalary = row.fixedSalary ?? 0;
                  const taken = stats?.outstandingAdvance ?? 0;
                  const balance = fixedSalary - taken;
                  return (
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-2.5 text-center">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--muted)] truncate">
                          {s.shepherdFixedSalaryLabel}
                        </p>
                        <p className="text-sm font-bold tabular-nums break-words">
                          {formatPKR(fixedSalary, s.currencyPrefix)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--muted)] truncate">
                          {s.shepherdTakenLabel}
                        </p>
                        <p className="text-sm font-bold tabular-nums break-words">
                          {formatPKR(taken, s.currencyPrefix)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--muted)] truncate">
                          {s.shepherdBalanceLabel}
                        </p>
                        <p
                          className={`text-sm font-bold tabular-nums break-words ${
                            balance < 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-[var(--emerald)]'
                          }`}
                        >
                          {formatPKR(balance, s.currencyPrefix)}
                        </p>
                      </div>
                    </div>
                  );
                })()}
                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div>
                    <span className="text-[var(--muted)]">{s.totalSalaryPaid}: </span>
                    <span className="font-semibold">
                      {formatPKR(stats?.totalSalary ?? 0, s.currencyPrefix)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--muted)]">{s.salaryPayableLabel}: </span>
                    <span className="font-semibold">
                      {formatPKR(stats?.salaryPayable ?? 0, s.currencyPrefix)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--muted)]">{s.totalAdvanceGiven}: </span>
                    <span className="font-semibold">
                      {formatPKR(stats?.totalAdvance ?? 0, s.currencyPrefix)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--muted)]">{s.outstandingAdvanceLabel}: </span>
                    <span className="font-semibold">
                      {formatPKR(stats?.outstandingAdvance ?? 0, s.currencyPrefix)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {historicalUnlistedBreakdowns.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-bold text-[var(--muted)]">
            {s.shepherdFormerLedgerHeading}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {historicalUnlistedBreakdowns.map((sh) => (
              <div
                key={`hist_${sh.shepherdName}`}
                className="rounded-2xl border border-dashed border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2 opacity-90"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm">{sh.shepherdName}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void registerShepherd({ name: sh.shepherdName })}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-[var(--emerald)] shrink-0" />
                      <span>{s.shepherdReRegisterAction}</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs tabular-nums">
                  <div>
                    <span className="text-[var(--muted)]">{s.totalSalaryPaid}: </span>
                    <span className="font-semibold">
                      {formatPKR(sh.totalSalary, s.currencyPrefix)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--muted)]">{s.totalAdvanceGiven}: </span>
                    <span className="font-semibold">
                      {formatPKR(sh.totalAdvance, s.currencyPrefix)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {shepherdEntries.map((entry) => (
          <LedgerEntryCard
            key={entry.id}
            entry={entry}
            s={s}
            isAdmin={isAdmin}
            onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
            onViewReceipt={onViewReceipt}
            onApprove={approveEntry}
            onReject={rejectEntry}
            onReviewEntry={onReviewEntry}
            onReplyQuestion={onReplyQuestion}
          />
        ))}
      </div>

      {editorState && (
        <ShepherdEditorModal
          mode={editorState.mode}
          initial={editorState.initial}
          onClose={() => setEditorState(null)}
        />
      )}
      {deleteTarget && (
        <ShepherdDeleteConfirmModal
          target={{
            shepherdId: deleteTarget.id,
            shepherdName: deleteTarget.name,
            cnic: deleteTarget.cnic,
            phoneNumber: deleteTarget.phoneNumber,
          }}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export const MedicalScreen: React.FC<SectionCommonProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
}) => {
  const {
    s,
    isAdmin,
    entries,
    summary,
    monthlyBudgetStatus,
    approveEntry,
    rejectEntry,
  } = useFlock();

  const medicalEntries = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.category === EntryCategory.MEDICINE_VET ||
          (e.category === EntryCategory.EXPENSE &&
            parseExpenseSubCategory(e.subCategory) === ExpenseSubCategory.TREATMENT),
      ),
    [entries],
  );

  const treatmentTotal = summary.farmExpenseSubTotals[ExpenseSubCategory.TREATMENT] ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <h2 className="text-xl font-bold">{s.medicineAndVet}</h2>
        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenEntryModal({
                initialCategory: EntryCategory.EXPENSE,
                initialSubCategory: ExpenseSubCategory.TREATMENT,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{s.subTreatment}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.MEDICINE_VET })}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#1B6B8A] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{s.quickMedicine}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4">
          <p className="text-xs text-[var(--muted)]">{s.catMedicineVet}</p>
          <p className="text-xl font-bold tabular-nums">
            {formatPKR(summary.medicineVetExpenses, s.currencyPrefix)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4">
          <p className="text-xs text-[var(--muted)]">{s.subTreatment}</p>
          <p className="text-xl font-bold tabular-nums">
            {formatPKR(treatmentTotal, s.currencyPrefix)}
          </p>
        </div>
      </div>

      <MonthlyBudgetCard status={monthlyBudgetStatus} s={s} isAdmin={false} />

      <div className="space-y-2.5">
        {medicalEntries.map((entry) => (
          <LedgerEntryCard
            key={entry.id}
            entry={entry}
            s={s}
            isAdmin={isAdmin}
            onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
            onViewReceipt={onViewReceipt}
            onApprove={approveEntry}
            onReject={rejectEntry}
            onReviewEntry={onReviewEntry}
            onReplyQuestion={onReplyQuestion}
          />
        ))}
      </div>
    </div>
  );
};

export const BudgetScreen: React.FC<
  SectionCommonProps & { onOpenBudgetDialog: () => void }
> = ({ onOpenEntryModal, onViewReceipt, onOpenBudgetDialog, onReviewEntry, onReplyQuestion }) => {
  const { s, isAdmin, entries, monthlyBudgetStatus, approveEntry, rejectEntry } =
    useFlock();

  const currentMonthEntries = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return entries.filter((e) => {
      const d = new Date(e.entryDateMillis);
      if (d.getFullYear() !== y || d.getMonth() !== m) return false;
      const sub = parseExpenseSubCategory(e.subCategory);
      return (
        e.category === EntryCategory.MEDICINE_VET ||
        (e.category === EntryCategory.EXPENSE &&
          (sub === ExpenseSubCategory.FEED || sub === ExpenseSubCategory.TREATMENT))
      );
    });
  }, [entries]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{s.monthlyBudgetsTitle}</h2>
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenBudgetDialog}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>{s.setBudgetCapsAction}</span>
          </button>
        )}
      </div>

      <p className="text-xs text-[var(--muted)]">{s.budgetPageHint}</p>

      <BudgetAlertBanner status={monthlyBudgetStatus} s={s} />

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() =>
            onOpenEntryModal({
              initialCategory: EntryCategory.EXPENSE,
              initialSubCategory: ExpenseSubCategory.FEED,
            })
          }
          className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] flex items-center justify-center text-center"
        >
          + {s.subFeed}
        </button>
        <button
          type="button"
          onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.MEDICINE_VET })}
          className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] flex items-center justify-center text-center"
        >
          + {s.catMedicineVet}
        </button>
      </div>

      <MonthlyBudgetCard
        status={monthlyBudgetStatus}
        s={s}
        isAdmin={isAdmin}
        onEditCaps={onOpenBudgetDialog}
      />

      <div className="space-y-2.5">
        <h3 className="text-sm font-bold">{s.budgetThisMonthExpenses}</h3>
        {currentMonthEntries.length === 0 ? (
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-5 text-center text-xs text-[var(--muted)]">
            {s.emptyEntriesTitle}
          </div>
        ) : (
          currentMonthEntries.map((entry) => (
            <LedgerEntryCard
              key={entry.id}
              entry={entry}
              s={s}
              isAdmin={isAdmin}
              onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
              onViewReceipt={onViewReceipt}
              onApprove={approveEntry}
              onReject={rejectEntry}
              onReviewEntry={onReviewEntry}
              onReplyQuestion={onReplyQuestion}
            />
          ))
        )}
      </div>
    </div>
  );
};

export const LoansScreen: React.FC<SectionCommonProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
}) => {
  const { s, isAdmin, entries, summary, approveEntry, rejectEntry } = useFlock();

  const loanEntries = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.category === EntryCategory.LOAN_TAKEN ||
          e.category === EntryCategory.LOAN_REPAY ||
          e.category === EntryCategory.LOAN_GIVEN ||
          e.category === EntryCategory.LOAN_RECOVER,
      ),
    [entries],
  );

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">{s.loansPageTitle}</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-1">
          <p className="text-xs text-[var(--muted)]">{s.loansPayableTitle}</p>
          <p className="text-2xl font-bold tabular-nums text-[#B45309]">
            {formatPKR(summary.loansPayableBalance, s.currencyPrefix)}
          </p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums">
            {s.loansTakenTotalLabel}: {formatPKR(summary.loansTakenTotal, s.currencyPrefix)} ·{' '}
            {s.loansRepaidLabel}: {formatPKR(summary.loansRepaidTotal, s.currencyPrefix)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-1">
          <p className="text-xs text-[var(--muted)]">{s.loansReceivableTitle}</p>
          <p className="text-2xl font-bold tabular-nums text-[#0F766E]">
            {formatPKR(summary.loansReceivableBalance, s.currencyPrefix)}
          </p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums">
            {s.loansGivenTotalLabel}: {formatPKR(summary.loansGivenTotal, s.currencyPrefix)} ·{' '}
            {s.loansRecoveredLabel}: {formatPKR(summary.loansRecoveredTotal, s.currencyPrefix)}
          </p>
        </div>
      </div>

      {isAdmin && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_TAKEN })}
            className="min-h-[46px] px-3.5 py-2 rounded-xl bg-[#B45309] text-white text-sm font-semibold cursor-pointer flex items-center justify-center text-center"
          >
            + {s.quickLoanTaken}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_REPAY })}
            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] flex items-center justify-center text-center"
          >
            {s.quickLoanRepay}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_GIVEN })}
            className="min-h-[46px] px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-sm font-semibold cursor-pointer flex items-center justify-center text-center"
          >
            + {s.quickLoanGiven}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_RECOVER })}
            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] flex items-center justify-center text-center"
          >
            {s.quickLoanRecover}
          </button>
        </div>
      )}

      {summary.loanPartyBreakdown.length === 0 ? (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-5 text-center text-sm text-[var(--muted)]">
          {s.noLoansYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {summary.loanPartyBreakdown.map((party) => (
            <div
              key={party.partyName}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-sm">{party.partyName}</h3>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEntryModal({
                        initialCategory:
                          party.payableRemaining > 0
                            ? EntryCategory.LOAN_REPAY
                            : EntryCategory.LOAN_RECOVER,
                        initialShepherdName: party.partyName,
                      })
                    }
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer"
                  >
                    {party.payableRemaining > 0 ? s.quickLoanRepay : s.quickLoanRecover}
                  </button>
                )}
              </div>
              <div className="text-xs text-[var(--muted)] flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                {party.taken > 0 && (
                  <span>
                    {s.loansPayableTitle}: {formatPKR(party.payableRemaining, s.currencyPrefix)}
                  </span>
                )}
                {party.given > 0 && (
                  <span>
                    {s.loansReceivableTitle}:{' '}
                    {formatPKR(party.receivableRemaining, s.currencyPrefix)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2.5">
        {loanEntries.map((entry) => (
          <LedgerEntryCard
            key={entry.id}
            entry={entry}
            s={s}
            isAdmin={isAdmin}
            onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
            onViewReceipt={onViewReceipt}
            onApprove={approveEntry}
            onReject={rejectEntry}
            onReviewEntry={onReviewEntry}
            onReplyQuestion={onReplyQuestion}
          />
        ))}
      </div>
    </div>
  );
};

/** Admin-only supplier ledger. Credit purchases create payable; payments reduce it without expensing again. */
export const SuppliersScreen: React.FC<SectionCommonProps> = ({ onOpenEntryModal }) => {
  const { s, isAdmin, entries } = useFlock();
  const payableCategories: EntryCategory[] = [
    EntryCategory.EXPENSE,
    EntryCategory.LAND_EXPENSE,
    EntryCategory.MEDICINE_VET,
    EntryCategory.LIVESTOCK_BUY,
  ];
  const suppliers = useMemo(() => {
    const balances = new Map<string, { billed: number; paid: number; records: LedgerEntry[] }>();
    entries.filter((e) => e.approvalStatus === ApprovalStatus.APPROVED).forEach((entry) => {
      if (entry.category === EntryCategory.SUPPLIER_PAYMENT) {
        const name = (entry.shepherdName || entry.title).trim();
        if (!name) return;
        const item = balances.get(name) ?? { billed: 0, paid: 0, records: [] };
        item.paid += entry.amount;
        item.records.push(entry);
        balances.set(name, item);
      } else if (payableCategories.includes(entry.category) && entry.paymentMethod === PaymentMethod.CREDIT) {
        const name = (entry.shepherdName || entry.title).trim();
        if (!name) return;
        const item = balances.get(name) ?? { billed: 0, paid: 0, records: [] };
        item.billed += entry.amount;
        item.records.push(entry);
        balances.set(name, item);
      }
    });
    return Array.from(balances.entries())
      .map(([name, data]) => ({ name, ...data, balance: Math.max(0, data.billed - data.paid) }))
      .sort((a, b) => b.balance - a.balance);
  }, [entries]);
  const totalOutstanding = suppliers.reduce((sum, supplier) => sum + supplier.balance, 0);

  if (!isAdmin) return null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{s.navSuppliers}</h2>
        <button type="button" onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SUPPLIER_PAYMENT })}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer">
          <Plus className="w-4 h-4" /> {s.catSupplierPayment}
        </button>
      </div>
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4">
        <p className="text-xs text-[var(--muted)]">{s.navSuppliers} · {s.remainingBalance}</p>
        <p className="text-2xl font-bold tabular-nums">{formatPKR(totalOutstanding)}</p>
      </div>
      {suppliers.length === 0 ? (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-5 text-sm text-[var(--muted)]">No supplier credit entries yet.</div>
      ) : suppliers.map((supplier) => (
        <div key={supplier.name} className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-bold">{supplier.name}</h3>
            <strong className="tabular-nums">{formatPKR(supplier.balance)}</strong>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-[var(--muted)]">
            <div>Credit billed: <span className="font-semibold text-[var(--ink)]">{formatPKR(supplier.billed)}</span></div>
            <div>Payments: <span className="font-semibold text-[var(--ink)]">{formatPKR(supplier.paid)}</span></div>
          </div>
          <div className="border-t border-[var(--outline)] pt-2 space-y-1">
            {supplier.records.sort((a, b) => b.entryDateMillis - a.entryDateMillis).map((record) => (
              <div key={record.id} className="flex justify-between gap-2 text-xs text-[var(--muted)]">
                <span>{new Date(record.entryDateMillis).toLocaleDateString()} · {record.category === EntryCategory.SUPPLIER_PAYMENT ? s.catSupplierPayment : record.title}</span>
                <span className="tabular-nums">{record.category === EntryCategory.SUPPLIER_PAYMENT ? '−' : '+'}{formatPKR(record.amount)}</span>
              </div>
            ))}
          </div>
          {supplier.balance > 0 && <button type="button" onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SUPPLIER_PAYMENT, initialShepherdName: supplier.name })}
            className="mt-1 px-3 py-2 rounded-xl border border-[var(--outline)] text-xs font-semibold cursor-pointer">Pay supplier</button>}
        </div>
      ))}
    </div>
  );
};
