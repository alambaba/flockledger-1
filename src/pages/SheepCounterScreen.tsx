import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  Check,
  ClipboardList,
  Download,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import { AnimalSex, AnimalStage, SheepMarker } from '../types/farm';
import {
  formatDateShort,
  formatDateTime,
  getAnimalActiveCount,
} from '../utils/farmCalculations';

export const SheepCounterScreen: React.FC = () => {
  const {
    s,
    summary,
    activeFarm,
    isAdmin,
    animals,
    sheepCounts,
    saveSheepCountRecord,
    downloadSheepCountText,
    saveAnimal,
    deleteAnimal,
    updateOpeningFlockCount,
    setActiveRoute,
  } = useFlock();

  const [counted, setCounted] = useState(0);
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [markers, setMarkers] = useState<SheepMarker[]>([]);

  const [addCountInput, setAddCountInput] = useState('1');
  const [addSex, setAddSex] = useState<AnimalSex>('FEMALE');
  const [addStage, setAddStage] = useState<AnimalStage>('LAMB');
  const [addNote, setAddNote] = useState('');
  const [isSavingAdd, setIsSavingAdd] = useState(false);

  const [openingInput, setOpeningInput] = useState(String(activeFarm.initialFlockCount));
  const [isSavingOpening, setIsSavingOpening] = useState(false);

  useEffect(() => {
    setOpeningInput(String(activeFarm.initialFlockCount));
  }, [activeFarm.initialFlockCount]);

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const bornAnimals = useMemo(
    () => animals.filter((a) => a.origin === 'BORN'),
    [animals],
  );

  const breakdownText = s.counterFlockBreakdown
    .replace('{o}', String(summary.openingFlockCount))
    .replace('{b}', String(summary.livestockBoughtCount))
    .replace('{n}', String(summary.bornFlockCount))
    .replace('{s}', String(summary.livestockSoldCount))
    .replace('{d}', String(summary.livestockDeathCount));

  const variance = counted - summary.currentFlockCount;
  const varianceColor =
    variance === 0
      ? 'text-emerald-700 dark:text-emerald-400'
      : variance > 0
        ? 'text-[#0E7466] dark:text-teal-300'
        : 'text-red-600 dark:text-red-400';

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await compressImageFileToBase64(file);
    setPhotoDataUrl(toImageSrc(base64));
    setMarkers([]);
    e.target.value = '';
  };

  const handlePhotoClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
    setMarkers((prev) => [
      ...prev,
      {
        id: prev.length + 1,
        xPercent: Math.min(98, Math.max(2, xPercent)),
        yPercent: Math.min(98, Math.max(2, yPercent)),
      },
    ]);
    setCounted((c) => c + 1);
  };

  const handleUndoMarker = () => {
    if (markers.length === 0) return;
    setMarkers((prev) => prev.slice(0, -1));
    setCounted((c) => Math.max(0, c - 1));
  };

  const handleClearMarkers = () => {
    setCounted((c) => Math.max(0, c - markers.length));
    setMarkers([]);
  };

  const handleSave = () => {
    saveSheepCountRecord({
      countedSheep: counted,
      note,
      photoDataUrl,
      markers,
    });
    setNote('');
  };

  const handleAddBornSheep = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Math.round(parseInt(addCountInput || '0', 10) || 0));
    if (qty <= 0 || isSavingAdd) return;
    setIsSavingAdd(true);
    try {
      const ok = await saveAnimal({
        tagNumber: '',
        name: '',
        sex: addSex,
        stage: addStage,
        origin: 'BORN',
        count: qty,
        motherTag: '',
        breedOrColor: '',
        purchasePrice: 0,
        eventDateMillis: Date.now(),
        photoBase64: null,
        note: addNote.trim(),
      });
      if (ok) {
        setAddCountInput('1');
        setAddNote('');
      }
    } finally {
      setIsSavingAdd(false);
    }
  };

  const handleSaveOpening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isSavingOpening) return;
    const nextOpening = Math.max(0, Math.round(parseInt(openingInput || '0', 10) || 0));
    setIsSavingOpening(true);
    try {
      await updateOpeningFlockCount(nextOpening);
    } finally {
      setIsSavingOpening(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">{s.counterPageTitle}</h2>

      {/* Live Counter & Book Flock Comparison */}
      <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="text-center sm:text-start">
            <p className="text-xs text-[var(--muted)]">{s.counterCountLabel}</p>
            <p className="text-4xl font-extrabold tabular-nums text-[var(--emerald)]">
              {counted}
            </p>
          </div>

          <div className="text-center space-y-1">
            <p className="text-xs text-[var(--muted)]">{s.counterExpectedFlock}</p>
            <p className="text-2xl font-bold tabular-nums">{summary.currentFlockCount}</p>
            <p className="text-[11px] text-[var(--muted)] tabular-nums leading-snug">
              {breakdownText}
            </p>
          </div>

          <div className="text-center sm:text-end">
            <p className="text-xs text-[var(--muted)]">{s.counterVarianceLabel}</p>
            <p className={`text-xl font-bold tabular-nums ${varianceColor}`}>
              {variance === 0
                ? s.counterMatchedLabel
                : variance > 0
                  ? `+${variance}`
                  : String(variance)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setCounted((c) => Math.max(0, c - 1))}
            className="px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-bold tabular-nums cursor-pointer hover:bg-[var(--card-hi)]"
          >
            -1
          </button>
          <button
            type="button"
            onClick={() => setCounted((c) => c + 1)}
            className="px-6 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold tabular-nums cursor-pointer hover:opacity-95"
          >
            +1
          </button>
          <button
            type="button"
            onClick={() => setCounted((c) => c + 5)}
            className="px-5 py-2.5 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-bold tabular-nums cursor-pointer"
          >
            +5
          </button>
          <button
            type="button"
            onClick={() => setCounted((c) => c + 10)}
            className="px-5 py-2.5 rounded-xl bg-[var(--amber-container)] text-[var(--on-amber-container)] text-sm font-bold tabular-nums cursor-pointer"
          >
            +10
          </button>
          {summary.currentFlockCount > 0 && counted !== summary.currentFlockCount && (
            <button
              type="button"
              onClick={() => setCounted(summary.currentFlockCount)}
              className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl border border-[var(--emerald)]/40 bg-[var(--emerald-container)]/50 text-[var(--on-emerald-container)] text-xs font-semibold tabular-nums cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {s.counterMatchBookBtn} ({summary.currentFlockCount})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setCounted(0);
              setMarkers([]);
            }}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {s.counterResetBtn}
          </button>
        </div>
      </div>

      {/* Update Book Flock Count (Add Born/Extra Sheep, Edit Opening, or Delete/Reduce) */}
      <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold">{s.counterUpdateFlockTitle}</h3>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            {s.counterUpdateFlockHint}
          </p>
        </div>

        {/* Add Born / Extra Sheep (available on both Admin & User Side) */}
        <form
          onSubmit={handleAddBornSheep}
          className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-3"
        >
          <p className="text-xs font-bold text-[var(--ink)]">{s.counterAddBornHeading}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[var(--muted)]">
                {s.animalCountLabel}
              </label>
              <input
                type="number"
                min={1}
                max={10000}
                value={addCountInput}
                onChange={(e) => setAddCountInput(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-bold tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[var(--muted)]">
                {s.animalSexLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddSex('FEMALE')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    addSex === 'FEMALE'
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--card)] border-[var(--outline)]'
                  }`}
                >
                  {s.sexFemaleLabel.split(' ')[0]}
                </button>
                <button
                  type="button"
                  onClick={() => setAddSex('MALE')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    addSex === 'MALE'
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--card)] border-[var(--outline)]'
                  }`}
                >
                  {s.sexMaleLabel.split(' ')[0]}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[var(--muted)]">
                {s.animalStageLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddStage('LAMB')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    addStage === 'LAMB'
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--card)] border-[var(--outline)]'
                  }`}
                >
                  {s.stageLambLabel.split(' ')[0]}
                </button>
                <button
                  type="button"
                  onClick={() => setAddStage('ADULT')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    addStage === 'ADULT'
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--card)] border-[var(--outline)]'
                  }`}
                >
                  {s.stageAdultLabel.split(' ')[0]}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={addNote}
              onChange={(e) => setAddNote(e.target.value)}
              maxLength={120}
              placeholder={s.counterNoteHint}
              className="min-w-0 flex-1 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs"
            />
            <button
              type="submit"
              disabled={isSavingAdd}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{s.counterAddBornAction}</span>
            </button>
          </div>
        </form>

        {/* Admin Opening Flock Direct Editor or Caretaker Guidance */}
        {isAdmin ? (
          <form
            onSubmit={handleSaveOpening}
            className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          >
            <div className="space-y-0.5">
              <p className="text-xs font-bold">{s.counterOpeningFlockTitle}</p>
              <p className="text-[11px] text-[var(--muted)]">{s.initialFlockLabel}</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100000}
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                className="w-28 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-bold tabular-nums"
              />
              <button
                type="submit"
                disabled={isSavingOpening}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{s.counterSaveOpeningAction}</span>
              </button>
            </div>
          </form>
        ) : (
          <p className="text-[11px] text-[var(--muted)] leading-relaxed px-1">
            {s.counterAdminOpeningHint}
          </p>
        )}

        {/* Recent Farm Births / Additions (Admin can delete directly; both roles can manage in Animal Register) */}
        {bornAnimals.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-[var(--muted)]">
              {s.counterBornBatchesTitle} ({summary.bornFlockCount} {s.sheepUnit})
            </p>
            <div className="space-y-1.5">
              {bornAnimals.slice(0, 5).map((item) => {
                const activeCount = getAnimalActiveCount(item);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        +{activeCount} {s.sheepUnit} · {item.name}
                      </p>
                      <p className="text-[11px] text-[var(--muted)] truncate">
                        {formatDateShort(item.eventDateMillis)}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void deleteAnimal(item.id)}
                        title={s.deleteEntry}
                        className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Navigation to Animal Register & Trade Ledger for Full Edit / Sold / Death / Delete */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveRoute('animals')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <ClipboardList className="w-4 h-4 text-[var(--emerald)] shrink-0" />
            <span className="truncate">{s.counterManageAnimalsBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('trade')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <ArrowLeftRight className="w-4 h-4 text-[var(--emerald)] shrink-0" />
            <span className="truncate">{s.counterOpenTradeBtn}</span>
          </button>
        </div>
      </div>

      {/* Flock Photo Marker Tool */}
      <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[var(--muted)]">{s.counterTapPhotoHint}</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoPick}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handlePhotoPick}
            />
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              {s.pickFromGallery}
            </button>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              {s.counterCameraBtn}
            </button>
          </div>
        </div>

        {photoDataUrl && (
          <div className="space-y-2">
            <div
              onClick={handlePhotoClick}
              className="relative w-full overflow-hidden rounded-2xl border border-[var(--outline)] cursor-crosshair select-none"
            >
              <img
                src={photoDataUrl}
                alt={s.counterPhotoAttachedLabel}
                className="w-full max-h-[420px] object-contain bg-black/20 block"
              />
              {markers.map((m) => (
                <span
                  key={m.id}
                  style={{ left: `${m.xPercent}%`, top: `${m.yPercent}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[var(--emerald)] text-[var(--on-emerald)] border-2 border-white text-[11px] font-bold flex items-center justify-center shadow pointer-events-none tabular-nums"
                >
                  {m.id}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUndoMarker}
                disabled={markers.length === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {s.counterUndoMarker}
              </button>
              <button
                type="button"
                onClick={handleClearMarkers}
                disabled={markers.length === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {s.counterClearMarkers}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={s.counterNoteHint}
            className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
          />
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {s.counterSaveToFileBtn}
          </button>
        </div>
      </div>

      {/* Saved Count History */}
      <div className="space-y-2.5">
        <h3 className="text-base font-bold">{s.counterHistoryHeading}</h3>
        {sheepCounts.length === 0 ? (
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-5 text-center text-xs text-[var(--muted)]">
            {s.counterNoHistoryYet}
          </div>
        ) : (
          sheepCounts.map((rec) => (
            <div
              key={rec.id}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-sm font-bold tabular-nums">
                  {rec.countedSheep} {s.sheepUnit} · {s.counterExpectedFlock}:{' '}
                  {rec.expectedFlock} ({rec.variance >= 0 ? `+${rec.variance}` : rec.variance})
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {formatDateTime(rec.timestampMillis)}
                  {rec.note ? ` · ${rec.note}` : ''}
                  {rec.photoDataUrl ? ` · ${s.counterPhotoAttachedLabel}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadSheepCountText(rec)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <Download className="w-3.5 h-3.5" />
                {s.counterShareFileAction}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
