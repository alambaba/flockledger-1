import React, { useRef, useState } from 'react';
import { Copy, Download, RefreshCw, Upload, X } from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { firebaseConfigInfo } from '../firebase/config';
import {
  getSnapshotCount,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  isSpreadsheetDocumentUrl,
  isValidAppsScriptWebAppUrl,
} from '../services/backup';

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
        <h2 className="text-base font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  </div>
);

export const FarmSettingsDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { s, farms, activeFarm, selectFarm, updateFarm, createFarm, resetUserPin } = useFlock();
  const [farmName, setFarmName] = useState(activeFarm.name);
  const [initialFlock, setInitialFlock] = useState(String(activeFarm.initialFlockCount));
  const [clientUserEmail, setClientUserEmail] = useState(
    activeFarm.caretakerEmails?.[0] ?? '',
  );
  const [extraEmailsText, setExtraEmailsText] = useState(
    (activeFarm.caretakerEmails ?? []).slice(1).join(', '),
  );
  const [newFarmName, setNewFarmName] = useState('');
  const [newFarmFlock, setNewFarmFlock] = useState('0');
  const [resettingPin, setResettingPin] = useState(false);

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
    await updateFarm(activeFarm.id, farmName, parseInt(initialFlock || '0', 10) || 0, emails);
    onClose();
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
          <div className="flex flex-wrap gap-1.5">
            {farms.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  selectFarm(f.id);
                  setFarmName(f.name);
                  setInitialFlock(String(f.initialFlockCount));
                  setClientUserEmail(f.caretakerEmails?.[0] ?? '');
                  setExtraEmailsText((f.caretakerEmails ?? []).slice(1).join(', '));
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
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
          className="w-full py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer hover:bg-amber-500/20 disabled:opacity-60"
        >
          {s.resetUserPinAction}
        </button>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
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
            className="w-full py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
          >
            Create Farm
          </button>
        </form>
      </div>
    </ModalShell>
  );
};

export const BackupSettingsDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const {
    s,
    prefs,
    activeFarm,
    isAdmin,
    saveBackupConfig,
    triggerManualBackup,
    exportCsv,
    exportSafetyJson,
    restoreSafetyJson,
    runUpdateCheck,
    showToast,
  } = useFlock();

  const [sheetUrl, setSheetUrl] = useState(
    activeFarm.googleSheetWebhookUrl || prefs.googleSheetWebhookUrl || '',
  );
  const [siaUrl, setSiaUrl] = useState(prefs.siaEndpointUrl);
  const [siaBucket, setSiaBucket] = useState(prefs.siaBucket);
  const [siaToken, setSiaToken] = useState(prefs.siaAuthToken);
  const [updateUrl, setUpdateUrl] = useState(prefs.updateSourceUrl);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isAdmin) return null;

  const trimmedSheetUrl = sheetUrl.trim();
  const hasInvalidSheetUrl =
    Boolean(trimmedSheetUrl) &&
    (isSpreadsheetDocumentUrl(trimmedSheetUrl) || !isValidAppsScriptWebAppUrl(trimmedSheetUrl));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await saveBackupConfig(sheetUrl, siaUrl, siaBucket, siaToken, updateUrl);
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await restoreSafetyJson(text);
    e.target.value = '';
  };

  const handleCopyScript = async () => {
    await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
    showToast(s.pathCopiedMsg);
  };

  return (
    <ModalShell title={s.backupScreenTitle} onClose={onClose}>
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2">
        <p className="text-xs text-[var(--muted)]">{s.backupEveryFiveRule}</p>
        <p className="text-xs font-bold tabular-nums">
          {s.entriesUntilNextBackup.replace('%d', String(prefs.approvedEntriesSinceBackup))}
        </p>
        <div className="h-2 rounded-full bg-[var(--card-hi)] overflow-hidden">
          <div
            className="h-full bg-[var(--emerald)] transition-all"
            style={{ width: `${Math.min(100, (prefs.approvedEntriesSinceBackup / 5) * 100)}%` }}
          />
        </div>
        <p
          className={`text-[11px] leading-relaxed ${
            (prefs.lastBackupStatus || '').includes('Warning:') ||
            (prefs.lastBackupStatus || '').includes('Error:')
              ? 'font-semibold text-amber-700 dark:text-amber-300'
              : 'text-[var(--muted)]'
          }`}
        >
          {s.lastBackupLabel}: {prefs.lastBackupStatus || s.noBackupYet}
        </p>
      </div>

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
          className="py-2.5 px-3 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {s.backupNow}
        </button>
        <button
          type="button"
          onClick={exportCsv}
          className="py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
        >
          <Download className="w-3.5 h-3.5" />
          {s.exportCsvShare}
        </button>
        <button
          type="button"
          onClick={exportSafetyJson}
          className="py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
        >
          <Download className="w-3.5 h-3.5" />
          {s.exportBackupFile}
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[var(--card-hi)]"
        >
          <Upload className="w-3.5 h-3.5" />
          {s.restoreBackupFile}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleRestoreFile}
        />
      </div>

      <form onSubmit={handleSave} className="space-y-3 border-t border-[var(--outline)] pt-4">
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
            className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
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
            {s.siaEndpointLabel}
          </label>
          <input
            type="url"
            value={siaUrl}
            onChange={(e) => setSiaUrl(e.target.value)}
            placeholder="https://renterd.example.com"
            className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.siaBucketLabel}
            </label>
            <input
              type="text"
              value={siaBucket}
              onChange={(e) => setSiaBucket(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.siaTokenLabel}
            </label>
            <input
              type="password"
              value={siaToken}
              onChange={(e) => setSiaToken(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
            />
          </div>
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
            className="w-full px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={busy}
            className="flex-1 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {s.saveBackupConfig}
          </button>
          <button
            type="button"
            onClick={runUpdateCheck}
            className="py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {s.checkUpdateNow}
          </button>
        </div>
      </form>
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
                className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer tabular-nums ${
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
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            {s.cancel}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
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
          className="w-full py-2.5 px-3 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer hover:opacity-95 disabled:opacity-60"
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
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            {s.cancel}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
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
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            {s.cancel}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
          >
            {s.saveEntry}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export const StorageInfoDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { s, firebaseUser, entries, exportSafetyJson } = useFlock();
  const snapshotCount = getSnapshotCount();

  return (
    <ModalShell title={s.storageInfoTitle} onClose={onClose}>
      <div className="space-y-3 text-xs">
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
          <p className="font-semibold text-[var(--muted)]">{s.storageAppFilesDirLabel}</p>
          <p className="font-mono text-[11px] break-all">
            localStorage · flockledger_data_v1 ({entries.length} entries)
          </p>
        </div>
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
          <p className="font-semibold text-[var(--muted)]">{s.storageDatabasePathLabel}</p>
          <p className="font-mono text-[11px] break-all">
            {firebaseUser
              ? `${firebaseConfigInfo.projectId} / ${firebaseConfigInfo.firestoreDatabaseId}`
              : s.offlineCloudBadge}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1">
          <p className="font-semibold text-[var(--muted)]">{s.storageBackupsFolderLabel}</p>
          <p className="tabular-nums">
            {s.storageSnapshotCount.replace('%d', String(snapshotCount))}
          </p>
        </div>
        <p className="text-[var(--muted)] leading-relaxed">{s.storagePrivateNote}</p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={exportSafetyJson}
            className="px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
          >
            {s.exportBackupFile}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            {s.closeAction}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
