import React, { useMemo, useState } from 'react';
import {
  Calculator,
  ClipboardList,
  Plus,
  Search,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import { AdminReviewMode } from '../components/ApprovalAndNotificationModals';
import { EntryModalSeed } from '../components/EntryModals';
import { LedgerEntryCard } from '../components/LedgerEntryCard';
import { BudgetAlertBanner, MonthlyBudgetCard } from '../components/MonthlyBudgetCard';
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
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {s.addEntryTitle}
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute top-3 start-3.5 text-[var(--muted)]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={s.searchPlaceholder}
          className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('ALL');
            setSelectedSubCategory('ALL');
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
            selectedCategory === 'ALL'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
              : 'bg-[var(--card)] border-[var(--outline)]'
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
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                : 'bg-[var(--card)] border-[var(--outline)]'
            }`}
          >
            {getCategoryLabel(cat, s)}
          </button>
        ))}
      </div>

      {selectedCategory === EntryCategory.EXPENSE && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSubCategory('ALL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
              selectedSubCategory === 'ALL'
                ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                : 'bg-[var(--surface)] border-[var(--outline)]'
            }`}
          >
            {s.catAll}
          </button>
          {Object.values(ExpenseSubCategory).map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubCategory(sub)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer ${
                selectedSubCategory === sub
                  ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                  : 'bg-[var(--surface)] border-[var(--outline)]'
              }`}
            >
              {getSubCategoryLabel(sub, s)}
            </button>
          ))}
        </div>
      )}

      {selectedCategory === EntryCategory.LAND_EXPENSE && (
        <div className="max-w-xs">
          <select
            value={selectedSubCategory}
            onChange={(e) => setSelectedSubCategory(e.target.value)}
            aria-label={s.fieldLandSubCategory}
            className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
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
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
        >
          <Calculator className="w-4 h-4 text-[var(--emerald)]" />
          {s.navCounter}
        </button>
      </div>

      {/* Segmented Switch: Trade Ledger vs Animal Register */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl border border-[var(--outline)] bg-[var(--surface)]">
        <button
          type="button"
          onClick={() => setActiveTab('LEDGER')}
          className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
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
          className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
            activeTab === 'REGISTER'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] shadow-xs'
              : 'text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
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

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_BUY })}
              className="px-4 py-2.5 rounded-xl bg-[#0E7466] text-white text-xs font-semibold cursor-pointer"
            >
              + {s.catLivestockBuy}
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_SELL })}
              className="px-4 py-2.5 rounded-xl bg-[#237A3F] text-white text-xs font-semibold cursor-pointer"
            >
              + {s.catLivestockSell}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_DEATH })}
                className="px-4 py-2.5 rounded-xl bg-[#C04235] text-white text-xs font-semibold cursor-pointer"
              >
                + {s.recordDeathAction}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('REGISTER')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-semibold cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              {s.animalRegisterTab}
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
  const { s, isAdmin, entries, summary, addShepherd, approveEntry, rejectEntry } =
    useFlock();
  const [newShepherd, setNewShepherd] = useState('');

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

  const handleAddShepherd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShepherd.trim()) return;
    await addShepherd(newShepherd);
    setNewShepherd('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{s.shepherdsHeading}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_ADVANCE })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {s.advanceOption}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_SALARY })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {s.payShepherdQuick}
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
        <form onSubmit={handleAddShepherd} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            maxLength={60}
            value={newShepherd}
            onChange={(e) => setNewShepherd(e.target.value)}
            placeholder={s.shepherdNameHint}
            className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            {s.addShepherd}
          </button>
        </form>
      )}

      {summary.shepherdBreakdown.length === 0 ? (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-5 text-sm text-[var(--muted)] text-center">
          {s.noShepherdsYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {summary.shepherdBreakdown.map((sh) => (
            <div
              key={sh.shepherdName}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-base">{sh.shepherdName}</h3>
                <button
                  type="button"
                  onClick={() =>
                    onOpenEntryModal({
                      initialCategory: EntryCategory.SHEPHERD_SALARY,
                      initialShepherdName: sh.shepherdName,
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-semibold cursor-pointer"
                >
                  {s.payShepherdQuick}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                <div>
                  <span className="text-[var(--muted)]">{s.totalSalaryPaid}: </span>
                  <span className="font-semibold">
                    {formatPKR(sh.totalSalary, s.currencyPrefix)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">{s.salaryPayableLabel}: </span>
                  <span className="font-semibold">
                    {formatPKR(sh.salaryPayable, s.currencyPrefix)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">{s.totalAdvanceGiven}: </span>
                  <span className="font-semibold">
                    {formatPKR(sh.totalAdvance, s.currencyPrefix)}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--muted)]">{s.outstandingAdvanceLabel}: </span>
                  <span className="font-semibold">
                    {formatPKR(sh.outstandingAdvance, s.currencyPrefix)}
                  </span>
                </div>
              </div>
            </div>
          ))}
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{s.medicineAndVet}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenEntryModal({
                initialCategory: EntryCategory.EXPENSE,
                initialSubCategory: ExpenseSubCategory.TREATMENT,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Plus className="w-4 h-4" />
            {s.subTreatment}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.MEDICINE_VET })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B6B8A] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {s.quickMedicine}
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {s.setBudgetCapsAction}
          </button>
        )}
      </div>

      <p className="text-xs text-[var(--muted)]">{s.budgetPageHint}</p>

      <BudgetAlertBanner status={monthlyBudgetStatus} s={s} />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            onOpenEntryModal({
              initialCategory: EntryCategory.EXPENSE,
              initialSubCategory: ExpenseSubCategory.FEED,
            })
          }
          className="px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
        >
          + {s.subFeed}
        </button>
        <button
          type="button"
          onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.MEDICINE_VET })}
          className="px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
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
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_TAKEN })}
            className="px-3.5 py-2 rounded-xl bg-[#B45309] text-white text-xs font-semibold cursor-pointer"
          >
            + {s.quickLoanTaken}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_REPAY })}
            className="px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer"
          >
            {s.quickLoanRepay}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_GIVEN })}
            className="px-3.5 py-2 rounded-xl bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
          >
            + {s.quickLoanGiven}
          </button>
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LOAN_RECOVER })}
            className="px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer"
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
                    className="px-2.5 py-1 rounded-lg bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-semibold cursor-pointer"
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
