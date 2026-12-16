import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import { AnimalDraft, useFlock } from '../context/FlockContext';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import {
  AnimalOrigin,
  AnimalRecord,
  AnimalSex,
  AnimalStage,
} from '../types/farm';
import {
  fromDateInputValue,
  getAnimalActiveCount,
  toDateInputValue,
} from '../utils/farmCalculations';

export const AnimalEditorDialog: React.FC<{
  editingAnimal?: AnimalRecord | null;
  initialPhotoBase64?: string | null;
  initialOrigin?: AnimalOrigin;
  onClose: () => void;
}> = ({ editingAnimal, initialPhotoBase64, initialOrigin, onClose }) => {
  const { s, isAdmin, saveAnimal, deleteAnimal } = useFlock();
  const editing = editingAnimal ?? null;

  const [origin, setOrigin] = useState<AnimalOrigin>(
    editing?.origin ?? initialOrigin ?? 'BORN',
  );
  const [sex, setSex] = useState<AnimalSex>(editing?.sex ?? 'FEMALE');
  const [stage, setStage] = useState<AnimalStage>(
    editing?.stage ?? (initialOrigin === 'BOUGHT' ? 'ADULT' : 'LAMB'),
  );
  const [countText, setCountText] = useState(
    editing ? String(Math.max(1, editing.count)) : '1',
  );
  const [tagNumber, setTagNumber] = useState(editing?.tagNumber ?? '');
  const [name, setName] = useState(editing?.name ?? '');
  const [motherTag, setMotherTag] = useState(editing?.motherTag ?? '');
  const [breedOrColor, setBreedOrColor] = useState(editing?.breedOrColor ?? '');
  const [purchasePriceText, setPurchasePriceText] = useState(
    editing && editing.purchasePrice > 0 ? String(editing.purchasePrice) : '',
  );
  const [dateValue, setDateValue] = useState(
    toDateInputValue(editing?.eventDateMillis ?? Date.now()),
  );
  const [note, setNote] = useState(editing?.note ?? '');
  const [photoBase64, setPhotoBase64] = useState<string | null>(
    editing?.photoBase64 ?? initialPhotoBase64 ?? null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await compressImageFileToBase64(file);
      setPhotoBase64(b64);
      setError(null);
    } catch {
      setError('Could not process image.');
    }
    e.target.value = '';
  };

  const todayDateStr = toDateInputValue(Date.now());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (editing && !isAdmin) return;

    const parsedCount = parseInt(countText.trim(), 10);
    if (Number.isNaN(parsedCount) || parsedCount <= 0) {
      setError(s.errorMissingSheepCount);
      return;
    }

    const trimmedDate = dateValue.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate) || trimmedDate > todayDateStr) {
      setError(s.errorFutureDate);
      return;
    }

    const parsedPrice = purchasePriceText.trim() ? Number(purchasePriceText.trim()) : 0;
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError(s.errorInvalidAmount);
      return;
    }

    const draft: AnimalDraft = {
      id: editing?.id,
      tagNumber,
      name,
      sex,
      stage,
      origin,
      count: parsedCount,
      motherTag,
      breedOrColor,
      purchasePrice: origin === 'BOUGHT' ? parsedPrice : 0,
      eventDateMillis: fromDateInputValue(trimmedDate),
      photoBase64,
      note,
    };

    setIsSaving(true);
    try {
      const ok = await saveAnimal(draft);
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
    try {
      await deleteAnimal(editing.id);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const photoSrc = toImageSrc(photoBase64);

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
            {editing ? s.editAnimalTitle : s.addAnimalAction}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label={s.closeAction}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          {/* Origin */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.animalOriginLabel}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { val: 'BORN', label: s.originBornLabel },
                  { val: 'BOUGHT', label: s.originBoughtLabel },
                  { val: 'OPENING', label: s.originOpeningLabel },
                ] as { val: AnimalOrigin; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setOrigin(opt.val);
                    if (!editing && opt.val === 'BORN') setStage('LAMB');
                    if (!editing && opt.val !== 'BORN') setStage('ADULT');
                  }}
                  className={`min-h-[44px] px-2 py-2 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    origin === opt.val
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sex & Stage */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.animalSexLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { val: 'MALE', label: s.sexMaleLabel },
                    { val: 'FEMALE', label: s.sexFemaleLabel },
                  ] as { val: AnimalSex; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setSex(opt.val)}
                    className={`min-h-[44px] px-2 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
                      sex === opt.val
                        ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] border-[var(--outline)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.animalStageLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { val: 'LAMB', label: s.stageLambLabel },
                    { val: 'ADULT', label: s.stageAdultLabel },
                  ] as { val: AnimalStage; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setStage(opt.val)}
                    className={`min-h-[44px] px-2 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
                      stage === opt.val
                        ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                        : 'bg-[var(--surface)] border-[var(--outline)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Count + Tag + Name */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.animalCountLabel}
              </label>
              <input
                type="number"
                min="1"
                max="10000"
                step="1"
                value={countText}
                onChange={(e) => setCountText(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.animalTagLabel}
              </label>
              <input
                type="text"
                maxLength={40}
                value={tagNumber}
                onChange={(e) => setTagNumber(e.target.value)}
                placeholder={s.animalTagHint}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>

            <div className="col-span-2 sm:col-span-1 space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.animalDateLabel}
              </label>
              <input
                type="date"
                max={todayDateStr}
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.animalNameLabel}
            </label>
            <input
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={s.animalNameHint}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.motherTagLabel}
              </label>
              <input
                type="text"
                maxLength={60}
                value={motherTag}
                onChange={(e) => setMotherTag(e.target.value)}
                placeholder={s.motherTagHint}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.breedColorLabel}
              </label>
              <input
                type="text"
                maxLength={60}
                value={breedOrColor}
                onChange={(e) => setBreedOrColor(e.target.value)}
                placeholder={s.breedColorHint}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          {origin === 'BOUGHT' && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.purchasePriceOptionalLabel}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={purchasePriceText}
                onChange={(e) => setPurchasePriceText(e.target.value)}
                placeholder="0"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
              />
            </div>
          )}

          {/* Photo Camera & Gallery */}
          <div className="space-y-2 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.animalPhotoHeading}
            </label>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImagePick}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
            <div className={`grid ${photoSrc ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'} gap-2`}>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer hover:opacity-95"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{s.cameraButtonAction}</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <ImagePlus className="w-4 h-4 text-[var(--muted)] shrink-0" />
                <span>{s.pickFromGallery}</span>
              </button>
              {photoSrc && (
                <button
                  type="button"
                  onClick={() => setPhotoBase64(null)}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-sm font-semibold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>{s.removePhoto}</span>
                </button>
              )}
            </div>
            {photoSrc && (
              <div className="pt-1">
                <img
                  src={photoSrc}
                  alt={name || s.animalPhotoHeading}
                  className="w-full max-h-52 object-cover rounded-xl border border-[var(--outline)]"
                />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.fieldNote}
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="space-y-2.5 pt-2">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
              >
                {s.cancel}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {editing ? s.updateEntry : s.saveEntry}
              </button>
            </div>
            {editing && isAdmin && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 text-sm font-semibold cursor-pointer"
              >
                {confirmDelete ? `${s.confirm}: ${s.deleteEntry}` : s.deleteEntry}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export const AnimalOutcomeDialog: React.FC<{
  animal: AnimalRecord;
  mode: 'SOLD' | 'DEAD';
  onClose: () => void;
}> = ({ animal, mode, onClose }) => {
  const { s, isAdmin, recordAnimalOutcome } = useFlock();
  const maxActive = Math.max(1, getAnimalActiveCount(animal));
  const [qtyText, setQtyText] = useState('1');
  const [salePriceText, setSalePriceText] = useState('');
  const [dateValue, setDateValue] = useState(toDateInputValue(Date.now()));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const todayDateStr = toDateInputValue(Date.now());

  if (!isAdmin) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedQty = parseInt(qtyText.trim(), 10);
    if (Number.isNaN(parsedQty) || parsedQty <= 0 || parsedQty > maxActive) {
      setError(s.errorMissingSheepCount);
      return;
    }
    const parsedSalePrice =
      mode === 'SOLD' && salePriceText.trim() ? Number(salePriceText.trim()) : 0;
    if (!Number.isFinite(parsedSalePrice) || parsedSalePrice < 0) {
      setError(s.errorInvalidAmount);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || dateValue > todayDateStr) {
      setError(s.errorFutureDate);
      return;
    }

    setIsSaving(true);
    try {
      await recordAnimalOutcome(
        animal.id,
        mode,
        parsedQty,
        parsedSalePrice,
        fromDateInputValue(dateValue),
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--outline)]">
          <h3 className="text-base font-bold">
            {mode === 'SOLD' ? s.markSoldAction : s.markDeadAction} — {animal.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
            aria-label={s.closeAction}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.outcomeCountLabel} (1–{maxActive})
              </label>
              <input
                type="number"
                min="1"
                max={maxActive}
                step="1"
                value={qtyText}
                onChange={(e) => setQtyText(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.fieldDate}
              </label>
              <input
                type="date"
                max={todayDateStr}
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
              />
            </div>
          </div>

          {mode === 'SOLD' && (
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.salePriceOptionalLabel}
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={salePriceText}
                onChange={(e) => setSalePriceText(e.target.value)}
                placeholder="0"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums"
              />
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
            >
              {s.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`min-h-[44px] px-5 py-2 rounded-xl text-white text-sm font-semibold cursor-pointer disabled:opacity-60 ${
                mode === 'SOLD' ? 'bg-[#237A3F]' : 'bg-[#C04235]'
              }`}
            >
              {s.confirmOutcomeAction}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
