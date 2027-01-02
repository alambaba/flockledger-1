import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Calculator,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  CreditCard,
  Package,
  Pencil,
  Phone,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  User,
  UserPlus,
  X,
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
import { ShepherdSalaryAdviceModal } from '../components/ShepherdSalaryAdviceModal';
import { computeShepherdSettlement, defaultSalaryMonth } from '../utils/shepherdSalary';
import {
  StockItemEditorModal,
  StockSaleModal,
  StockExchangeModal,
  StockUsageModal,
} from '../components/StockModals';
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
  FarmStockItem,
  LandExpenseSubCategory,
  LedgerEntry,
  ApprovalStatus,
  PaymentMethod,
} from '../types/farm';
import {
  formatDateShort,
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
  onAdjustJV?: (entry: LedgerEntry) => void;
}

export const LedgerScreen: React.FC<SectionCommonProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onReviewEntry,
  onReplyQuestion,
  onAdjustJV,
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
          className="inline-flex items-center justify-center gap-2 min-h-[50px] px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-[15px] font-bold cursor-pointer shadow-sm hover:opacity-95 transition"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>{s.addEntryTitle}</span>
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute top-4 start-3.5 text-[var(--muted)]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={s.searchPlaceholder}
          className="w-full min-h-[48px] ps-10 pe-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[15px] font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('ALL');
            setSelectedSubCategory('ALL');
          }}
          className={`col-span-2 sm:col-span-3 lg:col-span-4 min-h-[50px] px-4 py-2.5 rounded-xl text-[15px] font-bold border cursor-pointer flex items-center justify-center text-center transition ${
            selectedCategory === 'ALL'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] shadow-sm'
              : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)] text-[var(--ink)]'
          }`}
        >
          {s.catAll} (سڀ داخلائون)
        </button>
        {Object.values(EntryCategory).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              setSelectedSubCategory('ALL');
            }}
            className={`min-h-[50px] px-3.5 py-2.5 rounded-xl text-[15px] font-bold border cursor-pointer flex items-center justify-center text-center leading-snug transition ${
              selectedCategory === cat
                ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] shadow-sm ring-2 ring-[var(--emerald)]/30'
                : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)] text-[var(--ink)]'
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
              onAdjustJV={onAdjustJV}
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
  onAdjustJV,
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
    stockItems,
    deleteStockItem,
  } = useFlock();

  const [activeTab, setActiveTab] = useState<'LEDGER' | 'REGISTER' | 'STOCK'>('LEDGER');

  // Stock Modals State
  const [isStockEditorOpen, setIsStockEditorOpen] = useState(false);
  const [editingStockItem, setEditingStockItem] = useState<FarmStockItem | null>(null);
  const [isStockSaleOpen, setIsStockSaleOpen] = useState(false);
  const [activeSaleItem, setActiveSaleItem] = useState<FarmStockItem | null>(null);
  const [isStockExchangeOpen, setIsStockExchangeOpen] = useState(false);
  const [activeExchangeItem, setActiveExchangeItem] = useState<FarmStockItem | null>(null);
  const [isStockUsageOpen, setIsStockUsageOpen] = useState(false);
  const [activeUsageItem, setActiveUsageItem] = useState<FarmStockItem | null>(null);
  const [stockSearchQuery, setStockSearchQuery] = useState('');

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

  const totalStockItemsCount = stockItems.length;
  const leftoverItemsCount = stockItems.filter(
    (i) => i.totalQuantity - i.usedQuantity - i.soldQuantity > 0,
  ).length;
  const totalLeftoverValue = stockItems.reduce((acc, item) => {
    const rem = Math.max(0, item.totalQuantity - item.usedQuantity - item.soldQuantity);
    return acc + rem * (item.unitCost || 0);
  }, 0);
  const totalStockSalesRevenue = stockItems.reduce((acc, item) => acc + (item.totalSaleRevenue || 0), 0);

  const filteredStockItems = useMemo(() => {
    if (!stockSearchQuery.trim()) return stockItems;
    const q = stockSearchQuery.trim().toLowerCase();
    return stockItems.filter(
      (i) =>
        i.itemName.toLowerCase().includes(q) ||
        (i.note && i.note.toLowerCase().includes(q)),
    );
  }, [stockItems, stockSearchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl sm:text-2xl font-bold">{s.navTrade}</h2>
        <button
          type="button"
          onClick={() => setActiveRoute('counter')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
        >
          <Calculator className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <span>{s.navCounter}</span>
        </button>
      </div>

      {/* Segmented Switch: 3 Aligned Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl border border-[var(--outline)] bg-[var(--surface)]">
        <button
          type="button"
          onClick={() => setActiveTab('LEDGER')}
          className={`min-h-[48px] px-2.5 py-2 rounded-xl text-xs sm:text-[15px] font-bold transition cursor-pointer flex items-center justify-center text-center ${
            activeTab === 'LEDGER'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] shadow-sm'
              : 'text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          {s.tradeLedgerTab}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('REGISTER')}
          className={`min-h-[48px] px-2.5 py-2 rounded-xl text-xs sm:text-[15px] font-bold transition cursor-pointer inline-flex items-center justify-center gap-1 text-center ${
            activeTab === 'REGISTER'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] shadow-sm'
              : 'text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          <ClipboardList className="w-4 h-4 shrink-0" />
          <span className="truncate">{s.animalRegisterTab} ({animalSummary.totalActiveCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('STOCK')}
          className={`min-h-[48px] px-2.5 py-2 rounded-xl text-xs sm:text-[15px] font-bold transition cursor-pointer inline-flex items-center justify-center gap-1 text-center ${
            activeTab === 'STOCK'
              ? 'bg-[var(--emerald)] text-[var(--on-emerald)] shadow-sm'
              : 'text-[var(--ink)] hover:bg-[var(--card)]'
          }`}
        >
          <Package className="w-4 h-4 shrink-0" />
          <span className="truncate">{s.stockManagerTab}</span>
        </button>
      </div>

      {activeTab === 'REGISTER' && (
        <AnimalRegisterScreen onViewPhoto={onViewReceipt} embedded />
      )}

      {activeTab === 'LEDGER' && (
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
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0E7466] text-white text-[15px] font-bold cursor-pointer flex items-center justify-center text-center shadow-sm hover:opacity-95 transition"
            >
              + {s.catLivestockBuy}
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_SELL })}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-[#237A3F] text-white text-[15px] font-bold cursor-pointer flex items-center justify-center text-center shadow-sm hover:opacity-95 transition"
            >
              + {s.catLivestockSell}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_DEATH })}
                className="min-h-[50px] px-4 py-2.5 rounded-xl bg-[#C04235] text-white text-[15px] font-bold cursor-pointer flex items-center justify-center text-center shadow-sm hover:opacity-95 transition"
              >
                + {s.recordDeathAction}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('STOCK')}
              className={`${
                isAdmin ? '' : 'col-span-2 sm:col-span-1'
              } min-h-[50px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-[15px] font-bold cursor-pointer text-center hover:opacity-95 transition`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>{s.stockManagerTab}</span>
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
                onAdjustJV={onAdjustJV}
              />
            ))}
          </div>
        </>
      )}

      {/* TAB 3: STOCK & SALES (بچيل اسٽاڪ ۽ اسٽاڪ سيل / ٻيو ائيٽم بدلي) */}
      {activeTab === 'STOCK' && (
        <div className="space-y-4">
          {/* Top Stock Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-[var(--muted)] font-bold">{s.stockRemainingQty}</p>
              <p className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {leftoverItemsCount} ائيٽم
              </p>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                ماليت: {formatPKR(totalLeftoverValue, s.currencyPrefix)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-[var(--muted)] font-bold">{s.stockTotalRevenue}</p>
              <p className="text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-400 tabular-nums">
                {formatPKR(totalStockSalesRevenue, s.currencyPrefix)}
              </p>
              <p className="text-xs text-[var(--muted)] mt-0.5">ڪل وڪرو وصولي</p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4">
              <p className="text-xs sm:text-sm text-[var(--muted)] font-bold">ڪل درج ٿيل اسٽاڪ</p>
              <p className="text-lg sm:text-2xl font-black text-[var(--ink)] tabular-nums">
                {totalStockItemsCount} ائيٽم
              </p>
              <p className="text-xs text-[var(--muted)] mt-0.5">داڻو، دوائون، مال، پيداوار</p>
            </div>
          </div>

          {/* Action Buttons - Perfectly Aligned, large touch target, min-h-[50px] */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingStockItem(null);
                setIsStockEditorOpen(true);
              }}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-[15px] sm:text-base font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition"
            >
              <Plus className="w-5 h-5 shrink-0" />
              <span>{s.stockAddAction}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSaleItem(null);
                setIsStockSaleOpen(true);
              }}
              disabled={stockItems.length === 0}
              className="disabled:opacity-50 min-h-[50px] px-4 py-2.5 rounded-xl bg-amber-600 text-white text-[15px] sm:text-base font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm hover:bg-amber-700 transition"
            >
              <TrendingUp className="w-5 h-5 shrink-0" />
              <span>{s.stockSaleAction}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveExchangeItem(null);
                setIsStockExchangeOpen(true);
              }}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-[15px] sm:text-base font-bold cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm hover:bg-indigo-700 transition"
            >
              <ArrowRightLeft className="w-5 h-5 shrink-0" />
              <span>{s.stockExchangeAction}</span>
            </button>
          </div>

          {/* Search box if stock items exist */}
          {stockItems.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="text"
                placeholder="اسٽاڪ ۾ ڳوليو (مثال: داڻو، ونڊا، انجيڪشن)..."
                value={stockSearchQuery}
                onChange={(e) => setStockSearchQuery(e.target.value)}
                className="w-full min-h-[48px] ps-10 pe-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[15px] font-semibold"
              />
            </div>
          )}

          {/* Stock items list */}
          {filteredStockItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--outline)] bg-[var(--card)]/50 p-8 text-center space-y-3">
              <Package className="w-12 h-12 mx-auto text-[var(--muted)]" />
              <p className="text-base font-bold text-[var(--muted)]">
                {stockSearchQuery ? 'ڪوبه ملندڙ اسٽاڪ نه مليو' : s.stockNoItems}
              </p>
              <p className="text-xs sm:text-sm text-[var(--muted)] max-w-sm mx-auto">
                جيڪڏهن ڪو داڻو، ونڊا، دوائون يا مال جو اسٽاڪ بچيل هجي ته هتي داخل ڪريو ته جيئن وڪرو يا ٻئي ائيٽم ۾ بدلي جو پورو رڪارڊ رکي سگھجي.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingStockItem(null);
                  setIsStockEditorOpen(true);
                }}
                className="min-h-[50px] px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-[15px] font-bold inline-flex items-center gap-2 cursor-pointer hover:opacity-95 shadow-sm"
              >
                <Plus className="w-5 h-5" />
                <span>+ پهريون اسٽاڪ شامل ڪريو</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStockItems.map((item) => {
                const rem = Math.max(0, item.totalQuantity - item.usedQuantity - item.soldQuantity);
                const isOutOfStock = rem <= 0;
                const usedPct = item.totalQuantity > 0 ? (item.usedQuantity / item.totalQuantity) * 100 : 0;
                const soldPct = item.totalQuantity > 0 ? (item.soldQuantity / item.totalQuantity) * 100 : 0;
                const remPct = item.totalQuantity > 0 ? (rem / item.totalQuantity) * 100 : 0;

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 space-y-3 transition ${
                      isOutOfStock
                        ? 'border-[var(--outline)] bg-[var(--card)] opacity-75'
                        : 'border-[var(--outline)] bg-[var(--card)] shadow-xs'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--outline)] pb-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-base sm:text-lg font-bold text-[var(--ink)] truncate">
                            {item.itemName}
                          </h4>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                              isOutOfStock
                                ? 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-400'
                                : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                            }`}
                          >
                            {isOutOfStock ? 'اسٽاڪ ختم' : s.stockLeftoverBadge}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--muted)] mt-0.5">
                          ڪل داخلا: {item.totalQuantity} {item.unit}
                          {item.unitCost > 0 && ` · خريداري لاڳت: ${formatPKR(item.unitCost, s.currencyPrefix)} / ${item.unit}`}
                        </p>
                      </div>

                      {/* Remaining Leftover Big Display */}
                      <div className="text-start sm:text-end">
                        <span className="text-xs text-[var(--muted)] font-bold block">باقي بچيل اسٽاڪ:</span>
                        <span className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {rem} {item.unit}
                        </span>
                      </div>
                    </div>

                    {/* Progress distribution bar */}
                    <div className="space-y-1.5">
                      <div className="h-3 w-full rounded-full bg-[var(--surface)] overflow-hidden flex">
                        <div
                          style={{ width: `${usedPct}%` }}
                          title={`فارم استعمال: ${item.usedQuantity} ${item.unit}`}
                          className="bg-blue-500 h-full"
                        />
                        <div
                          style={{ width: `${soldPct}%` }}
                          title={`وڪرو: ${item.soldQuantity} ${item.unit}`}
                          className="bg-amber-500 h-full"
                        />
                        <div
                          style={{ width: `${remPct}%` }}
                          title={`باقي: ${rem} ${item.unit}`}
                          className="bg-emerald-500 h-full"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs sm:text-sm text-[var(--muted)] font-bold">
                        <span className="text-blue-700 dark:text-blue-300">
                          🍽️ استعمال: {item.usedQuantity} {item.unit}
                        </span>
                        <span className="text-amber-700 dark:text-amber-300">
                          💰 وڪرو: {item.soldQuantity} {item.unit} (+{formatPKR(item.totalSaleRevenue, s.currencyPrefix)})
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-300">
                          📦 بچيل: {rem} {item.unit}
                        </span>
                      </div>
                    </div>

                    {item.note && (
                      <p className="text-xs text-[var(--muted)] bg-[var(--surface)] p-2.5 rounded-xl">
                        {item.note}
                      </p>
                    )}

                    {/* Aligned Action Buttons for this card */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={rem <= 0}
                        onClick={() => {
                          setActiveSaleItem(item);
                          setIsStockSaleOpen(true);
                        }}
                        className="disabled:opacity-40 min-h-[48px] px-3 py-2 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-amber-700 transition"
                      >
                        <TrendingUp className="w-4 h-4 shrink-0" />
                        <span>اسٽاڪ وڪرو</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveExchangeItem(item);
                          setIsStockExchangeOpen(true);
                        }}
                        className="min-h-[48px] px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-indigo-700 transition"
                      >
                        <ArrowRightLeft className="w-4 h-4 shrink-0" />
                        <span>ٻيو ائيٽم وٺو</span>
                      </button>

                      <button
                        type="button"
                        disabled={rem <= 0}
                        onClick={() => {
                          setActiveUsageItem(item);
                          setIsStockUsageOpen(true);
                        }}
                        className="disabled:opacity-40 min-h-[48px] px-3 py-2 rounded-xl border border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-blue-500/20 transition"
                      >
                        <ShoppingBag className="w-4 h-4 shrink-0" />
                        <span>فارم استعمال</span>
                      </button>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStockItem(item);
                            setIsStockEditorOpen(true);
                          }}
                          className="flex-1 min-h-[48px] px-2 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1 cursor-pointer hover:bg-[var(--card-hi)] transition"
                        >
                          <Pencil className="w-4 h-4" />
                          <span>ايڊٽ</span>
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (confirm(`ڇا واقعي "${item.itemName}" اسٽاڪ ختم ڪرڻ چاهيو ٿا؟`)) {
                                await deleteStockItem(item.id);
                              }
                            }}
                            className="w-12 min-h-[48px] rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 flex items-center justify-center cursor-pointer hover:bg-red-500/20 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Stock Modals */}
      <StockItemEditorModal
        isOpen={isStockEditorOpen}
        onClose={() => {
          setIsStockEditorOpen(false);
          setEditingStockItem(null);
        }}
        editItem={editingStockItem}
      />

      <StockSaleModal
        isOpen={isStockSaleOpen}
        onClose={() => {
          setIsStockSaleOpen(false);
          setActiveSaleItem(null);
        }}
        stockItem={activeSaleItem}
        onOpenExchangeModal={() => {
          setIsStockExchangeOpen(true);
          setActiveExchangeItem(activeSaleItem);
        }}
      />

      <StockExchangeModal
        isOpen={isStockExchangeOpen}
        onClose={() => {
          setIsStockExchangeOpen(false);
          setActiveExchangeItem(null);
        }}
        defaultStockItem={activeExchangeItem}
      />

      <StockUsageModal
        isOpen={isStockUsageOpen}
        onClose={() => {
          setIsStockUsageOpen(false);
          setActiveUsageItem(null);
        }}
        stockItem={activeUsageItem}
      />
    </div>
  );
};

export const SalariesScreen: React.FC<SectionCommonProps> = ({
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
    shepherds,
    entries,
    summary,
    registerShepherd,
    approveEntry,
    rejectEntry,
  } = useFlock();
  const [newShepherdName, setNewShepherdName] = useState('');
  const [newShepherdFatherName, setNewShepherdFatherName] = useState('');
  const [newShepherdCnic, setNewShepherdCnic] = useState('');
  const [newShepherdPhone, setNewShepherdPhone] = useState('');
  const [newShepherdFixedSalary, setNewShepherdFixedSalary] = useState('10000');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedShepherdId, setExpandedShepherdId] = useState<string | null>(null);
  const [salaryAdviceTarget, setSalaryAdviceTarget] = useState<MergedShepherdRow | null>(null);

  const [editorState, setEditorState] = useState<{
    mode: 'create' | 'edit';
    initial?: {
      shepherdId?: string;
      name: string;
      cnic?: string;
      phoneNumber?: string;
      fatherName?: string;
      fixedSalary?: number;
      photoBase64?: string | null;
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

  const salaryMonth = defaultSalaryMonth();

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
  }, [summary]);

  const filteredRosterRows = useMemo(() => {
    if (!searchQuery.trim()) return activeRosterRows;
    const q = searchQuery.toLowerCase().trim();
    return activeRosterRows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.fatherName.toLowerCase().includes(q) ||
        r.phoneNumber.toLowerCase().includes(q) ||
        r.cnic.toLowerCase().includes(q),
    );
  }, [activeRosterRows, searchQuery]);

  const totalFixedSalaries = useMemo(() => {
    return activeRosterRows.reduce((sum, r) => sum + (r.fixedSalary || 10000), 0);
  }, [activeRosterRows]);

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
      fatherName: newShepherdFatherName,
      cnic: newShepherdCnic,
      phoneNumber: newShepherdPhone,
      fixedSalary: Number(newShepherdFixedSalary) || 10000,
    });
    if (ok) {
      setNewShepherdName('');
      setNewShepherdFatherName('');
      setNewShepherdCnic('');
      setNewShepherdPhone('');
      setNewShepherdFixedSalary('10000');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Header & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--ink)] tracking-tight">
            {s.shepherdsHeading}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--muted)]">
            {s.shepherdCountLabel.replace('%d', String(activeRosterRows.length))} · حساب ڪتاب، مقرر پگھار ۽ ايڊوانس بيلينس
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setEditorState({ mode: 'create' })}
              className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-xl border border-[var(--emerald)] bg-[var(--card)] text-[var(--emerald)] text-sm font-bold cursor-pointer hover:bg-[var(--emerald-container)]/35 transition-colors"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>{s.registerShepherdAction}</span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_ADVANCE })}
              className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-bold cursor-pointer hover:bg-[var(--emerald-container)]/70 transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{s.advanceOption}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_SALARY })}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{s.payShepherdQuick}</span>
          </button>
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs font-semibold text-[var(--muted)] truncate">{s.shepherdFixedSalaryLabel}</p>
          <p className="text-base sm:text-xl font-black tabular-nums text-emerald-700 dark:text-emerald-300 truncate">
            {formatPKR(totalFixedSalaries, s.currencyPrefix)}
          </p>
          <span className="text-[10px] text-[var(--muted)] block">ڪل مقرر ماهوار پگھار</span>
        </div>
        <div className="min-w-0 rounded-2xl border-2 border-amber-500/40 bg-amber-500/10 p-3 sm:p-4 space-y-1">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-200 truncate">{s.outstandingAdvanceLabel}</p>
          <p className="text-base sm:text-xl font-black tabular-nums text-amber-700 dark:text-amber-300 truncate">
            {formatPKR(summary.shepherdAdvancesOutstanding, s.currencyPrefix)}
          </p>
          <span className="text-[10px] text-amber-800/80 dark:text-amber-200/80 block">ڪل باقي ايڊوانس بيلينس</span>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs font-semibold text-[var(--muted)] truncate">{s.salaryPayableLabel}</p>
          <p className="text-base sm:text-xl font-black tabular-nums text-[var(--emerald)] truncate">
            {formatPKR(summary.shepherdSalariesPayable, s.currencyPrefix)}
          </p>
          <span className="text-[10px] text-[var(--muted)] block">واجب الادا پگھار</span>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs font-semibold text-[var(--muted)] truncate">{s.shepherdSalaries}</p>
          <p className="text-base sm:text-xl font-black tabular-nums text-[var(--ink)] truncate">
            {formatPKR(summary.shepherdSalariesTotal, s.currencyPrefix)}
          </p>
          <span className="text-[10px] text-[var(--muted)] block">ڪل ادا ٿيل پگھار</span>
        </div>
      </div>

      {/* Admin Quick Registration Bar */}
      {isAdmin && (
        <form
          onSubmit={handleQuickRegister}
          className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-3.5 sm:p-4 space-y-2.5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-[var(--emerald)]" />
              <span>نئون ڌراڙ جلدي رجسٽر ڪريو</span>
            </span>
            <span className="text-[11px] text-[var(--muted)]">سڀ تفصيل درج ڪريو</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input
              type="text"
              maxLength={80}
              value={newShepherdName}
              onChange={(e) => setNewShepherdName(e.target.value)}
              placeholder={`${s.fieldShepherdName} *`}
              className="min-w-0 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
            <input
              type="text"
              maxLength={80}
              value={newShepherdFatherName}
              onChange={(e) => setNewShepherdFatherName(e.target.value)}
              placeholder={s.shepherdFatherNameLabel}
              className="min-w-0 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
            <input
              type="number"
              inputMode="decimal"
              dir="ltr"
              value={newShepherdFixedSalary}
              onChange={(e) => setNewShepherdFixedSalary(e.target.value)}
              placeholder="مقرر پگھار (10000)"
              className="min-w-0 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
            <input
              type="tel"
              dir="ltr"
              maxLength={30}
              value={newShepherdPhone}
              onChange={(e) => setNewShepherdPhone(e.target.value)}
              placeholder={s.shepherdPhoneHint}
              className="min-w-0 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                maxLength={30}
                value={newShepherdCnic}
                onChange={(e) => setNewShepherdCnic(e.target.value)}
                placeholder={s.shepherdCnicHint}
                className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer shrink-0 hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>شامل</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search Shepherds Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--muted)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ڌراڙ جو نالو، والد جو نالو، فون يا شناختي ڪارڊ ڳوليو..."
          className="w-full ps-10 pe-10 py-2.5 rounded-2xl border border-[var(--outline)] bg-[var(--card)] text-sm placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="w-8 h-8 rounded-xl hover:bg-[var(--card-hi)] text-[var(--muted)] hover:text-[var(--ink)] absolute end-2 top-1/2 -translate-y-1/2 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main Shepherds Roster Cards Grid */}
      {filteredRosterRows.length === 0 ? (
        <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-8 text-center space-y-2">
          <p className="text-base font-bold text-[var(--ink)]">
            {searchQuery ? 'ڪوبه ڌراڙ نه مليو' : s.noShepherdsYet}
          </p>
          <p className="text-xs text-[var(--muted)]">
            {searchQuery ? 'ٻيو نالو يا فون نمبر ٽائپ ڪريو' : 'مٿي ڏنل فارم مان نئون ڌراڙ رجسٽر ڪريو'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRosterRows.map((row) => {
            const stats = breakdownByNameLower.get(row.name.trim().toLowerCase());
            const fixedSalary = row.fixedSalary || 10000;
            const totalAdvance = stats?.totalAdvance ?? 0;
            const advanceRecovery = stats?.advanceRecovery ?? 0;
            const outstandingAdvance = stats?.outstandingAdvance ?? Math.max(0, totalAdvance - advanceRecovery);
            const totalSalary = stats?.totalSalary ?? 0;
            const settlement = computeShepherdSettlement({
              entries,
              name: row.name,
              monthKey: salaryMonth,
              monthlySalary: fixedSalary,
            });
            const netPayable = settlement.settled ? 0 : settlement.netPayable;
            const isExpanded = expandedShepherdId === row.id;

            const shepherdRecentEntries = shepherdEntries
              .filter((e) => e.shepherdName.trim().toLowerCase() === row.name.trim().toLowerCase())
              .sort((a, b) => b.entryDateMillis - a.entryDateMillis)
              .slice(0, 3);

            return (
              <div
                key={row.id}
                className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-4 sm:p-5 space-y-4 shadow-sm hover:border-[var(--emerald)]/50 transition-colors"
              >
                {/* 1. Header: Photo/Avatar, Name, Father's Name, Phone, CNIC, and Admin Actions */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden border border-[var(--outline)] shadow-xs">
                      {row.photoBase64 ? (
                        <img src={row.photoBase64} alt={row.name} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-7 h-7 text-[var(--emerald)]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-black text-lg sm:text-xl text-[var(--ink)] truncate">
                          {row.name}
                        </h3>
                        {outstandingAdvance > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            ايڊوانس: {formatPKR(outstandingAdvance, s.currencyPrefix)}
                          </span>
                        )}
                      </div>
                      {row.fatherName ? (
                        <p className="text-xs sm:text-sm font-medium text-[var(--muted)] truncate">
                          {s.shepherdFatherNameLabel}: <strong className="text-[var(--ink)]">{row.fatherName}</strong>
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)] pt-0.5">
                        {row.phoneNumber ? (
                          <a
                            href={`tel:${row.phoneNumber.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--emerald)] hover:underline"
                            dir="ltr"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span>{row.phoneNumber}</span>
                          </a>
                        ) : null}
                        {row.cnic ? (
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--muted)]" dir="ltr">
                            <CreditCard className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
                            <span>{row.cnic}</span>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5 shrink-0">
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
                              photoBase64: row.photoBase64,
                            },
                          })
                        }
                        title={s.editShepherdTitle}
                        aria-label={s.editShepherdTitle}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] flex items-center justify-center hover:bg-[var(--card-hi)] cursor-pointer transition-colors"
                      >
                        <Pencil className="w-4 h-4 text-[var(--emerald)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        title={s.deleteShepherdTitle}
                        aria-label={s.deleteShepherdTitle}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center hover:bg-red-500/20 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. CORE FINANCIAL MATRIX: All In One Card (مقرر پگھار، ايڊوانس بيلينس، صاف پگھار، ادا ٿيل) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Fixed Monthly Salary */}
                  <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
                    <span className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider block">
                      {s.shepherdFixedSalaryLabel}
                    </span>
                    <p className="text-base sm:text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                      {formatPKR(fixedSalary, s.currencyPrefix)}
                    </p>
                    <span className="text-[10px] text-[var(--muted)] block">
                      ماهوار مقرر
                    </span>
                  </div>

                  {/* Advance Balance (HIGHLIGHTED in amber) */}
                  <div className="rounded-2xl border-2 border-amber-500/40 bg-amber-500/10 p-3 space-y-1">
                    <span className="text-[11px] font-bold text-amber-800 dark:text-amber-200 uppercase tracking-wider block">
                      {s.outstandingAdvanceLabel}
                    </span>
                    <p className="text-base sm:text-lg font-black tabular-nums text-amber-700 dark:text-amber-300">
                      {formatPKR(outstandingAdvance, s.currencyPrefix)}
                    </p>
                    <span className="text-[10px] text-amber-800/80 dark:text-amber-200/80 block tabular-nums">
                      ورتل {formatPKR(totalAdvance, '')} | واپس {formatPKR(advanceRecovery, '')}
                    </span>
                  </div>

                  {/* Net Payable Salary */}
                  <div className="rounded-2xl border border-[var(--emerald)]/40 bg-[var(--emerald-container)]/30 p-3 space-y-1">
                    <span className="text-[11px] font-bold text-[var(--emerald)] uppercase tracking-wider block">
                      {s.salaryPayableLabel}
                    </span>
                    <p className="text-base sm:text-lg font-black tabular-nums text-[var(--emerald)]">
                      {formatPKR(netPayable, s.currencyPrefix)}
                    </p>
                    <span className="text-[10px] text-[var(--muted)] block">
                      {settlement.settled ? `${salaryMonth} ادا ٿيل ✓` : `${salaryMonth} صاف پگھار`}
                    </span>
                  </div>

                  {/* Total Salary Paid */}
                  <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
                    <span className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider block">
                      {s.totalSalaryPaid}
                    </span>
                    <p className="text-base sm:text-lg font-black tabular-nums text-[var(--ink)]">
                      {formatPKR(totalSalary, s.currencyPrefix)}
                    </p>
                    <span className="text-[10px] text-[var(--muted)] block">
                      ڪل ادا ٿيل
                    </span>
                  </div>
                </div>

                {/* 3. ALIGNED ACTION BUTTONS: Big touch targets, uniform heights, clear typography */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenEntryModal({
                        initialCategory: EntryCategory.SHEPHERD_SALARY,
                        initialShepherdName: row.name,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>{s.payShepherdQuick}</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenEntryModal({
                          initialCategory: EntryCategory.SHEPHERD_ADVANCE,
                          initialShepherdName: row.name,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-bold cursor-pointer hover:bg-[var(--emerald-container)]/70 transition-colors"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>{s.advanceOption}</span>
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenEntryModal({
                          initialCategory: EntryCategory.SHEPHERD_ADVANCE_RECOVERY,
                          initialShepherdName: row.name,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-sm font-bold cursor-pointer hover:bg-amber-500/20 transition-colors"
                    >
                      <TrendingDown className="w-4 h-4 shrink-0" />
                      <span>ايڊوانس واپسي</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSalaryAdviceTarget(row)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] hover:bg-[var(--card-hi)] text-[var(--ink)] text-sm font-bold cursor-pointer transition-colors"
                  >
                    <Printer className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                    <span>مهيني جو حساب</span>
                  </button>
                </div>

                {/* 4. Expandable Recent Entries */}
                {shepherdRecentEntries.length > 0 && (
                  <div className="pt-2 border-t border-[var(--outline)] text-xs">
                    <button
                      type="button"
                      onClick={() => setExpandedShepherdId(isExpanded ? null : row.id)}
                      className="w-full flex items-center justify-between text-[var(--muted)] hover:text-[var(--ink)] font-semibold py-1 cursor-pointer"
                    >
                      <span>حاليہ اينٽريون ({shepherdRecentEntries.length})</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 space-y-1.5">
                        {shepherdRecentEntries.map((e) => (
                          <div
                            key={e.id}
                            className="p-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-semibold text-xs block">{e.title || e.category}</span>
                              <span className="text-[10px] text-[var(--muted)]">
                                {formatDateShort(e.entryDateMillis)} · {e.paymentMethod}
                              </span>
                            </div>
                            <span className="font-bold font-mono text-sm tabular-nums text-[var(--ink)]">
                              {formatPKR(e.amount, s.currencyPrefix)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Historical Unlisted Shepherds */}
      {historicalUnlistedBreakdowns.length > 0 && (
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold text-[var(--muted)] uppercase tracking-wider">
            {s.shepherdFormerLedgerHeading}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {historicalUnlistedBreakdowns.map((sh) => (
              <div
                key={`hist_${sh.shepherdName}`}
                className="rounded-2xl border border-dashed border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2 opacity-90"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[var(--ink)]">{sh.shepherdName}</span>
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
                    <span className="font-semibold text-[var(--ink)]">
                      {formatPKR(sh.totalSalary, s.currencyPrefix)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--muted)]">{s.totalAdvanceGiven}: </span>
                    <span className="font-semibold text-[var(--ink)]">
                      {formatPKR(sh.totalAdvance, s.currencyPrefix)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Shepherd Ledger Entries */}
      <div className="space-y-2.5 pt-2">
        <h3 className="text-sm font-bold text-[var(--ink)]">
          سموريون ڌراڙ مالي اينٽريون (All Shepherd Ledger Entries)
        </h3>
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
            onAdjustJV={onAdjustJV}
          />
        ))}
      </div>

      {/* Modals */}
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
      {salaryAdviceTarget && (
        <ShepherdSalaryAdviceModal
          shepherd={salaryAdviceTarget}
          stats={breakdownByNameLower.get(salaryAdviceTarget.name.trim().toLowerCase())}
          entries={entries}
          onClose={() => setSalaryAdviceTarget(null)}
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
  onAdjustJV,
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
            onAdjustJV={onAdjustJV}
          />
        ))}
      </div>
    </div>
  );
};

export const BudgetScreen: React.FC<
  SectionCommonProps & { onOpenBudgetDialog: () => void }
> = ({ onOpenEntryModal, onViewReceipt, onOpenBudgetDialog, onReviewEntry, onReplyQuestion, onAdjustJV }) => {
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
              onAdjustJV={onAdjustJV}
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
  onAdjustJV,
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
            onAdjustJV={onAdjustJV}
          />
        ))}
      </div>
    </div>
  );
};

/** Admin-only supplier ledger. Credit purchases create payable; payments reduce it without expensing again. */
export const SuppliersScreen: React.FC<SectionCommonProps> = ({ onOpenEntryModal }) => {
  const { s, isAdmin, entries } = useFlock();
  const suppliers = useMemo(() => {
    const payableCategories: EntryCategory[] = [
      EntryCategory.EXPENSE,
      EntryCategory.LAND_EXPENSE,
      EntryCategory.MEDICINE_VET,
      EntryCategory.LIVESTOCK_BUY,
    ];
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
