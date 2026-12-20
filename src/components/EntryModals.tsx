import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import { EntryDraft, useFlock } from '../context/FlockContext';
import {
  getCategoryLabel,
  getLandSubCategoryLabel,
  getSubCategoryLabel,
} from '../i18n/strings';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import { getCaretakerAllowedCategories } from '../services/storage';
import {
  EntryCategory,
  ExpenseSubCategory,
  LandExpenseSubCategory,
  LedgerEntry,
  PaymentMethod,
} from '../types/farm';
import {
  fromDateInputValue,
  parseExpenseSubCategory,
  parseLandExpenseSubCategory,
  toDateInputValue,
} from '../utils/farmCalculations';
import {
  BiometricDraftState,
  ShepherdBiometricPanel,
} from './ShepherdBiometricPanel';

export interface EntryModalSeed {
  editingEntry?: LedgerEntry | null;
  initialCategory?: EntryCategory;
  initialSubCategory?: ExpenseSubCategory;
  initialLandSubCategory?: LandExpenseSubCategory | '';
  initialShepherdName?: string;
}

export const EntryEditorDialog: React.FC<{
  seed: EntryModalSeed;
  onClose: () => void;
}> = ({ seed, onClose }) => {
  const { s, isAdmin, activeFarm, shepherds, saveEntry, deleteEntry } = useFlock();
  const editing = seed.editingEntry ?? null;

  const allowedCategories = isAdmin
    ? Object.values(EntryCategory)
    : getCaretakerAllowedCategories();

  const [category, setCategory] = useState<EntryCategory>(
    editing?.category ?? seed.initialCategory ?? EntryCategory.EXPENSE,
  );
  const [subCategory, setSubCategory] = useState<ExpenseSubCategory>(
    parseExpenseSubCategory(editing?.subCategory) ??
      seed.initialSubCategory ??
      ExpenseSubCategory.FEED,
  );
  const [landSubCategory, setLandSubCategory] = useState<LandExpenseSubCategory | ''>(
    parseLandExpenseSubCategory(editing?.subCategory) ??
      seed.initialLandSubCategory ??
      '',
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    editing?.paymentMethod ?? PaymentMethod.CASH,
  );
  const [title, setTitle] = useState(editing?.title ?? '');
  const [amountText, setAmountText] = useState(
    editing && editing.amount > 0 ? String(editing.amount) : '',
  );
  const [sheepCountText, setSheepCountText] = useState(
    editing && editing.livestockCount > 0 ? String(editing.livestockCount) : '',
  );
  const [shepherdName, setShepherdName] = useState(
    editing?.shepherdName ?? seed.initialShepherdName ?? '',
  );
  const [dateValue, setDateValue] = useState(
    toDateInputValue(editing?.entryDateMillis ?? Date.now()),
  );
  const [note, setNote] = useState(editing?.note ?? '');
  const [receiptBase64, setReceiptBase64] = useState<string | null>(
    editing?.receiptBase64 ?? null,
  );
  const [biometricState, setBiometricState] = useState<BiometricDraftState>({
    biometricMethod: editing?.biometricMethod ?? 'NONE',
    biometricVerifiedAtMillis: editing?.biometricVerifiedAtMillis ?? 0,
    biometricProofNote: editing?.biometricProofNote ?? '',
    biometricPhotoBase64: editing?.biometricPhotoBase64 ?? null,
  });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const isLivestockCategory =
    category === EntryCategory.LIVESTOCK_BUY ||
    category === EntryCategory.LIVESTOCK_SELL ||
    category === EntryCategory.LIVESTOCK_DEATH;
  const isShepherdCategory =
    category === EntryCategory.SHEPHERD_ADVANCE ||
    category === EntryCategory.SHEPHERD_ADVANCE_RECOVERY ||
    category === EntryCategory.SHEPHERD_SALARY;
  const isShepherdPayment =
    isShepherdCategory ||
    (category === EntryCategory.EXPENSE &&
      subCategory === ExpenseSubCategory.SHEPHERD_BONUS);
  const isLoanCategory =
    category === EntryCategory.LOAN_TAKEN ||
    category === EntryCategory.LOAN_REPAY ||
    category === EntryCategory.LOAN_GIVEN ||
    category === EntryCategory.LOAN_RECOVER ||
    category === EntryCategory.SUPPLIER_PAYMENT;
  const isDeathCategory = category === EntryCategory.LIVESTOCK_DEATH;
  const isSupplierCreditEntry =
    paymentMethod === PaymentMethod.CREDIT &&
    ([EntryCategory.EXPENSE, EntryCategory.LAND_EXPENSE, EntryCategory.MEDICINE_VET, EntryCategory.LIVESTOCK_BUY] as EntryCategory[]).includes(category);
  const isSupplierParty = isSupplierCreditEntry || category === EntryCategory.SUPPLIER_PAYMENT;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await compressImageFileToBase64(file);
      setReceiptBase64(b64);
    } catch {
      setError('Could not process selected image.');
    }
    e.target.value = '';
  };

  const todayDateStr = toDateInputValue(Date.now());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (editing && !isAdmin) return;

    const trimmedAmount = amountText.trim();
    const parsedAmount = Number(trimmedAmount);
    const parsedSheep = sheepCountText.trim() ? parseInt(sheepCountText, 10) : 0;

    if (
      !isDeathCategory &&
      (!trimmedAmount || !Number.isFinite(parsedAmount) || parsedAmount <= 0)
    ) {
      setError(s.errorInvalidAmount);
      return;
    }

    const trimmedDate = dateValue.trim();
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmedDate);
    const isValidCalendarDate = (() => {
      if (!dateMatch) return false;
      const y = Number(dateMatch[1]);
      const m = Number(dateMatch[2]);
      const d = Number(dateMatch[3]);
      const probe = new Date(y, m - 1, d, 12, 0, 0, 0);
      return (
        probe.getFullYear() === y &&
        probe.getMonth() === m - 1 &&
        probe.getDate() === d
      );
    })();
    if (!isValidCalendarDate || trimmedDate > todayDateStr) {
      setError(s.errorFutureDate);
      return;
    }
    if (isLivestockCategory && (Number.isNaN(parsedSheep) || parsedSheep <= 0)) {
      setError(s.errorMissingSheepCount);
      return;
    }
    if (isShepherdCategory && !shepherdName.trim()) {
      setError(s.errorMissingShepherd);
      return;
    }
    if ((isLoanCategory || isSupplierCreditEntry) && !shepherdName.trim()) {
      setError(s.errorMissingParty);
      return;
    }

    const fallbackTitle =
      title.trim() ||
      (isShepherdCategory || isLoanCategory
        ? `${getCategoryLabel(category, s)} - ${shepherdName.trim()}`
        : isDeathCategory
          ? `${s.catLivestockDeath} (${parsedSheep} ${s.sheepUnit})`
          : '');

    if (!fallbackTitle) {
      setError(s.errorMissingTitle);
      return;
    }

    const draft: EntryDraft = {
      id: editing?.id,
      category,
      subCategory:
        category === EntryCategory.EXPENSE
          ? subCategory
          : category === EntryCategory.LAND_EXPENSE
            ? landSubCategory
            : '',
      amount: isDeathCategory ? 0 : parsedAmount,
      livestockCount: isLivestockCategory ? Math.max(0, parsedSheep) : 0,
      shepherdName: shepherdName.trim(),
      title: fallbackTitle,
      note: note.trim(),
      receiptBase64,
      entryDateMillis: fromDateInputValue(dateValue),
      paymentMethod:
        isDeathCategory || category === EntryCategory.SUPPLIER_PAYMENT
          ? PaymentMethod.CASH
          : paymentMethod,
      biometricMethod: isShepherdPayment ? biometricState.biometricMethod : 'NONE',
      biometricVerifiedAtMillis: isShepherdPayment
        ? biometricState.biometricVerifiedAtMillis
        : 0,
      biometricProofNote: isShepherdPayment ? biometricState.biometricProofNote : '',
      biometricPhotoBase64: isShepherdPayment ? biometricState.biometricPhotoBase64 : null,
    };

    setIsSaving(true);
    try {
      const ok = await saveEntry(draft);
      if (ok) onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing || !isAdmin || isSaving) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await deleteEntry(editing.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete entry.');
    } finally {
      setIsSaving(false);
    }
  };

  const receiptSrc = toImageSrc(receiptBase64);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] shadow-xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-[var(--outline)] bg-[var(--card)]">
          <h2 className="text-lg font-bold">
            {editing ? s.editEntryTitle : s.addEntryTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
            aria-label={s.closeAction}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.fieldCategory}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {allowedCategories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-semibold border transition cursor-pointer flex items-center justify-center text-center leading-snug ${
                      active
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                    }`}
                  >
                    {getCategoryLabel(cat, s)}
                  </button>
                );
              })}
            </div>
          </div>

          {category === EntryCategory.EXPENSE && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.fieldSubCategory}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.values(ExpenseSubCategory).map((sub) => {
                  const active = subCategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubCategory(sub)}
                      className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition cursor-pointer flex items-center justify-center text-center leading-snug ${
                        active
                          ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                      }`}
                    >
                      {getSubCategoryLabel(sub, s)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {category === EntryCategory.LAND_EXPENSE && (
            <div className="space-y-1.5">
              <label
                htmlFor="land-expense-subcategory"
                className="block text-xs font-semibold text-[var(--muted)]"
              >
                {s.fieldLandSubCategory}
              </label>
              <select
                id="land-expense-subcategory"
                value={landSubCategory}
                onChange={(e) =>
                  setLandSubCategory(
                    (parseLandExpenseSubCategory(e.target.value) ?? '') as
                      | LandExpenseSubCategory
                      | '',
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[var(--emerald)] cursor-pointer"
              >
                <option value="">{s.selectLandSubCategory}</option>
                {Object.values(LandExpenseSubCategory).map((sub) => (
                  <option key={sub} value={sub}>
                    {getLandSubCategoryLabel(sub, s)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isLivestockCategory && (
            <div className={`grid gap-2 ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {[
                { cat: EntryCategory.LIVESTOCK_BUY, label: s.buyOption },
                { cat: EntryCategory.LIVESTOCK_SELL, label: s.sellOption },
                ...(isAdmin
                  ? [{ cat: EntryCategory.LIVESTOCK_DEATH, label: s.deathOption }]
                  : []),
              ].map((opt) => (
                <button
                  key={opt.cat}
                  type="button"
                  onClick={() => setCategory(opt.cat)}
                  className={`min-h-[44px] px-2 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
                    category === opt.cat
                      ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] border-[var(--emerald)]'
                      : 'bg-[var(--surface)] border-[var(--outline)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {isShepherdCategory && (
            <div className={`grid gap-2 ${isAdmin ? 'grid-cols-3' : 'grid-cols-1'}`}>
              {[
                ...(isAdmin
                  ? [
                      { cat: EntryCategory.SHEPHERD_ADVANCE, label: s.advanceOption },
                      {
                        cat: EntryCategory.SHEPHERD_ADVANCE_RECOVERY,
                        label: s.recoverAdvanceAction,
                      },
                    ]
                  : []),
                { cat: EntryCategory.SHEPHERD_SALARY, label: s.salaryOption },
              ].map((opt) => (
                <button
                  key={opt.cat}
                  type="button"
                  onClick={() => setCategory(opt.cat)}
                  className={`min-h-[44px] px-2 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
                    category === opt.cat
                      ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] border-[var(--emerald)]'
                      : 'bg-[var(--surface)] border-[var(--outline)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {!isDeathCategory && category !== EntryCategory.SUPPLIER_PAYMENT && (
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.fieldPaymentMethod}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { val: PaymentMethod.CASH, label: s.methodCash },
                  { val: PaymentMethod.CREDIT, label: s.methodCredit },
                ].map((m) => (
                  <button
                    key={m.val}
                    type="button"
                    onClick={() => setPaymentMethod(m.val)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
                      paymentMethod === m.val
                        ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] border-[var(--outline)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isDeathCategory && (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  {s.fieldAmount}
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                  placeholder="0"
                />
              </div>
            )}

            {isLivestockCategory && (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  {s.fieldSheepCount}
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={sheepCountText}
                  onChange={(e) => setSheepCountText(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                  placeholder="1"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.fieldDate}
              </label>
              <input
                type="date"
                max={todayDateStr}
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              />
            </div>
          </div>

          {(isShepherdPayment || isLoanCategory || isSupplierCreditEntry) && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {isSupplierParty ? s.fieldSupplierName : isLoanCategory ? s.fieldPartyName : s.fieldShepherdName}
              </label>
              {isShepherdPayment && (shepherds.length > 0 || activeFarm.shepherds.length > 0) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Array.from(
                    new Set([
                      ...shepherds.map((sh) => sh.name.trim()).filter(Boolean),
                      ...activeFarm.shepherds.map((sh) => sh.trim()).filter(Boolean),
                    ]),
                  ).map((sh) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => {
                        setShepherdName(sh);
                        if (
                          category === EntryCategory.SHEPHERD_SALARY &&
                          (!amountText || amountText === '0')
                        ) {
                          const prof = shepherds.find(
                            (p) => p.name.trim().toLowerCase() === sh.toLowerCase(),
                          );
                          if (prof?.fixedSalary && prof.fixedSalary > 0) {
                            setAmountText(String(prof.fixedSalary));
                          }
                        }
                      }}
                      className={`min-h-[42px] px-3 py-1.5 rounded-xl text-sm font-semibold border cursor-pointer truncate text-center ${
                        shepherdName.trim() === sh
                          ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                          : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                      }`}
                    >
                      {sh}
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                maxLength={80}
                value={shepherdName}
                onChange={(e) => setShepherdName(e.target.value)}
                placeholder={isSupplierParty ? s.fieldSupplierName : isLoanCategory ? s.fieldPartyName : s.fieldShepherdName}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.fieldTitle}
            </label>
            <input
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={s.fieldTitle}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.fieldNote}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={s.fieldNote}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
          </div>

          {isShepherdPayment && (
            <ShepherdBiometricPanel
              s={s}
              shepherdName={shepherdName}
              amount={Number(amountText) || 0}
              paymentLabel={
                category === EntryCategory.EXPENSE
                  ? getSubCategoryLabel(subCategory, s)
                  : getCategoryLabel(category, s)
              }
              value={biometricState}
              onChange={setBiometricState}
            />
          )}

          <div className="space-y-2 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
            <p className="text-xs font-semibold text-[var(--muted)]">{s.attachBillPhoto}</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImagePick}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleImagePick}
            />
            <div
              className={`grid gap-2 ${receiptSrc ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span>{s.pickFromGallery}</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{s.takePhotoCamera}</span>
              </button>
              {receiptSrc && (
                <button
                  type="button"
                  onClick={() => setReceiptBase64(null)}
                  className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-sm font-semibold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>{s.removePhoto}</span>
                </button>
              )}
            </div>
            {receiptSrc && (
              <div className="pt-2">
                <img
                  src={receiptSrc}
                  alt={s.photoAttached}
                  className="max-h-40 rounded-xl border border-[var(--outline)] object-contain"
                />
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 font-medium">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
            {editing && isAdmin ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving}
                className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-500/40 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-500/10 cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{confirmDelete ? `${s.confirm} ${s.deleteEntry}` : s.deleteEntry}</span>
              </button>
            ) : (
              <span className="hidden sm:block" />
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
              >
                {s.cancel}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer hover:opacity-95 disabled:opacity-60"
              >
                {editing ? s.updateEntry : s.saveEntry}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ReceiptViewerDialog: React.FC<{
  receiptBase64: string;
  onClose: () => void;
}> = ({ receiptBase64, onClose }) => {
  const { s } = useFlock();
  const src = toImageSrc(receiptBase64);
  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-2xl w-full rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">{s.viewReceipt}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <img
          src={src}
          alt={s.viewReceipt}
          className="max-h-[75vh] w-full object-contain rounded-xl bg-black/20"
        />
      </div>
    </div>
  );
};
