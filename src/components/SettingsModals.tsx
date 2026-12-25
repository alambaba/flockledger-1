import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Database,
  Download,
  History,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { checkFirebaseConnection, firebaseConfigInfo } from '../firebase/config';
import {
  getLocalDateKey,
  getSnapshotCount,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  isSpreadsheetDocumentUrl,
  triggerDownload,
} from '../services/backup';
import {
  AppSignatureInfo,
  getNativeAppSignatures,
} from '../services/nativeGoogleAuth';
import { DEFAULT_CARETAKER_EMAIL } from '../services/storage';
import {
  buildMergedShepherdRows,
  MergedShepherdRow,
  ShepherdDeleteConfirmModal,
  ShepherdEditorModal,
} from './ShepherdModals';

const ModalShell: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, onClose, children }) => (
  <div
    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    onClick={onClose}
  >
    <div
      className="w-full max-w-lg rounded-3xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] shadow-xl max-h-[90vh] overflow-y-auto"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-[var(--outline)] bg-[var(--card)]">
        <h2 className="text-base sm:text-lg font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="w-10 h-10 rounded-xl hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  </div>
);

export const FarmSettingsDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    s,
    farms,
    activeFarm,
    shepherds,
    allEntries,
    selectFarm,
    updateFarm,
    createFarm,
    keepSingleFarmAndDeleteOthers,
    resetUserPin,
    showToast,
  } = useFlock();
  const [farmName, setFarmName] = useState(activeFarm.name);
  const [initialFlock, setInitialFlock] = useState(String(activeFarm.initialFlockCount));
  const [clientUserEmail, setClientUserEmail] = useState(
    activeFarm.caretakerEmails?.[0] || DEFAULT_CARETAKER_EMAIL,
  );
  const [extraEmailsText, setExtraEmailsText] = useState(
    (activeFarm.caretakerEmails ?? []).slice(1).join(', '),
  );
  const [newFarmName, setNewFarmName] = useState('');
  const [newFarmFlock, setNewFarmFlock] = useState('0');
  const [resettingPin, setResettingPin] = useState(false);
  const [confirmCleanupOthers, setConfirmCleanupOthers] = useState(false);
  const [cleaningExtraFarms, setCleaningExtraFarms] = useState(false);
  const [shepherdEditor, setShepherdEditor] = useState<{
    mode: 'create' | 'edit';
    initial?: {
      shepherdId?: string;
      name: string;
      fatherName?: string;
      fixedSalary?: number;
      photoBase64?: string | null;
      cnic?: string;
      phoneNumber?: string;
    };
  } | null>(null);
  const [shepherdDeleteTarget, setShepherdDeleteTarget] =
    useState<MergedShepherdRow | null>(null);

  const shepherdRows = useMemo(
    () => buildMergedShepherdRows(shepherds, activeFarm.shepherds),
    [shepherds, activeFarm.shepherds],
  );

  const handleCopyUserGuide = async () => {
    const emailLabel =
      clientUserEmail.trim() || activeFarm.caretakerEmails?.[0] || DEFAULT_CARETAKER_EMAIL;
    const msg = s.userInviteGuideTemplate.replace('%s', emailLabel);
    try {
      await navigator.clipboard.writeText(msg);
      showToast(s.userInviteGuideCopiedMsg);
    } catch {
      showToast(msg);
    }
  };

  const handleSaveCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    const extraEmails = extraEmailsText
      .split(/[\s,;]+/)
      .map((x) => x.trim().toLowerCase())
      .filter((x) => x.includes('@'));
    const primaryClean = clientUserEmail.trim().toLowerCase();
    const combined = primaryClean.includes('@')
      ? [primaryClean, ...extraEmails]
      : extraEmails;
    const emails = Array.from(new Set(combined)).slice(0, 10);
    const saved = await updateFarm(
      activeFarm.id,
      farmName,
      parseInt(initialFlock || '0', 10) || 0,
      emails,
    );
    const isEditingEmails =
      emails.length > 0 || (activeFarm.caretakerEmails?.length ?? 0) > 0;
    if (saved || !isEditingEmails) {
      onClose();
    }
  };

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFarmName.trim()) return;
    await createFarm(newFarmName, parseInt(newFarmFlock || '0', 10) || 0);
    setNewFarmName('');
    setNewFarmFlock('0');
    onClose();
  };

  return (
    <ModalShell title={s.farmSettingsTitle} onClose={onClose}>
      {farms.length > 1 && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.farmTeamMenu}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {farms.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  selectFarm(f.id);
                  setFarmName(f.name);
                  setInitialFlock(String(f.initialFlockCount));
                  setClientUserEmail(f.caretakerEmails?.[0] || DEFAULT_CARETAKER_EMAIL);
                  setExtraEmailsText((f.caretakerEmails ?? []).slice(1).join(', '));
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border text-center cursor-pointer ${
                  f.id === activeFarm.id
                    ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                    : 'bg-[var(--surface)] border-[var(--outline)]'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSaveCurrent} className="space-y-3">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.farmNameLabel}
          </label>
          <input
            type="text"
            maxLength={80}
            value={farmName}
            onChange={(e) => setFarmName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.initialFlockLabel}
          </label>
          <input
            type="number"
            min="0"
            max="100000"
            value={initialFlock}
            onChange={(e) => setInitialFlock(e.target.value.replace(/\D/g, ''))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums"
          />
        </div>

        {activeFarm.adminEmail && (
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-2 text-xs">
            <span className="font-semibold text-[var(--muted)]">{s.adminEmailLabel}: </span>
            <span className="font-mono">{activeFarm.adminEmail}</span>
          </div>
        )}

        <div className="rounded-2xl border border-[var(--emerald)]/35 bg-[var(--emerald-container)]/35 p-3 space-y-2.5">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-[var(--ink)]">
              {s.clientUserAbdullahEmailLabel}
            </label>
            <input
              type="email"
              value={clientUserEmail}
              onChange={(e) => setClientUserEmail(e.target.value)}
              placeholder={s.clientUserAbdullahEmailHint}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[var(--muted)]">
              {s.extraAuthorizedEmailsLabel}
            </label>
            <input
              type="text"
              value={extraEmailsText}
              onChange={(e) => setExtraEmailsText(e.target.value)}
              placeholder={s.authorizedUsersHint}
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs"
            />
          </div>

          {(activeFarm.caretakerEmails ?? []).length > 0 && (
            <p className="text-[11px] font-semibold text-[var(--emerald)] break-all">
              {s.clientEmailSyncedNotice} {(activeFarm.caretakerEmails ?? []).join(', ')}
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleCopyUserGuide()}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Copy className="w-4 h-4 text-[var(--emerald)] shrink-0" />
            <span>{s.copyUserGuideAction}</span>
          </button>
        </div>

        <button
          type="button"
          disabled={resettingPin}
          onClick={async () => {
            setResettingPin(true);
            try {
              await resetUserPin();
            } finally {
              setResettingPin(false);
            }
          }}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-sm font-semibold cursor-pointer hover:bg-amber-500/20 disabled:opacity-60"
        >
          {s.resetUserPinAction}
        </button>

        <button
          type="submit"
          className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
        >
          {s.saveEntry}
        </button>
      </form>

      <div className="border-t border-[var(--outline)] pt-4">
        <form onSubmit={handleCreateFarm} className="space-y-2.5">
          <p className="text-xs font-bold text-[var(--muted)]">+ New Farm</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={80}
              value={newFarmName}
              onChange={(e) => setNewFarmName(e.target.value)}
              placeholder={s.farmNameLabel}
              className="px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
            />
            <input
              type="number"
              min="0"
              value={newFarmFlock}
              onChange={(e) => setNewFarmFlock(e.target.value.replace(/\D/g, ''))}
              placeholder={s.initialFlockLabel}
              className="px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
          >
            Create Farm
          </button>
        </form>
      </div>

      <div className="border-t border-[var(--outline)] pt-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <p className="text-sm font-bold text-[var(--ink)]">{s.manageShepherdsTitle}</p>
            <p className="text-xs text-[var(--muted)]">
              {s.shepherdCountLabel.replace('%d', String(shepherdRows.length))}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShepherdEditor({ mode: 'create' })}
            className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{s.registerShepherdAction}</span>
          </button>
        </div>

        {shepherdRows.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">{s.noShepherdsYet}</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pe-1">
            {shepherdRows.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-1">
                    <p className="text-xs font-bold truncate">{row.name}</p>
                    {row.fatherName && (
                      <span className="text-[11px] text-[var(--muted)] truncate">
                        ({s.shepherdFatherPrefix} {row.fatherName})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--muted)]">
                    {row.cnic ? (
                      <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                        <CreditCard className="w-3 h-3 text-[var(--emerald)]" />
                        <span>{row.cnic}</span>
                      </span>
                    ) : null}
                    {row.phoneNumber ? (
                      <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                        <Phone className="w-3 h-3 text-[var(--emerald)]" />
                        <span>{row.phoneNumber}</span>
                      </span>
                    ) : null}
                    {!row.cnic && !row.phoneNumber && (
                      <span className="opacity-75">{s.shepherdNoDetailsHint}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setShepherdEditor({
                        mode: 'edit',
                        initial: {
                          shepherdId: row.id,
                          name: row.name,
                          fatherName: row.fatherName,
                          fixedSalary: row.fixedSalary,
                          cnic: row.cnic,
                          phoneNumber: row.phoneNumber,
                        },
                      })
                    }
                    title={s.editShepherdTitle}
                    aria-label={s.editShepherdTitle}
                    className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--card)] hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-4 h-4 text-[var(--emerald)]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShepherdDeleteTarget(row)}
                    title={s.deleteShepherdTitle}
                    aria-label={s.deleteShepherdTitle}
                    className="w-10 h-10 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {farms.length > 1 && (
        <div className="border-t border-[var(--outline)] pt-4 space-y-2.5">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
            {s.keepSingleFarmTitle}
          </p>
          <p className="text-[11px] text-[var(--muted)] leading-relaxed">
            {s.keepSingleFarmHint}
          </p>
          <div className="space-y-1.5">
            {farms.map((f) => {
              const todayKey = getLocalDateKey(Date.now());
              const totalCount = allEntries.filter((e) => e.farmId === f.id).length;
              const todayCount = allEntries.filter(
                (e) => e.farmId === f.id && getLocalDateKey(e.entryDateMillis) === todayKey,
              ).length;
              const isSelected = f.id === activeFarm.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    selectFarm(f.id);
                    setFarmName(f.name);
                    setInitialFlock(String(f.initialFlockCount));
                    setClientUserEmail(f.caretakerEmails?.[0] ?? '');
                    setExtraEmailsText((f.caretakerEmails ?? []).slice(1).join(', '));
                    setConfirmCleanupOthers(false);
                  }}
                  className={`w-full text-start px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'border-[var(--emerald)] bg-[var(--emerald-container)]/45 font-bold'
                      : 'border-[var(--outline)] bg-[var(--surface)]'
                  }`}
                >
                  <span className="truncate">{f.name}</span>
                  <span className="text-[11px] tabular-nums shrink-0">
                    {totalCount} entries
                    {todayCount > 0 && (
                      <span className="text-[var(--emerald)] font-bold">
                        {' '}
                        · {s.todayEntriesCountLabel.replace('%d', String(todayCount))}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {!confirmCleanupOthers ? (
            <button
              type="button"
              onClick={() => setConfirmCleanupOthers(true)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-amber-500/45 bg-amber-500/12 text-amber-900 dark:text-amber-200 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-amber-500/20"
            >
              <Trash2 className="w-4 h-4" />
              <span>{s.keepOnlyThisFarmAction}</span>
            </button>
          ) : (
            <div className="rounded-xl border border-red-500/45 bg-red-500/10 p-3 space-y-2.5">
              <p className="text-xs text-[var(--ink)] leading-relaxed">
                {s.keepSingleFarmConfirmMsg
                  .replace('%d', String(farms.length - 1))
                  .replace('%s', activeFarm.name)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={cleaningExtraFarms}
                  onClick={async () => {
                    setCleaningExtraFarms(true);
                    try {
                      await keepSingleFarmAndDeleteOthers(activeFarm.id);
                      setConfirmCleanupOthers(false);
                    } finally {
                      setCleaningExtraFarms(false);
                    }
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {s.keepOnlyThisFarmAction}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCleanupOthers(false)}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer"
                >
                  {s.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {shepherdEditor && (
        <ShepherdEditorModal
          mode={shepherdEditor.mode}
          initial={shepherdEditor.initial}
          onClose={() => setShepherdEditor(null)}
        />
      )}
      {shepherdDeleteTarget && (
        <ShepherdDeleteConfirmModal
          target={{
            shepherdId: shepherdDeleteTarget.id,
            shepherdName: shepherdDeleteTarget.name,
            cnic: shepherdDeleteTarget.cnic,
            phoneNumber: shepherdDeleteTarget.phoneNumber,
          }}
          onClose={() => setShepherdDeleteTarget(null)}
        />
      )}
    </ModalShell>
  );
};

export const BackupSettingsDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    s,
    prefs,
    activeFarm,
    entries,
    animals,
    isAdmin,
    saveBackupConfig,
    triggerManualBackup,
    exportCsv,
    exportSafetyJson,
    restoreSafetyJson,
    savedSnapshots,
    refreshSavedSnapshots,
    exportCutoffData,
    cleanupAfterCutoff,
    runUpdateCheck,
    showToast,
  } = useFlock();

  const [sheetUrl, setSheetUrl] = useState(
    activeFarm.googleSheetWebhookUrl || prefs.googleSheetWebhookUrl || '',
  );
  const [updateUrl, setUpdateUrl] = useState(prefs.updateSourceUrl);
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('replace');
  const [pendingRestore, setPendingRestore] = useState<{ label: string; json: string } | null>(
    null,
  );
  const [cutoffInput, setCutoffInput] = useState('2026-12-06T23:59');
  const [confirmCleanCutoff, setConfirmCleanCutoff] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshSavedSnapshots();
  }, [refreshSavedSnapshots]);

  const cutoffMillis = useMemo(() => {
    const parsed = Date.parse(cutoffInput);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
    return Date.parse('2026-12-06T23:59');
  }, [cutoffInput]);

  const selectedDateKey = useMemo(() => getLocalDateKey(cutoffMillis), [cutoffMillis]);

  const cutoffStats = useMemo(() => {
    const beforeEntries = entries.filter((e) => e.entryDateMillis <= cutoffMillis).length;
    const beforeAnimals = animals.filter((a) => a.eventDateMillis <= cutoffMillis).length;
    const afterEntries = entries.filter((e) => e.entryDateMillis > cutoffMillis).length;
    const afterAnimals = animals.filter((a) => a.eventDateMillis > cutoffMillis).length;
    const dateEntriesList = entries.filter(
      (e) => getLocalDateKey(e.entryDateMillis) === selectedDateKey,
    );
    const dateAnimals = animals.filter(
      (a) => getLocalDateKey(a.eventDateMillis) === selectedDateKey,
    ).length;
    return {
      beforeEntries,
      beforeAnimals,
      afterEntries,
      afterAnimals,
      dateEntries: dateEntriesList.length,
      dateAnimals,
      dateEntriesList,
    };
  }, [animals, cutoffMillis, entries, selectedDateKey]);

  if (!isAdmin) return null;

  const trimmedSheetUrl = sheetUrl.trim();
  const hasInvalidSheetUrl =
    Boolean(trimmedSheetUrl) &&
    (isSpreadsheetDocumentUrl(trimmedSheetUrl) || !/^https?:\/\//i.test(trimmedSheetUrl));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await saveBackupConfig(sheetUrl, '', 'flockledger', '', updateUrl);
    } finally {
      setBusy(false);
    }
  };

  const triggerRestorePayload = async (label: string, rawJson: string) => {
    if (restoreMode === 'replace') {
      setPendingRestore({ label, json: rawJson });
      return;
    }
    setBusy(true);
    try {
      await restoreSafetyJson(rawJson, 'merge');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    e.target.value = '';
    await triggerRestorePayload(file.name, text);
  };

  const handleConfirmPendingRestore = async () => {
    if (!pendingRestore || busy) return;
    setBusy(true);
    try {
      await restoreSafetyJson(pendingRestore.json, restoreMode);
      setPendingRestore(null);
    } finally {
      setBusy(false);
    }
  };

  const handleCleanupCutoff = async () => {
    if (busy) return;
    if (cutoffStats.afterEntries === 0 && cutoffStats.afterAnimals === 0) {
      showToast(s.cutoffNothingFoundMsg);
      setConfirmCleanCutoff(false);
      return;
    }
    setBusy(true);
    try {
      await cleanupAfterCutoff(cutoffMillis);
      setConfirmCleanCutoff(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyScript = async () => {
    await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
    showToast(s.pathCopiedMsg);
  };

  return (
    <ModalShell title={s.backupScreenTitle} onClose={onClose}>
      {/* Single Live Source Notice */}
      <div className="rounded-2xl border border-[var(--emerald)]/35 bg-[var(--emerald-container)]/40 p-3.5 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--emerald)]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{s.singleSourceBannerTitle}</span>
        </div>
        <p className="text-[11px] text-[var(--ink)]/85 leading-relaxed">
          {s.singleSourceBannerBody}
        </p>
        <p className="text-[11px] text-[var(--muted)] pt-0.5">
          {s.lastBackupLabel}: {prefs.lastBackupStatus || s.noBackupYet}
        </p>
      </div>

      {/* Daily Backup & Restore Actions */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-3">
        <p className="text-sm font-bold">{s.dailyBackupSectionTitle}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await triggerManualBackup();
              } finally {
                setBusy(false);
              }
            }}
            className="min-h-[46px] py-2.5 px-3 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {s.backupNow}
          </button>
          <button
            type="button"
            onClick={exportSafetyJson}
            className="min-h-[46px] py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{s.exportBackupFile}</span>
          </button>
          <button
            type="button"
            onClick={() => exportCsv()}
            className="min-h-[46px] py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{s.exportCsvShare}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>{s.restoreBackupFile}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleRestoreFile}
          />
        </div>

        {/* Restore Mode Selector */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setRestoreMode('replace')}
            className={`w-full min-h-[44px] text-start px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition ${
              restoreMode === 'replace'
                ? 'border-[var(--emerald)] bg-[var(--emerald-container)]/55 text-[var(--ink)]'
                : 'border-[var(--outline)] bg-[var(--card)] text-[var(--muted)]'
            }`}
          >
            {s.restoreReplaceModeLabel}
          </button>
          <button
            type="button"
            onClick={() => setRestoreMode('merge')}
            className={`w-full min-h-[44px] text-start px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition ${
              restoreMode === 'merge'
                ? 'border-[var(--emerald)] bg-[var(--emerald-container)]/55 text-[var(--ink)]'
                : 'border-[var(--outline)] bg-[var(--card)] text-[var(--muted)]'
            }`}
          >
            {s.restoreMergeModeLabel}
          </button>
        </div>

        {/* Inline Restore Confirmation */}
        {pendingRestore && (
          <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 space-y-2.5">
            <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
              {pendingRestore.label}
            </p>
            <p className="text-xs text-[var(--ink)] leading-relaxed">
              {s.restoreReplaceConfirmMsg}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmPendingRestore}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {s.snapshotRestoreAction}
              </button>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer"
              >
                {s.cancel}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Saved Daily & Previous Snapshots List */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold">
          <History className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <span>{s.savedSnapshotsTitle.replace('%d', String(savedSnapshots.length))}</span>
        </div>
        {savedSnapshots.length === 0 ? (
          <p className="text-[11px] text-[var(--muted)]">{s.noSavedSnapshotsMsg}</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
            {savedSnapshots.map((snap) => (
              <div
                key={snap.id}
                className="rounded-xl border border-[var(--outline)] bg-[var(--card)] p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate tabular-nums">
                    {snap.dateKey} · {snap.entryCount} entries
                  </p>
                  <p className="text-[10px] text-[var(--muted)] truncate">
                    {new Date(snap.timestamp).toLocaleString()} · {snap.farmName}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        `flockledger-1_${snap.dateKey}_Snapshot.json`,
                        snap.json,
                        'application/json;charset=utf-8;',
                      )
                    }
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    {s.snapshotDownloadAction}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      triggerRestorePayload(
                        `${snap.dateKey} (${snap.entryCount})`,
                        snap.json,
                      )
                    }
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {s.snapshotRestoreAction}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6th December Data Retrieval & Post-Cutoff Cleanup */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Database className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <span>{s.cutoffRecoveryTitle}</span>
        </div>
        <p className="text-[11px] text-[var(--muted)] leading-relaxed">{s.cutoffRecoveryHint}</p>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-[var(--muted)]">
            {s.cutoffDateTimeLabel}
          </label>
          <input
            type="datetime-local"
            value={cutoffInput}
            onChange={(e) => {
              setCutoffInput(e.target.value);
              setConfirmCleanCutoff(false);
            }}
            className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs tabular-nums"
          />
        </div>
        <div className="text-[11px] space-y-0.5 text-[var(--ink)] tabular-nums">
          <p className="font-semibold text-[var(--emerald)]">
            {s.cutoffFoundDec6Label
              .replace('%s', selectedDateKey)
              .replace('%d', String(cutoffStats.dateEntries))
              .replace('%d', String(cutoffStats.dateAnimals))}
          </p>
          <p>
            {s.cutoffFoundBeforeLabel
              .replace('%d', String(cutoffStats.beforeEntries))
              .replace('%d', String(cutoffStats.beforeAnimals))}
          </p>
          <p className="font-semibold text-amber-700 dark:text-amber-300">
            {s.cutoffFoundAfterLabel
              .replace('%d', String(cutoffStats.afterEntries))
              .replace('%d', String(cutoffStats.afterAnimals))}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => exportCutoffData(cutoffMillis, selectedDateKey)}
            className="min-h-[44px] py-2 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{s.cutoffExportDec6Action}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsv(cutoffStats.dateEntriesList, `flockledger-1_${selectedDateKey}.xlsx`)
            }
            className="min-h-[44px] py-2 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{selectedDateKey} (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => exportCutoffData(cutoffMillis)}
            className="min-h-[44px] py-2 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{s.cutoffExportBeforeAction}</span>
          </button>
        </div>

        {!confirmCleanCutoff ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (cutoffStats.afterEntries === 0 && cutoffStats.afterAnimals === 0) {
                showToast(s.cutoffNothingFoundMsg);
                return;
              }
              setConfirmCleanCutoff(true);
            }}
            className="w-full min-h-[44px] py-2.5 px-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-red-500/15 disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{s.cutoffCleanAfterAction}</span>
          </button>
        ) : (
          <div className="rounded-xl border border-red-500/45 bg-red-500/10 p-3 space-y-2.5">
            <p className="text-xs text-[var(--ink)] leading-relaxed">
              {s.cutoffCleanConfirmMsg
                .replace('%d', String(cutoffStats.afterEntries))
                .replace('%d', String(cutoffStats.afterAnimals))}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleCleanupCutoff}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {s.cutoffCleanAfterAction}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCleanCutoff(false)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer"
              >
                {s.cancel}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Optional Google Sheet (New Data Only) & App Update */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowOptional((v) => !v)}
          className="w-full px-3.5 py-3 flex items-center justify-between text-xs font-bold cursor-pointer hover:bg-[var(--card)]"
        >
          <span>{s.optionalIntegrationsTitle}</span>
          {showOptional ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showOptional && (
          <form
            onSubmit={handleSave}
            className="px-3.5 pb-3.5 pt-2 space-y-3 border-t border-[var(--outline)]"
          >
            <p className="text-[11px] text-[var(--muted)] leading-relaxed">
              {s.googleSheetNewOnlyHint}
            </p>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  {s.googleSheetUrlLabel}
                </label>
                <span
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold ${
                    trimmedSheetUrl && !hasInvalidSheetUrl
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {trimmedSheetUrl && !hasInvalidSheetUrl
                    ? s.googleSheetConnectedBadge
                    : s.googleSheetMissingBadge}
                </span>
              </div>
              <input
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder={s.googleSheetHint}
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs"
              />
              {hasInvalidSheetUrl && (
                <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 leading-relaxed">
                  {s.googleSheetInvalidUrlWarning}
                </p>
              )}
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--emerald)] cursor-pointer pt-1"
              >
                <Copy className="w-3.5 h-3.5" />
                {s.copyAppsScript}
              </button>
              <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                {s.googleSheetSetupHint}
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--muted)]">
                {s.updateSourceLabel}
              </label>
              <input
                type="text"
                value={updateUrl}
                onChange={(e) => setUpdateUrl(e.target.value)}
                placeholder={s.updateSourceHint}
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {s.saveBackupConfig}
              </button>
              <button
                type="button"
                onClick={runUpdateCheck}
                className="min-h-[44px] py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>{s.checkUpdateNow}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalShell>
  );
};

export const MonthlyBudgetDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { s, prefs, activeFarm, saveBudgetCaps } = useFlock();
  const initialFeedCap = activeFarm.feedMonthlyBudget ?? prefs.feedMonthlyBudget;
  const initialMedCap = activeFarm.medVetMonthlyBudget ?? prefs.medVetMonthlyBudget;
  const initialThreshold =
    activeFarm.budgetAlertThresholdPercent ?? prefs.budgetAlertThresholdPercent;
  const [feedCap, setFeedCap] = useState(
    initialFeedCap > 0 ? String(initialFeedCap) : '',
  );
  const [medCap, setMedCap] = useState(
    initialMedCap > 0 ? String(initialMedCap) : '',
  );
  const [threshold, setThreshold] = useState(initialThreshold || 80);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveBudgetCaps(Number(feedCap) || 0, Number(medCap) || 0, threshold);
    onClose();
  };

  return (
    <ModalShell title={s.monthlyBudgetsTitle} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-[var(--muted)]">{s.budgetCapHelperText}</p>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.feedMonthlyCapLabel}
          </label>
          <input
            type="number"
            min="0"
            value={feedCap}
            onChange={(e) => setFeedCap(e.target.value)}
            placeholder="0"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.medVetMonthlyCapLabel}
          </label>
          <input
            type="number"
            min="0"
            value={medCap}
            onChange={(e) => setMedCap(e.target.value)}
            placeholder="0"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums"
          />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.alertThresholdLabel}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[75, 80, 90].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setThreshold(pct)}
                className={`min-h-[44px] py-2 rounded-xl text-sm font-semibold border cursor-pointer tabular-nums ${
                  threshold === pct
                    ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                    : 'bg-[var(--surface)] border-[var(--outline)]'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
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
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
          >
            {s.saveEntry}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const ChangePinsDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { s, changePins, resetUserPin } = useFlock();
  const [adminPin, setAdminPin] = useState('');
  const [caretakerPin, setCaretakerPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await changePins(adminPin, caretakerPin);
    if (err) {
      setError(err);
    } else {
      onClose();
    }
  };

  const handleResetUserPin = async () => {
    setResetting(true);
    try {
      await resetUserPin();
      onClose();
    } finally {
      setResetting(false);
    }
  };

  return (
    <ModalShell title={s.changePinsMenu} onClose={onClose}>
      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 space-y-2">
        <button
          type="button"
          disabled={resetting}
          onClick={handleResetUserPin}
          className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer hover:opacity-95 disabled:opacity-60"
        >
          {s.resetUserPinAction}
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs text-[var(--muted)] leading-relaxed">{s.adminSetsUserPinHint}</p>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.adminPinLabel}
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={adminPin}
            onChange={(e) => {
              setAdminPin(e.target.value.replace(/\D/g, ''));
              setError(null);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.caretakerPinLabel}
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={caretakerPin}
            onChange={(e) => {
              setCaretakerPin(e.target.value.replace(/\D/g, ''));
              setError(null);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest"
            required
          />
        </div>
        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
        )}
        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
          >
            {s.cancel}
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
          >
            {s.saveEntry}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const ChangeOwnPinDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { s, changeOwnUserPin } = useFlock();
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await changeOwnUserPin(newPin, confirmPin);
    if (err) {
      setError(err);
    } else {
      onClose();
    }
  };

  return (
    <ModalShell title={s.changeMyPinMenu} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.newUserPinLabel}
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={newPin}
            onChange={(e) => {
              setNewPin(e.target.value.replace(/\D/g, ''));
              setError(null);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--muted)]">
            {s.confirmPinLabel}
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={confirmPin}
            onChange={(e) => {
              setConfirmPin(e.target.value.replace(/\D/g, ''));
              setError(null);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest"
            required
          />
        </div>
        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
        )}
        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
          >
            {s.cancel}
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
          >
            {s.saveEntry}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const StorageInfoDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    s,
    firebaseUser,
    entries,
    animals,
    activeFarm,
    isAdmin,
    isConfirmedAdminAccount,
    isInvitedUserOnly,
    isWaitingForAdminInvite,
    pendingUploadCount,
    lastSyncedAtMillis,
    updateFarm,
    exportSafetyJson,
    syncNow,
    isSyncing,
    cloudSyncError,
    showToast,
    saveWebhookUrl,
    sendAllDataWebhookAction,
  } = useFlock();
  const snapshotCount = getSnapshotCount();
  const [testingConnection, setTestingConnection] = useState(false);
  const [linkingUser, setLinkingUser] = useState(false);
  const [quickUserEmail, setQuickUserEmail] = useState(
    activeFarm.caretakerEmails?.[0] || DEFAULT_CARETAKER_EMAIL,
  );
  const [connCheckResult, setConnCheckResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [nativeSig, setNativeSig] = useState<AppSignatureInfo | null>(null);

  const [webhookUrlInput, setWebhookUrlInput] = useState(
    activeFarm.googleSheetWebhookUrl || '',
  );
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [sendingAllData, setSendingAllData] = useState(false);
  const [webhookFeedback, setWebhookFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setWebhookUrlInput(activeFarm.googleSheetWebhookUrl || '');
  }, [activeFarm.googleSheetWebhookUrl]);

  const handleSaveWebhook = async () => {
    setSavingWebhook(true);
    setWebhookFeedback(null);
    try {
      const ok = await saveWebhookUrl(webhookUrlInput);
      if (ok) {
        setWebhookFeedback({ ok: true, message: s.webhookSavedMsg });
      }
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleSendAllData = async () => {
    if (!webhookUrlInput.trim()) {
      setWebhookFeedback({ ok: false, message: s.webhookUrlMissingError });
      return;
    }
    setSendingAllData(true);
    setWebhookFeedback(null);
    try {
      if (webhookUrlInput.trim() !== (activeFarm.googleSheetWebhookUrl || '').trim()) {
        await saveWebhookUrl(webhookUrlInput);
      }
      const res = await sendAllDataWebhookAction();
      if (res.ok) {
        setWebhookFeedback({ ok: true, message: s.webhookSendSuccess });
      } else {
        setWebhookFeedback({
          ok: false,
          message: `${s.webhookSendError}: ${res.error || 'Failed'}`,
        });
      }
    } finally {
      setSendingAllData(false);
    }
  };

  useEffect(() => {
    setQuickUserEmail(activeFarm.caretakerEmails?.[0] || DEFAULT_CARETAKER_EMAIL);
  }, [activeFarm.caretakerEmails]);

  useEffect(() => {
    let mounted = true;
    void getNativeAppSignatures().then((sig) => {
      if (mounted && sig) setNativeSig(sig);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleCheckConnection = async () => {
    setTestingConnection(true);
    try {
      const res = await checkFirebaseConnection();
      if (res.ok) {
        setConnCheckResult({ ok: true, message: s.firebaseConnectionOkMsg });
      } else {
        setConnCheckResult({
          ok: false,
          message: `${s.firebaseConnectionFailMsg} ${res.error ?? s.googleAuthNetworkErrorMsg}`,
        });
      }
    } finally {
      setTestingConnection(false);
    }
  };

  const handleQuickConnectUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickUserEmail.trim().toLowerCase();
    if (!clean.includes('@') || linkingUser) return;
    setLinkingUser(true);
    try {
      const remaining = (activeFarm.caretakerEmails ?? []).slice(1).filter((x) => x !== clean);
      const saved = await updateFarm(
        activeFarm.id,
        activeFarm.name,
        activeFarm.initialFlockCount,
        [clean, ...remaining],
      );
      if (saved) {
        await syncNow();
      }
    } finally {
      setLinkingUser(false);
    }
  };

  const handleCopyUserGuide = async () => {
    const targetEmail =
      quickUserEmail.trim() || activeFarm.caretakerEmails?.[0] || DEFAULT_CARETAKER_EMAIL;
    const msg = s.userInviteGuideTemplate.replace('%s', targetEmail);
    try {
      await navigator.clipboard.writeText(msg);
      showToast(s.userInviteGuideCopiedMsg);
    } catch {
      showToast(msg);
    }
  };

  const handleCopyMyGmail = async () => {
    if (!firebaseUser?.email) return;
    try {
      await navigator.clipboard.writeText(firebaseUser.email);
      showToast(s.pathCopiedMsg);
    } catch {
      showToast(firebaseUser.email);
    }
  };

  const connectionRoleLabel = !firebaseUser
    ? s.offlineCloudBadge
    : isWaitingForAdminInvite
      ? s.waitingInviteTitle
      : isConfirmedAdminAccount
        ? s.connectedAdminStatus
        : isInvitedUserOnly
          ? s.connectedUserStatus
          : s.connectedAdminStatus;

  return (
    <ModalShell title={s.connectSyncTitle} onClose={onClose}>
      <div className="space-y-3 text-xs">
        {/* Account Connection & Sync Health Summary */}
        <div
          className={`rounded-2xl border p-3.5 space-y-2 ${
            isWaitingForAdminInvite || pendingUploadCount > 0
              ? 'border-amber-500/45 bg-amber-500/10'
              : 'border-[var(--emerald)]/35 bg-[var(--emerald-container)]/35'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
              <ShieldCheck className="w-4 h-4 text-[var(--emerald)] shrink-0" />
              <span>{connectionRoleLabel}</span>
            </div>
          </div>
          {firebaseUser?.email && (
            <p className="text-[11px] font-mono text-[var(--ink)] break-all">
              {firebaseUser.email} · {activeFarm.name}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)] pt-0.5">
            <span>
              {s.lastSyncedLabel}:{' '}
              {lastSyncedAtMillis ? new Date(lastSyncedAtMillis).toLocaleString() : s.notSyncedYetLabel}
            </span>
          </div>
          {pendingUploadCount > 0 ? (
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <span className="font-semibold text-amber-800 dark:text-amber-200 tabular-nums">
                {s.pendingUploadsLabel}: {pendingUploadCount}
              </span>
              {firebaseUser && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void syncNow()}
                  className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{s.uploadPendingNowAction.replace('%d', String(pendingUploadCount))}</span>
                </button>
              )}
            </div>
          ) : (
            <p className="text-[11px] font-semibold text-[var(--emerald)]">
              {s.allDataSafeSyncedLabel}
            </p>
          )}
        </div>

        {/* Waiting for Admin Invite Self-Service Card */}
        {isWaitingForAdminInvite && firebaseUser?.email && (
          <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-3.5 space-y-2.5 text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <p className="font-bold">{s.waitingInviteTitle}</p>
                <p className="text-[11px] leading-relaxed">{s.waitingInviteBody}</p>
                <p className="font-mono text-[11px] font-semibold break-all select-all">
                  {firebaseUser.email}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopyMyGmail()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <Copy className="w-4 h-4 shrink-0" />
                <span>{s.copyMyGmailAction}</span>
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void syncNow()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-95 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{s.checkAdminInviteAction}</span>
              </button>
            </div>
          </div>
        )}

        {/* Admin Quick Connect User Account Card */}
        {isAdmin && (
          <form
            onSubmit={handleQuickConnectUser}
            className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5"
          >
            <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
              <UserCheck className="w-4 h-4 text-[var(--emerald)] shrink-0" />
              <span>{s.quickConnectUserTitle}</span>
            </div>
            <input
              type="email"
              value={quickUserEmail}
              onChange={(e) => setQuickUserEmail(e.target.value)}
              placeholder={s.clientUserAbdullahEmailHint}
              className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-mono"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="submit"
                disabled={linkingUser || !quickUserEmail.trim().includes('@')}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${linkingUser ? 'animate-spin' : ''}`} />
                <span>{s.connectUserAndSyncAction}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyUserGuide()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <Copy className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                <span>{s.copyUserGuideAction}</span>
              </button>
            </div>
          </form>
        )}

        {/* Admin Webhook Integration Card */}
        {isAdmin && (
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-[var(--ink)]">
                <Send className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                <span>{s.webhookUrlLabel}</span>
              </div>
              {activeFarm.googleSheetWebhookUrl?.trim() && (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--muted)] leading-relaxed">
              {s.webhookUrlHint}
            </p>
            <div className="space-y-1">
              <input
                type="url"
                value={webhookUrlInput}
                onChange={(e) => setWebhookUrlInput(e.target.value)}
                placeholder="https://example.com/webhook"
                className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-mono select-all focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                dir="ltr"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={savingWebhook}
                onClick={() => void handleSaveWebhook()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-95 disabled:opacity-50"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>{s.webhookSaveAction}</span>
              </button>
              <button
                type="button"
                disabled={sendingAllData || !webhookUrlInput.trim()}
                onClick={() => void handleSendAllData()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${sendingAllData ? 'animate-spin text-[var(--emerald)]' : ''}`}
                />
                <span>{sendingAllData ? s.webhookSendingText : s.webhookSendAllAction}</span>
              </button>
            </div>
            {webhookFeedback && (
              <div
                className={`rounded-xl border p-2.5 text-xs font-medium break-words ${
                  webhookFeedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                    : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                }`}
              >
                {webhookFeedback.message}
              </div>
            )}
            <p className="text-[10px] text-[var(--muted)] italic">
              {s.webhookLiveNotice}
            </p>
          </div>
        )}

        {cloudSyncError && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 break-words">
            {s.cloudSyncErrorPrefix} {cloudSyncError}
          </div>
        )}
        {connCheckResult && (
          <div
            className={`rounded-xl border p-3 text-xs break-words ${
              connCheckResult.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
            }`}
          >
            {connCheckResult.message}
          </div>
        )}

        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
          <p className="font-semibold text-[var(--muted)]">{s.storageDatabasePathLabel}</p>
          <p className="font-mono text-[11px] break-all">
            {firebaseUser
              ? `${firebaseConfigInfo.projectId} / ${firebaseConfigInfo.firestoreDatabaseId}`
              : s.offlineCloudBadge}
          </p>
        </div>
        {nativeSig && (
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-[var(--muted)]">{s.androidAppSignatureLabel}</p>
              {nativeSig.sha1 && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard
                      .writeText(nativeSig.sha1)
                      .then(() => showToast(s.pathCopiedMsg))
                      .catch(() => showToast(nativeSig.sha1));
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--emerald)] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{s.androidSha1CopyLabel}</span>
                </button>
              )}
            </div>
            <p className="font-mono text-[11px] break-all text-[var(--ink)]">
              {nativeSig.packageName}
            </p>
            {nativeSig.sha1 && (
              <p className="font-mono text-[10px] break-all select-all text-[var(--muted)]">
                SHA-1: {nativeSig.sha1}
              </p>
            )}
          </div>
        )}
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
          <p className="font-semibold text-[var(--muted)]">{s.storageAppFilesDirLabel}</p>
          <p className="font-mono text-[11px] break-all">
            {entries.length} entries · {animals.length} animal records cached offline
          </p>
        </div>
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
          <p className="font-semibold text-[var(--muted)]">{s.storageBackupsFolderLabel}</p>
          <p className="tabular-nums">
            {s.storageSnapshotCount.replace('%d', String(snapshotCount))}
          </p>
        </div>
        <p className="text-[var(--muted)] leading-relaxed">{s.storagePrivateNote}</p>
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            disabled={testingConnection}
            onClick={() => void handleCheckConnection()}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${testingConnection ? 'animate-spin' : ''}`} />
            <span>{s.testFirebaseConnectionAction}</span>
          </button>
          {firebaseUser && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void syncNow()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--emerald)]/40 bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{s.cloudSyncRetryAction}</span>
            </button>
          )}
          <button
            type="button"
            onClick={exportSafetyJson}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs sm:text-sm font-semibold cursor-pointer"
          >
            {s.exportBackupFile}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-semibold cursor-pointer ${
              firebaseUser ? '' : 'col-span-2'
            }`}
          >
            {s.closeAction}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
