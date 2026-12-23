import React, { useId, useState } from 'react';
import { useFlock } from '../context/FlockContext';
import {
  FarmStockItem,
  PaymentMethod,
  StockCategory,
  StockExchangeDraft,
} from '../types/farm';
import { formatPKR } from '../utils/farmCalculations';
import { sanitizeDecimalInput } from '../utils/numberInput';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Package,
  ShoppingBag,
  TrendingUp,
  X,
} from 'lucide-react';

function parsePositiveFloat(raw: string): number {
  const n = parseFloat(sanitizeDecimalInput(raw));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

interface StockItemEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  editItem?: FarmStockItem | null;
}

const STOCK_CATEGORIES: { id: StockCategory; label: string; icon: string }[] = [
  { id: 'FEED', label: 'چارو ۽ داڻو (Feed)', icon: '🌾' },
  { id: 'MEDICINE', label: 'دوائون ۽ ويڪسين (Medicine)', icon: '💉' },
  { id: 'LIVESTOCK', label: 'مال / رڍون (Livestock)', icon: '🐑' },
  { id: 'CROPS_AGRI', label: 'فصل ۽ پيداوار (Crops/Produce)', icon: '🌱' },
  { id: 'WOOL_PRODUCE', label: 'اُن / کَلُون (Wool/Skins)', icon: '🧶' },
  { id: 'EQUIPMENT_OTHER', label: 'سامان / ٻيو (Equipment/Other)', icon: '📦' },
];

const COMMON_UNITS = ['ٻوري (Bags)', 'ڪلو (Kg)', 'مڻ (Mund)', 'عدد (Qty)', 'ليٽر (L)', 'بوتل (Bottle)'];

export const StockItemEditorModal: React.FC<StockItemEditorModalProps> = ({
  isOpen,
  onClose,
  editItem,
}) => {
  const { s, saveStockItem } = useFlock();
  const formId = useId();

  const [itemName, setItemName] = useState(editItem?.itemName ?? '');
  const [category, setCategory] = useState<StockCategory>(editItem?.category ?? 'FEED');
  const [unit, setUnit] = useState(editItem?.unit ?? 'ٻوري');
  const [totalQuantityStr, setTotalQuantityStr] = useState(
    editItem ? String(editItem.totalQuantity) : '',
  );
  const [unitCostStr, setUnitCostStr] = useState(
    editItem ? String(editItem.unitCost) : '',
  );
  const [note, setNote] = useState(editItem?.note ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const totalQty = parsePositiveFloat(totalQuantityStr);
  const unitCost = parsePositiveFloat(unitCostStr);
  const totalCost = totalQty * unitCost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim() || totalQty <= 0) return;

    setIsSubmitting(true);
    try {
      const ok = await saveStockItem({
        id: editItem?.id,
        itemName: itemName.trim(),
        category,
        unit: unit.trim() || 'ٻوري',
        totalQuantity: totalQty,
        unitCost,
        note: note.trim(),
      });
      if (ok) onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--outline)] bg-[var(--card)] shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold">
                {editItem ? 'اسٽاڪ رڪارڊ تبديل ڪريو' : s.stockAddAction}
              </h3>
              <p className="text-xs text-[var(--muted)]">
                {editItem ? editItem.itemName : 'بچيل يا نئون اسٽاڪ ۽ سامان داخل ڪريو'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category Selector */}
          <div>
            <label className="block text-[15px] font-bold text-[var(--muted)] mb-1.5">
              {s.stockCategory}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STOCK_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border cursor-pointer flex items-center justify-center gap-1.5 text-center transition ${
                    category === c.id
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] shadow-xs'
                      : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                  }`}
                >
                  <span>{c.icon}</span>
                  <span className="truncate">{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Item Name */}
          <div>
            <label htmlFor={`${formId}-name`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
              {s.stockItemName} *
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              required
              placeholder="مثال: ڪڻڪ چُوڪو (Feed)، ونڊا 50 ڪلو، پينسيلين انجيڪشن"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold placeholder:text-xs placeholder:font-normal"
            />
          </div>

          {/* Unit selection and custom unit */}
          <div>
            <label className="block text-[15px] font-bold text-[var(--muted)] mb-1.5">
              {s.stockUnit}
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mb-2">
              {COMMON_UNITS.map((u) => {
                const cleanU = u.split(' ')[0];
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(cleanU)}
                    className={`min-h-[40px] px-2 py-1 rounded-lg text-xs font-bold border cursor-pointer transition ${
                      unit === cleanU
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                    }`}
                  >
                    {cleanU}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              placeholder="پنهنجي مرضي جو يونٽ لکو..."
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold"
            />
          </div>

          {/* Total Quantity & Unit Cost */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formId}-qty`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                {s.stockTotalQty} *
              </label>
              <input
                id={`${formId}-qty`}
                type="number"
                step="any"
                min="0"
                required
                placeholder="0"
                value={totalQuantityStr}
                onChange={(e) => setTotalQuantityStr(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold tabular-nums"
              />
            </div>
            <div>
              <label htmlFor={`${formId}-cost`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                {s.stockUnitCost}
              </label>
              <input
                id={`${formId}-cost`}
                type="number"
                step="any"
                min="0"
                placeholder="0"
                value={unitCostStr}
                onChange={(e) => setUnitCostStr(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold tabular-nums"
              />
            </div>
          </div>

          {/* Computed Value Summary */}
          {totalCost > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center justify-between text-emerald-800 dark:text-emerald-300">
              <span className="text-sm font-bold">{s.stockTotalCost}:</span>
              <span className="text-base font-black tabular-nums">{formatPKR(totalCost, s.currencyPrefix)}</span>
            </div>
          )}

          {/* Note */}
          <div>
            <label htmlFor={`${formId}-note`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
              وضاحت / نوٽ (اختياري)
            </label>
            <textarea
              id={`${formId}-note`}
              rows={2}
              placeholder="مثال: سياري لاءِ بچيل داڻو يا ٻوڏ کان بچيل اسٽاڪ..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
            />
          </div>

          {/* Aligned Actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              رد ڪريو
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !itemName.trim() || totalQty <= 0}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-[15px] font-bold cursor-pointer hover:opacity-95 disabled:opacity-50 transition shadow-sm"
            >
              {isSubmitting ? 'محفوظ ٿي رهيو آهي...' : 'اسٽاڪ محفوظ ڪريو'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface StockSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  stockItem?: FarmStockItem | null;
  onOpenExchangeModal: () => void;
}

export const StockSaleModal: React.FC<StockSaleModalProps> = ({
  isOpen,
  onClose,
  stockItem,
  onOpenExchangeModal,
}) => {
  const { s, recordStockSale, stockItems } = useFlock();
  const formId = useId();

  const [selectedStockId, setSelectedStockId] = useState(stockItem?.id ?? (stockItems[0]?.id || ''));
  const activeStock = stockItems.find((i) => i.id === selectedStockId) ?? stockItem;

  const leftover = activeStock
    ? Math.max(0, activeStock.totalQuantity - activeStock.usedQuantity - activeStock.soldQuantity)
    : 0;

  const [quantityToSellStr, setQuantityToSellStr] = useState('');
  const [unitSalePriceStr, setUnitSalePriceStr] = useState(
    activeStock?.unitSalePrice ? String(activeStock.unitSalePrice) : '',
  );
  const [buyerName, setBuyerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const quantityToSell = parsePositiveFloat(quantityToSellStr);
  const unitSalePrice = parsePositiveFloat(unitSalePriceStr);
  const totalRevenue = quantityToSell * unitSalePrice;
  const isOverLeftover = quantityToSell > leftover;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStock || quantityToSell <= 0 || isOverLeftover || unitSalePrice <= 0) return;

    setIsSubmitting(true);
    try {
      const ok = await recordStockSale({
        stockItemId: activeStock.id,
        quantityToSell,
        unitSalePrice,
        buyerName: buyerName.trim() || undefined,
        paymentMethod,
        dateMillis: new Date(dateStr).getTime() || Date.now(),
        note: note.trim() || undefined,
      });
      if (ok) onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--outline)] bg-[var(--card)] shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold">{s.stockSaleAction}</h3>
              <p className="text-xs text-[var(--muted)]">
                بچيل اسٽاڪ مان وڪرو ڪري روڪ رقم ليجر ۾ شامل ڪريو
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick prompt to buy replacement item instead */}
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-200">
              ڇا وڪرو ڪري سڌو ٻيو ائيٽم خريدڻو آهي؟
            </p>
            <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
              رقم مان نئون اسٽاڪ يا مال هڪ ئي وقت مٽايو
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenExchangeModal();
            }}
            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 hover:bg-indigo-700"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>اسٽاڪ بدلي</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Select Stock Item */}
          <div>
            <label htmlFor={`${formId}-stock-select`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
              وڪرو ٿيندڙ اسٽاڪ ائيٽم *
            </label>
            <select
              id={`${formId}-stock-select`}
              value={selectedStockId}
              onChange={(e) => setSelectedStockId(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer"
            >
              {stockItems.map((item) => {
                const rem = Math.max(0, item.totalQuantity - item.usedQuantity - item.soldQuantity);
                return (
                  <option key={item.id} value={item.id} disabled={rem <= 0}>
                    {item.itemName} — باقي بچيل: {rem} {item.unit} {rem <= 0 ? '(ختم)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Leftover stock badge */}
          {activeStock && (
            <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--muted)]">موجوده بچيل اسٽاڪ (Available Leftover):</p>
                <p className="text-base font-black text-emerald-700 dark:text-emerald-400">
                  {leftover} {activeStock.unit}
                </p>
              </div>
              {activeStock.unitCost > 0 && (
                <div className="text-end">
                  <p className="text-xs text-[var(--muted)]">خريداري لاڳت في يونٽ:</p>
                  <p className="text-sm font-bold tabular-nums">{formatPKR(activeStock.unitCost, s.currencyPrefix)}</p>
                </div>
              )}
            </div>
          )}

          {/* Quantity to sell & Price per unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formId}-sell-qty`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                وڪرو جو مقدار *
              </label>
              <input
                id={`${formId}-sell-qty`}
                type="number"
                step="any"
                min="0.01"
                max={leftover}
                required
                placeholder="0"
                value={quantityToSellStr}
                onChange={(e) => setQuantityToSellStr(e.target.value)}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-base font-bold tabular-nums ${
                  isOverLeftover
                    ? 'border-red-500 bg-red-500/10 text-red-700'
                    : 'border-[var(--outline)] bg-[var(--surface)]'
                }`}
              />
              {isOverLeftover && (
                <p className="text-xs text-red-600 font-bold mt-1">
                  مقدار بچيل اسٽاڪ ({leftover}) کان وڌيڪ آهي!
                </p>
              )}
            </div>
            <div>
              <label htmlFor={`${formId}-sale-price`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                {s.stockUnitSalePrice} *
              </label>
              <input
                id={`${formId}-sale-price`}
                type="number"
                step="any"
                min="0"
                required
                placeholder="0"
                value={unitSalePriceStr}
                onChange={(e) => setUnitSalePriceStr(e.target.value)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-base font-bold tabular-nums"
              />
            </div>
          </div>

          {/* Revenue summary */}
          {totalRevenue > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/15 p-3.5 flex items-center justify-between text-amber-900 dark:text-amber-200">
              <span className="text-sm font-bold">{s.stockTotalRevenue} (روڪ رقم):</span>
              <span className="text-lg font-black tabular-nums">{formatPKR(totalRevenue, s.currencyPrefix)}</span>
            </div>
          )}

          {/* Buyer name & payment method */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formId}-buyer`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                خريدار جو نالو
              </label>
              <input
                id={`${formId}-buyer`}
                type="text"
                placeholder="خريدار / پارٽي جو نالو"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                ادائيگي جو طريقو
              </label>
              <div className="grid grid-cols-2 gap-1.5 min-h-[48px]">
                <button
                  type="button"
                  onClick={() => setPaymentMethod(PaymentMethod.CASH)}
                  className={`rounded-xl border text-sm font-bold cursor-pointer flex items-center justify-center transition ${
                    paymentMethod === PaymentMethod.CASH
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--surface)] border-[var(--outline)]'
                  }`}
                >
                  روڪ (Cash)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod(PaymentMethod.CREDIT)}
                  className={`rounded-xl border text-sm font-bold cursor-pointer flex items-center justify-center transition ${
                    paymentMethod === PaymentMethod.CREDIT
                      ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                      : 'bg-[var(--surface)] border-[var(--outline)]'
                  }`}
                >
                  اڌارو (Credit)
                </button>
              </div>
            </div>
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formId}-date`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                تاريخ
              </label>
              <input
                id={`${formId}-date`}
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold"
              />
            </div>
            <div>
              <label htmlFor={`${formId}-sale-note`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
                نوٽ / تفصيل
              </label>
              <input
                id={`${formId}-sale-note`}
                type="text"
                placeholder="ڪوبه اضافي نوٽ..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          {/* Aligned Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              رد ڪريو
            </button>
            <button
              type="submit"
              disabled={isSubmitting || quantityToSell <= 0 || isOverLeftover || unitSalePrice <= 0}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-amber-600 text-white text-[15px] font-bold cursor-pointer hover:bg-amber-700 disabled:opacity-50 transition shadow-sm"
            >
              {isSubmitting ? 'محفوظ ٿي رهيو آهي...' : 'وڪرو محفوظ ڪريو'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface StockExchangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultStockItem?: FarmStockItem | null;
}

export const StockExchangeModal: React.FC<StockExchangeModalProps> = ({
  isOpen,
  onClose,
  defaultStockItem,
}) => {
  const { s, stockItems, recordStockExchange } = useFlock();
  const formId = useId();

  // Sell Side state
  const [selectedStockId, setSelectedStockId] = useState(defaultStockItem?.id ?? '');
  const activeStock = stockItems.find((i) => i.id === selectedStockId);

  const [customSellItemName, setCustomSellItemName] = useState('');
  const [sellCategory, setSellCategory] = useState<StockCategory>(activeStock?.category ?? 'FEED');
  const [sellQtyStr, setSellQtyStr] = useState('');
  const [sellUnitPriceStr, setSellUnitPriceStr] = useState('');

  // Buy Side state
  const [buyItemName, setBuyItemName] = useState('');
  const [buyCategory, setBuyCategory] = useState<StockCategory>('FEED');
  const [buyQtyStr, setBuyQtyStr] = useState('');
  const [buyTotalCostStr, setBuyTotalCostStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const resolvedSellName = activeStock ? activeStock.itemName : customSellItemName.trim();
  const sellQty = parsePositiveFloat(sellQtyStr);
  const sellUnitPrice = parsePositiveFloat(sellUnitPriceStr);
  const totalSaleRevenue = sellQty * sellUnitPrice;

  const buyQty = parsePositiveFloat(buyQtyStr);
  const buyTotalCost = parsePositiveFloat(buyTotalCostStr);

  const netDifference = totalSaleRevenue - buyTotalCost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedSellName || sellQty <= 0 || sellUnitPrice <= 0 || !buyItemName.trim() || buyTotalCost <= 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const draft: StockExchangeDraft = {
        stockItemId: activeStock?.id,
        sellItemName: resolvedSellName,
        sellCategory: activeStock ? activeStock.category : sellCategory,
        sellQuantity: sellQty,
        sellUnitSalePrice: sellUnitPrice,
        buyItemName: buyItemName.trim(),
        buyCategory,
        buyQuantity: buyQty || 1,
        buyTotalCost,
        buyPaymentMethod: paymentMethod,
        dateMillis: new Date(dateStr).getTime() || Date.now(),
        note: note.trim() || undefined,
      };

      const ok = await recordStockExchange(draft);
      if (ok) onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-[var(--outline)] bg-[var(--card)] shadow-2xl p-5 sm:p-6 space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold">{s.stockExchangeTitle}</h3>
              <p className="text-xs text-[var(--muted)]">{s.stockExchangeSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* SECTION 1: SELL EXISTING STOCK */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-black text-amber-800 dark:text-amber-300">
                <span>1.</span>
                <span>وڪرو ٿيندڙ ائيٽم (Sale Item)</span>
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-200">
                آمدني
              </span>
            </div>

            {stockItems.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-[var(--muted)] mb-1">
                  موجوده اسٽاڪ مان چونڊيو:
                </label>
                <select
                  value={selectedStockId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedStockId(id);
                    const item = stockItems.find((i) => i.id === id);
                    if (item) {
                      setSellCategory(item.category);
                      if (item.unitSalePrice) setSellUnitPriceStr(String(item.unitSalePrice));
                    }
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold"
                >
                  <option value="">-- ڪسٽم ائيٽم لکو --</option>
                  {stockItems.map((item) => {
                    const rem = Math.max(0, item.totalQuantity - item.usedQuantity - item.soldQuantity);
                    return (
                      <option key={item.id} value={item.id}>
                        {item.itemName} (باقي: {rem} {item.unit})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {!activeStock && (
              <div>
                <label htmlFor={`${formId}-custom-sell`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                  وڪرو ٿيندڙ ائيٽم جو نالو *
                </label>
                <input
                  id={`${formId}-custom-sell`}
                  type="text"
                  required
                  placeholder="مثال: پراڻي ڪڻڪ يا 5 وڏيون رڍون..."
                  value={customSellItemName}
                  onChange={(e) => setCustomSellItemName(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`${formId}-sell-qty`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                  وڪرو مقدار *
                </label>
                <input
                  id={`${formId}-sell-qty`}
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  placeholder="0"
                  value={sellQtyStr}
                  onChange={(e) => setSellQtyStr(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor={`${formId}-sell-unit-price`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                  قيمت في يونٽ *
                </label>
                <input
                  id={`${formId}-sell-unit-price`}
                  type="number"
                  step="any"
                  min="0"
                  required
                  placeholder="0"
                  value={sellUnitPriceStr}
                  onChange={(e) => setSellUnitPriceStr(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            {totalSaleRevenue > 0 && (
              <div className="flex justify-between items-center text-xs font-bold text-amber-900 dark:text-amber-200 pt-1">
                <span>ڪل وڪرو رقم (حاصل ٿيل):</span>
                <span className="text-sm font-black tabular-nums">{formatPKR(totalSaleRevenue, s.currencyPrefix)}</span>
              </div>
            )}
          </div>

          {/* SECTION 2: BUY REPLACEMENT ITEM */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-black text-emerald-800 dark:text-emerald-300">
                <span>2.</span>
                <span>نئون ورتل ائيٽم (Replacement Item)</span>
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-800 dark:text-emerald-200">
                خرچ ۽ نئون اسٽاڪ
              </span>
            </div>

            <div>
              <label htmlFor={`${formId}-buy-name`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                نئين ائيٽم جو نالو *
              </label>
              <input
                id={`${formId}-buy-name`}
                type="text"
                required
                placeholder="مثال: نئون ونڊا 10 ٻوريون، 2 ننڍا گابڙا، لوسڻ چارو..."
                value={buyItemName}
                onChange={(e) => setBuyItemName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--muted)] mb-1">
                  قسم / ڪيٽيگري
                </label>
                <select
                  value={buyCategory}
                  onChange={(e) => setBuyCategory(e.target.value as StockCategory)}
                  className="w-full min-h-[46px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-bold"
                >
                  <option value="FEED">🌾 چارو ۽ داڻو (Feed)</option>
                  <option value="LIVESTOCK">🐑 مال / جانور (Livestock)</option>
                  <option value="MEDICINE">💉 دوائون (Medicine)</option>
                  <option value="CROPS_AGRI">🌱 فصل (Crops)</option>
                  <option value="EQUIPMENT_OTHER">📦 ٻيو سامان (Other)</option>
                </select>
              </div>
              <div>
                <label htmlFor={`${formId}-buy-qty`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                  ورتل تعداد / مقدار
                </label>
                <input
                  id={`${formId}-buy-qty`}
                  type="number"
                  step="any"
                  min="1"
                  placeholder="1"
                  value={buyQtyStr}
                  onChange={(e) => setBuyQtyStr(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`${formId}-buy-total`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                  نئين ائيٽم جي ڪل خريداري رقم *
                </label>
                <input
                  id={`${formId}-buy-total`}
                  type="number"
                  step="any"
                  min="0"
                  required
                  placeholder="0"
                  value={buyTotalCostStr}
                  onChange={(e) => setBuyTotalCostStr(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--muted)] mb-1">
                  ادائيگي جو طريقو
                </label>
                <div className="grid grid-cols-2 gap-1.5 min-h-[46px]">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod(PaymentMethod.CASH)}
                    className={`rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center transition ${
                      paymentMethod === PaymentMethod.CASH
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] border-[var(--outline)]'
                    }`}
                  >
                    روڪ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod(PaymentMethod.CREDIT)}
                    className={`rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center transition ${
                      paymentMethod === PaymentMethod.CREDIT
                        ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                        : 'bg-[var(--surface)] border-[var(--outline)]'
                    }`}
                  >
                    اڌارو
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* NET FINANCIAL DIFFERENCE CARD */}
          {totalSaleRevenue > 0 && buyTotalCost > 0 && (
            <div
              className={`rounded-xl border p-3.5 space-y-1.5 transition ${
                netDifference > 0
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : netDifference < 0
                    ? 'border-rose-500/40 bg-rose-500/10'
                    : 'border-blue-500/40 bg-blue-500/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--muted)]">
                  وڪرو رقم: {formatPKR(totalSaleRevenue, s.currencyPrefix)}
                </span>
                <span className="text-xs font-bold text-[var(--muted)]">
                  خريداري: {formatPKR(buyTotalCost, s.currencyPrefix)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[var(--outline)]/60">
                <span className="text-sm font-extrabold flex items-center gap-1.5">
                  {netDifference > 0 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : netDifference < 0 ? (
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                  ) : (
                    <ArrowRightLeft className="w-4 h-4 text-blue-600" />
                  )}
                  <span>
                    {netDifference > 0
                      ? s.stockSurplusCash
                      : netDifference < 0
                        ? s.stockDeficitCash
                        : s.stockEvenExchange}
                  </span>
                </span>
                <span
                  className={`text-base font-black tabular-nums ${
                    netDifference > 0
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : netDifference < 0
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-blue-700 dark:text-blue-300'
                  }`}
                >
                  {netDifference > 0 ? '+' : ''}
                  {formatPKR(netDifference, s.currencyPrefix)}
                </span>
              </div>
            </div>
          )}

          {/* Date & Note */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formId}-ex-date`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                تاريخ
              </label>
              <input
                id={`${formId}-ex-date`}
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold"
              />
            </div>
            <div>
              <label htmlFor={`${formId}-ex-note`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                نوٽ
              </label>
              <input
                id={`${formId}-ex-note`}
                type="text"
                placeholder="اضافي وضاحت..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              رد ڪريو
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                !resolvedSellName ||
                sellQty <= 0 ||
                sellUnitPrice <= 0 ||
                !buyItemName.trim() ||
                buyTotalCost <= 0
              }
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-[15px] font-bold cursor-pointer hover:bg-indigo-700 disabled:opacity-50 transition shadow-sm"
            >
              {isSubmitting ? 'محفوظ ٿي رهيو آهي...' : 'بدلي ۽ اسٽاڪ محفوظ ڪريو'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface StockUsageModalProps {
  isOpen: boolean;
  onClose: () => void;
  stockItem?: FarmStockItem | null;
}

export const StockUsageModal: React.FC<StockUsageModalProps> = ({
  isOpen,
  onClose,
  stockItem,
}) => {
  const { recordStockUsage } = useFlock();
  const formId = useId();

  const [usedQtyStr, setUsedQtyStr] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !stockItem) return null;

  const leftover = Math.max(0, stockItem.totalQuantity - stockItem.usedQuantity - stockItem.soldQuantity);
  const usedQty = parsePositiveFloat(usedQtyStr);
  const isOverLeftover = usedQty > leftover;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usedQty <= 0 || isOverLeftover) return;

    setIsSubmitting(true);
    try {
      const ok = await recordStockUsage(stockItem.id, usedQty, note.trim() || undefined);
      if (ok) onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl border border-[var(--outline)] bg-[var(--card)] shadow-2xl p-5 space-y-4 my-auto">
        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">فارم تي استعمال درج ڪريو</h3>
              <p className="text-xs text-[var(--muted)]">{stockItem.itemName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3">
            <p className="text-xs text-[var(--muted)]">موجوده بچيل اسٽاڪ:</p>
            <p className="text-lg font-black text-emerald-700 dark:text-emerald-400">
              {leftover} {stockItem.unit}
            </p>
          </div>

          <div>
            <label htmlFor={`${formId}-use-qty`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
              استعمال ٿيل مقدار ({stockItem.unit}) *
            </label>
            <input
              id={`${formId}-use-qty`}
              type="number"
              step="any"
              min="0.01"
              max={leftover}
              required
              placeholder="0"
              value={usedQtyStr}
              onChange={(e) => setUsedQtyStr(e.target.value)}
              className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-base font-bold tabular-nums ${
                isOverLeftover
                  ? 'border-red-500 bg-red-500/10 text-red-700'
                  : 'border-[var(--outline)] bg-[var(--surface)]'
              }`}
            />
            {isOverLeftover && (
              <p className="text-xs text-red-600 font-bold mt-1">
                مقدار بچيل اسٽاڪ ({leftover}) کان وڌيڪ آهي!
              </p>
            )}
          </div>

          <div>
            <label htmlFor={`${formId}-use-note`} className="block text-[15px] font-bold text-[var(--muted)] mb-1">
              تفصيل / جانور جن تي استعمال ٿيو
            </label>
            <input
              id={`${formId}-use-note`}
              type="text"
              placeholder="مثال: رڍن کي کارايو ويو يا بيمار رڍن کي ڏنو ويو..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[15px] font-bold cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              رد ڪريو
            </button>
            <button
              type="submit"
              disabled={isSubmitting || usedQty <= 0 || isOverLeftover}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-blue-600 text-white text-[15px] font-bold cursor-pointer hover:bg-blue-700 disabled:opacity-50 transition shadow-sm"
            >
              {isSubmitting ? 'درج ٿي رهيو آهي...' : 'استعمال درج ڪريو'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
