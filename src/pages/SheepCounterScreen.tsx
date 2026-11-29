import React, { useRef, useState } from 'react';
import {
  Camera,
  Download,
  ImagePlus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import { SheepMarker } from '../types/farm';
import { formatDateTime } from '../utils/farmCalculations';

export const SheepCounterScreen: React.FC = () => {
  const { s, summary, sheepCounts, saveSheepCountRecord, downloadSheepCountText } =
    useFlock();

  const [counted, setCounted] = useState(0);
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [markers, setMarkers] = useState<SheepMarker[]>([]);

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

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

          <div className="text-center">
            <p className="text-xs text-[var(--muted)]">{s.counterExpectedFlock}</p>
            <p className="text-2xl font-bold tabular-nums">{summary.currentFlockCount}</p>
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
