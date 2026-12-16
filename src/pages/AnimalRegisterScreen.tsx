import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Search,
  Skull,
  Tag,
} from 'lucide-react';
import {
  AnimalEditorDialog,
  AnimalOutcomeDialog,
} from '../components/AnimalRegisterModal';
import { useFlock } from '../context/FlockContext';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import { AnimalOrigin, AnimalRecord, AnimalStatus } from '../types/farm';
import {
  formatDateShort,
  formatPKR,
  getAnimalActiveCount,
} from '../utils/farmCalculations';

type CategoryFilter = 'ALL' | 'ADULT_RAM' | 'ADULT_EWE' | 'MALE_LAMB' | 'FEMALE_LAMB';

export const AnimalRegisterScreen: React.FC<{
  onViewPhoto: (base64: string) => void;
  embedded?: boolean;
}> = ({ onViewPhoto, embedded = false }) => {
  const {
    s,
    isAdmin,
    animals,
    animalSummary,
    summary,
    promoteAnimalToAdult,
    importLedgerTradeToAnimals,
  } = useFlock();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AnimalStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [originFilter, setOriginFilter] = useState<'ALL' | AnimalOrigin>('ALL');

  const [editorState, setEditorState] = useState<{
    editingAnimal?: AnimalRecord | null;
    initialPhotoBase64?: string | null;
    initialOrigin?: AnimalOrigin;
  } | null>(null);
  const [outcomeState, setOutcomeState] = useState<{
    animal: AnimalRecord;
    mode: 'SOLD' | 'DEAD';
  } | null>(null);

  const quickCameraRef = useRef<HTMLInputElement>(null);

  const handleQuickCameraCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await compressImageFileToBase64(file);
      setEditorState({
        editingAnimal: null,
        initialPhotoBase64: b64,
        initialOrigin: 'BORN',
      });
    } catch {
      // ignore invalid image
    }
    e.target.value = '';
  };

  const filteredAnimals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return animals.filter((animal) => {
      const active = getAnimalActiveCount(animal);
      if (statusFilter === 'ACTIVE' && active <= 0) return false;
      if (statusFilter === 'SOLD' && animal.soldCount <= 0) return false;
      if (statusFilter === 'DEAD' && animal.deadCount <= 0) return false;

      if (originFilter !== 'ALL' && animal.origin !== originFilter) return false;

      if (categoryFilter === 'ADULT_RAM' && !(animal.stage === 'ADULT' && animal.sex === 'MALE')) {
        return false;
      }
      if (categoryFilter === 'ADULT_EWE' && !(animal.stage === 'ADULT' && animal.sex === 'FEMALE')) {
        return false;
      }
      if (categoryFilter === 'MALE_LAMB' && !(animal.stage === 'LAMB' && animal.sex === 'MALE')) {
        return false;
      }
      if (categoryFilter === 'FEMALE_LAMB' && !(animal.stage === 'LAMB' && animal.sex === 'FEMALE')) {
        return false;
      }

      if (!q) return true;
      return (
        animal.name.toLowerCase().includes(q) ||
        animal.tagNumber.toLowerCase().includes(q) ||
        animal.motherTag.toLowerCase().includes(q) ||
        animal.breedOrColor.toLowerCase().includes(q) ||
        animal.note.toLowerCase().includes(q)
      );
    });
  }, [animals, search, statusFilter, originFilter, categoryFilter]);

  const originLabel = (origin: AnimalOrigin) =>
    origin === 'BOUGHT'
      ? s.originBoughtLabel
      : origin === 'BORN'
        ? s.originBornLabel
        : s.originOpeningLabel;

  const categoryText = (animal: AnimalRecord) =>
    animal.stage === 'ADULT'
      ? animal.sex === 'MALE'
        ? s.adultRamsLabel
        : s.adultEwesLabel
      : animal.sex === 'MALE'
        ? s.maleLambsLabel
        : s.femaleLambsLabel;

  return (
    <div className="space-y-4">
      <input
        ref={quickCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleQuickCameraCapture}
        className="hidden"
      />

      {/* Header + Primary Actions including Dedicated Camera Button */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="min-w-0">
          {!embedded && <h2 className="text-xl font-bold">{s.animalRegisterTitle}</h2>}
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            {s.animalRegisterSubtitle}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => quickCameraRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2 rounded-xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer hover:opacity-90"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>{s.cameraButtonAction}</span>
          </button>
          <button
            type="button"
            onClick={() => setEditorState({ editingAnimal: null, initialOrigin: 'BORN' })}
            className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer hover:opacity-95"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{s.addAnimalAction}</span>
          </button>
        </div>
      </div>

      {/* Optional Import prompt when Register is empty & Trade Ledger already has bought/opening sheep */}
      {isAdmin && animals.length === 0 && (summary.openingFlockCount > 0 || summary.livestockBoughtCount > 0) && (
        <div className="rounded-2xl border border-[var(--emerald)]/40 bg-[var(--emerald-container)]/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs sm:text-sm font-semibold text-[var(--on-emerald-container)]">
            {s.tradeSummaryCompareHint}: {summary.currentFlockCount} {s.sheepUnit}
          </p>
          <button
            type="button"
            onClick={() => void importLedgerTradeToAnimals()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{s.importFromTradeAction}</span>
          </button>
        </div>
      )}

      {/* Complete Flock & Lifecycle Totals Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs text-[var(--muted)] truncate">{s.activeHerdLabel}</p>
          <p className="text-lg sm:text-xl font-bold tabular-nums">
            {animalSummary.totalActiveCount} {s.sheepUnit}
          </p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums">
            {s.activeMalesLabel}: {animalSummary.activeTotalMales} · {s.activeFemalesLabel}:{' '}
            {animalSummary.activeTotalFemales}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs text-[var(--muted)] truncate">{s.boughtAnimalsLabel}</p>
          <p className="text-lg sm:text-xl font-bold tabular-nums text-[#0E7466]">
            {animalSummary.totalBoughtRegistered} {s.sheepUnit}
          </p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums truncate">
            {animalSummary.totalBoughtPurchaseValue > 0
              ? formatPKR(animalSummary.totalBoughtPurchaseValue, s.currencyPrefix)
              : `${s.originOpeningLabel}: ${animalSummary.totalOpeningRegistered}`}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs text-[var(--muted)] truncate">{s.bornTotalLabel}</p>
          <p className="text-lg sm:text-xl font-bold tabular-nums text-[#237A3F]">
            +{animalSummary.totalBornCount} {s.sheepUnit}
          </p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums">
            {s.bornMalesLabel}: {animalSummary.totalBornMales} · {s.bornFemalesLabel}:{' '}
            {animalSummary.totalBornFemales}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1">
          <p className="text-xs text-[var(--muted)] truncate">
            {s.soldAnimalsLabel} / {s.diedAnimalsLabel}
          </p>
          <p className="text-lg sm:text-xl font-bold tabular-nums">
            <span className="text-[#237A3F]">{animalSummary.totalSoldCount}</span>
            {' · '}
            <span className="text-[#C04235]">{animalSummary.totalDeadCount}</span>
          </p>
          <p className="text-[11px] text-[var(--muted)] tabular-nums truncate">
            {animalSummary.totalSoldRevenue > 0
              ? formatPKR(animalSummary.totalSoldRevenue, s.currencyPrefix)
              : `${s.tradeSummaryCompareHint}: ${summary.currentFlockCount}`}
          </p>
        </div>
      </div>

      {/* Stage & Sex Breakdown Row: Adult Rams, Adult Ewes, Young Lambs (Male & Female) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3">
          <p className="text-xs text-[var(--muted)] truncate">{s.adultRamsLabel}</p>
          <p className="text-base sm:text-lg font-bold tabular-nums">
            {animalSummary.activeAdultRams} {s.sheepUnit}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3">
          <p className="text-xs text-[var(--muted)] truncate">{s.adultEwesLabel}</p>
          <p className="text-base sm:text-lg font-bold tabular-nums">
            {animalSummary.activeAdultEwes} {s.sheepUnit}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3">
          <p className="text-xs text-[var(--muted)] truncate">{s.totalLambsLabel}</p>
          <p className="text-base sm:text-lg font-bold tabular-nums">
            {animalSummary.activeTotalLambs} {s.sheepUnit}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3">
          <p className="text-xs text-[var(--muted)] truncate">
            {s.maleLambsLabel} / {s.femaleLambsLabel}
          </p>
          <p className="text-base sm:text-lg font-bold tabular-nums">
            {animalSummary.activeMaleLambs} · {animalSummary.activeFemaleLambs}
          </p>
        </div>
      </div>

      {/* Search + Interactive Filter Controls */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute top-3.5 start-3.5 text-[var(--muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={s.animalSearchPlaceholder}
            className="w-full min-h-[44px] ps-10 pe-4 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { val: 'ALL', label: s.animalFilterAll },
              { val: 'ACTIVE', label: s.animalStatusActive },
              { val: 'SOLD', label: s.animalStatusSold },
              { val: 'DEAD', label: s.animalStatusDead },
            ] as { val: 'ALL' | AnimalStatus; label: string }[]
          ).map((tab) => (
            <button
              key={tab.val}
              type="button"
              onClick={() => setStatusFilter(tab.val)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
                statusFilter === tab.val
                  ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                  : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(
            [
              { val: 'ALL', label: s.animalFilterAll },
              { val: 'ADULT_RAM', label: s.adultRamsLabel },
              { val: 'ADULT_EWE', label: s.adultEwesLabel },
              { val: 'MALE_LAMB', label: s.maleLambsLabel },
              { val: 'FEMALE_LAMB', label: s.femaleLambsLabel },
            ] as { val: CategoryFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.val}
              type="button"
              onClick={() => setCategoryFilter(tab.val)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
                tab.val === 'ALL' ? 'col-span-2 sm:col-span-1' : ''
              } ${
                categoryFilter === tab.val
                  ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] border-[var(--emerald)]'
                  : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { val: 'ALL', label: s.animalFilterAll },
              { val: 'BORN', label: s.originBornLabel },
              { val: 'BOUGHT', label: s.originBoughtLabel },
              { val: 'OPENING', label: s.originOpeningLabel },
            ] as { val: 'ALL' | AnimalOrigin; label: string }[]
          ).map((tab) => (
            <button
              key={tab.val}
              type="button"
              onClick={() => setOriginFilter(tab.val)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer flex items-center justify-center text-center ${
                originFilter === tab.val
                  ? 'bg-[var(--amber)] text-white border-[var(--amber)]'
                  : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Animal Records List */}
      {filteredAnimals.length === 0 ? (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-6 text-center space-y-2">
          <p className="text-sm font-bold">{s.animalEmptyTitle}</p>
          <p className="text-xs text-[var(--muted)]">{s.animalEmptyBody}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAnimals.map((animal) => {
            const activeCount = getAnimalActiveCount(animal);
            const photoSrc = toImageSrc(animal.photoBase64);

            return (
              <div
                key={animal.id}
                className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  {/* Photo thumbnail or quick camera trigger */}
                  {photoSrc && animal.photoBase64 ? (
                    <button
                      type="button"
                      onClick={() => onViewPhoto(animal.photoBase64!)}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-[var(--outline)] shrink-0 cursor-pointer hover:opacity-90"
                      aria-label={animal.name}
                    >
                      <img
                        src={photoSrc}
                        alt={animal.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : isAdmin ? (
                    <button
                      type="button"
                      onClick={() => setEditorState({ editingAnimal: animal })}
                      title={s.cameraButtonAction}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-dashed border-[var(--outline)] bg-[var(--surface)] flex flex-col items-center justify-center gap-1 text-[var(--muted)] shrink-0 cursor-pointer hover:bg-[var(--card-hi)]"
                    >
                      <Camera className="w-5 h-5" />
                      <span className="text-[10px] font-semibold leading-tight px-1 truncate max-w-full">
                        {s.takePhotoCamera}
                      </span>
                    </button>
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-dashed border-[var(--outline)] bg-[var(--surface)] flex flex-col items-center justify-center gap-1 text-[var(--muted)] shrink-0 opacity-60">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold truncate">
                          {animal.name}
                          {animal.tagNumber ? ` · #${animal.tagNumber}` : ''}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-bold shrink-0">
                        {activeCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#237A3F] dark:text-emerald-400 tabular-nums">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {activeCount} / {animal.count} {s.sheepUnit}
                          </span>
                        ) : animal.soldCount >= animal.deadCount && animal.soldCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#0E7466] dark:text-teal-300">
                            <Tag className="w-3.5 h-3.5" />
                            {s.animalStatusSold} ({animal.soldCount})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#C04235] dark:text-red-400">
                            <Skull className="w-3.5 h-3.5" />
                            {s.animalStatusDead} ({animal.deadCount})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Unboxed inline metadata separated by · */}
                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                      {categoryText(animal)} · {originLabel(animal.origin)} ·{' '}
                      {formatDateShort(animal.eventDateMillis)}
                      {animal.motherTag ? ` · ${s.motherTagLabel}: ${animal.motherTag}` : ''}
                      {animal.breedOrColor ? ` · ${animal.breedOrColor}` : ''}
                    </p>

                    {(animal.purchasePrice > 0 ||
                      animal.salePrice > 0 ||
                      animal.soldCount > 0 ||
                      animal.deadCount > 0) && (
                      <p className="text-[11px] text-[var(--muted)] tabular-nums">
                        {animal.purchasePrice > 0 &&
                          `${s.originBoughtLabel}: ${formatPKR(animal.purchasePrice, s.currencyPrefix)}`}
                        {animal.soldCount > 0 &&
                          `${animal.purchasePrice > 0 ? ' · ' : ''}${s.soldAnimalsLabel}: ${animal.soldCount}${
                            animal.salePrice > 0
                              ? ` (${formatPKR(animal.salePrice, s.currencyPrefix)})`
                              : ''
                          }`}
                        {animal.deadCount > 0 &&
                          `${animal.purchasePrice > 0 || animal.soldCount > 0 ? ' · ' : ''}${s.diedAnimalsLabel}: ${animal.deadCount}`}
                      </p>
                    )}

                    {animal.note && (
                      <p className="text-xs text-[var(--ink)]/85 break-words">{animal.note}</p>
                    )}
                  </div>
                </div>

                {/* Action buttons (Admin only — Users can view and add new records only) */}
                {isAdmin && (
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-2 border-t border-[var(--outline)]/60">
                    {activeCount > 0 && animal.stage === 'LAMB' && (
                      <button
                        type="button"
                        onClick={() => void promoteAnimalToAdult(animal.id)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer"
                      >
                        <ArrowUpRight className="w-4 h-4 shrink-0" />
                        <span>{s.promoteToAdultAction}</span>
                      </button>
                    )}

                    {activeCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setOutcomeState({ animal, mode: 'SOLD' })}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-[#237A3F] text-white text-sm font-semibold cursor-pointer"
                        >
                          <Tag className="w-4 h-4 shrink-0" />
                          <span>{s.markSoldAction}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOutcomeState({ animal, mode: 'DEAD' })}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-[#C04235] text-white text-sm font-semibold cursor-pointer"
                        >
                          <Skull className="w-4 h-4 shrink-0" />
                          <span>{s.markDeadAction}</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setEditorState({ editingAnimal: animal })}
                      className="col-span-2 sm:col-span-1 sm:ms-auto inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                    >
                      <Edit3 className="w-4 h-4 shrink-0" />
                      <span>
                        {s.cameraButtonAction} / {s.updateEntry}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editorState && (!editorState.editingAnimal || isAdmin) && (
        <AnimalEditorDialog
          editingAnimal={editorState.editingAnimal}
          initialPhotoBase64={editorState.initialPhotoBase64}
          initialOrigin={editorState.initialOrigin}
          onClose={() => setEditorState(null)}
        />
      )}

      {outcomeState && isAdmin && (
        <AnimalOutcomeDialog
          animal={outcomeState.animal}
          mode={outcomeState.mode}
          onClose={() => setOutcomeState(null)}
        />
      )}
    </div>
  );
};
