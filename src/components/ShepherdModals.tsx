import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Pencil,
  Phone,
  Search,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { ShepherdProfile } from '../types/farm';
import { sanitizeDecimalInput } from '../utils/numberInput';

export interface MergedShepherdRow {
  id: string;
  name: string;
  cnic: string;
  phoneNumber: string;
  fatherName: string;
  fixedSalary: number;
  photoBase64?: string | null;
  hasProfileDoc: boolean;
}

export function buildMergedShepherdRows(
  shepherds: ShepherdProfile[],
  legacyNames: string[],
): MergedShepherdRow[] {
  const rows: MergedShepherdRow[] = [];
  const seenLower = new Set<string>();

  for (const sh of shepherds) {
    const cleanName = sh.name.trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    if (seenLower.has(key)) continue;
    seenLower.add(key);
    rows.push({
      id: sh.id,
      name: cleanName,
      cnic: (sh.cnic ?? '').trim(),
      phoneNumber: (sh.phoneNumber ?? '').trim(),
      fatherName: (sh.fatherName ?? '').trim(),
      fixedSalary: Number(sh.fixedSalary) || 0,
      photoBase64: sh.photoBase64 ?? null,
      hasProfileDoc: true,
    });
  }

  for (const rawName of legacyNames) {
    const cleanName = rawName.trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    if (seenLower.has(key)) continue;
    seenLower.add(key);
    rows.push({
      id: `legacy:${cleanName}`,
      name: cleanName,
      cnic: '',
      phoneNumber: '',
      fatherName: '',
      fixedSalary: 0,
      photoBase64: null,
      hasProfileDoc: false,
    });
  }

  return rows;
}

export const ShepherdEditorModal: React.FC<{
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
  onClose: () => void;
}> = ({ mode, initial, onClose }) => {
  const { s, registerShepherd, updateShepherd } = useFlock();
  const [name, setName] = useState(initial?.name ?? '');
  const [cnic, setCnic] = useState(initial?.cnic ?? '');
  const [phoneNumber, setPhoneNumber] = useState(initial?.phoneNumber ?? '');
  const [fatherName, setFatherName] = useState(initial?.fatherName ?? '');
  const [fixedSalary, setFixedSalary] = useState(
    initial?.fixedSalary ? String(initial.fixedSalary) : '',
  );
  const [photoBase64, setPhotoBase64] = useState<string | null>(initial?.photoBase64 ?? null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError(s.errorMissingShepherd);
      return;
    }
    setSaving(true);
    try {
      const ok =
        mode === 'create'
          ? await registerShepherd({
              name: cleanName,
              cnic: cnic.trim(),
              phoneNumber: phoneNumber.trim(),
              fatherName: fatherName.trim(),
              fixedSalary: Number(fixedSalary) || 0,
              photoBase64,
            })
          : await updateShepherd({
              shepherdId: initial?.shepherdId,
              previousName: initial?.name,
              name: cleanName,
              cnic: cnic.trim(),
              phoneNumber: phoneNumber.trim(),
              fatherName: fatherName.trim(),
              fixedSalary: Number(fixedSalary) || 0,
              photoBase64,
            });
      if (ok) {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--card)] rounded-t-3xl sm:rounded-3xl border border-[var(--outline)] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[var(--card)] border-b border-[var(--outline)] px-5 py-3.5 flex items-center justify-between z-10">
          <h3 className="font-bold text-base flex items-center gap-2">
            {mode === 'create' ? (
              <UserPlus className="w-4 h-4 text-[var(--emerald)]" />
            ) : (
              <Pencil className="w-4 h-4 text-[var(--emerald)]" />
            )}
            <span>
              {mode === 'create' ? s.registerShepherdTitle : s.editShepherdTitle}
            </span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.fieldShepherdName} *
            </label>
            <input
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={s.shepherdNameHint}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.shepherdFatherNameLabel}
            </label>
            <input
              type="text"
              maxLength={80}
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder={s.shepherdFatherNameHint}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.shepherdFixedSalaryLabel}
            </label>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              dir="ltr"
              maxLength={12}
              value={fixedSalary}
              onChange={(e) => setFixedSalary(sanitizeDecimalInput(e.target.value))}
              placeholder={s.shepherdFixedSalaryHint}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.shepherdCnicLabel}
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={30}
              value={cnic}
              onChange={(e) => setCnic(e.target.value)}
              placeholder={s.shepherdCnicHint}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.shepherdPhoneLabel}
            </label>
            <input
              type="tel"
              dir="ltr"
              maxLength={30}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder={s.shepherdPhoneHint}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.shepherdPhotoHeading}
            </label>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[var(--surface)] border border-[var(--outline)] flex items-center justify-center overflow-hidden shrink-0">
                {photoBase64 ? (
                  <img src={photoBase64} alt="Shepherd" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-7 h-7 text-[var(--muted)]" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] hover:bg-[var(--card-hi)] text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[var(--emerald)]" />
                  <span>{s.shepherdPhotoAddGallery}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoSelect}
                  />
                </label>
                {photoBase64 && (
                  <button
                    type="button"
                    onClick={() => setPhotoBase64(null)}
                    className="px-2.5 py-2 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold cursor-pointer"
                  >
                    {s.shepherdPhotoRemove}
                  </button>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-700 dark:text-red-300 font-medium">
              {error}
            </div>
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
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {saving ? s.loadingText : mode === 'create' ? s.saveEntry : s.updateEntry}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const ShepherdDeleteConfirmModal: React.FC<{
  target: {
    shepherdId?: string;
    shepherdName: string;
    cnic?: string;
    phoneNumber?: string;
  };
  onClose: () => void;
}> = ({ target, onClose }) => {
  const { s, entries, deleteShepherd } = useFlock();
  const [deleting, setDeleting] = useState(false);

  const linkedEntryCount = useMemo(() => {
    const key = target.shepherdName.trim().toLowerCase();
    if (!key) return 0;
    return entries.filter((e) => e.shepherdName.trim().toLowerCase() === key).length;
  }, [entries, target.shepherdName]);

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      const ok = await deleteShepherd({
        shepherdId: target.shepherdId,
        shepherdName: target.shepherdName,
      });
      if (ok) {
        onClose();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--card)] rounded-t-3xl sm:rounded-3xl border border-[var(--outline)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[var(--outline)] px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-bold text-base text-red-600 dark:text-red-400 flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            <span>{s.deleteShepherdTitle}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm font-medium">
            {s.deleteShepherdConfirmMsg.replace('%s', target.shepherdName)}
          </p>

          {(target.cnic || target.phoneNumber) && (
            <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-2.5 text-xs space-y-1 font-mono" dir="ltr">
              {target.cnic && <div>CNIC: {target.cnic}</div>}
              {target.phoneNumber && <div>Phone: {target.phoneNumber}</div>}
            </div>
          )}

          {linkedEntryCount > 0 && (
            <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              {s.deleteShepherdLedgerKeepNote.replace('%d', String(linkedEntryCount))}
            </p>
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
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirm()}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-red-600 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {s.deleteShepherdAction}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminShepherdManagerModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { s, isAdmin, activeFarm, shepherds } = useFlock();
  const [search, setSearch] = useState('');
  const [editorState, setEditorState] = useState<{
    mode: 'create' | 'edit';
    initial?: {
      shepherdId?: string;
      name: string;
      cnic?: string;
      phoneNumber?: string;
      fatherName?: string;
      fixedSalary?: number;
    };
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MergedShepherdRow | null>(null);

  const rows = useMemo(
    () => buildMergedShepherdRows(shepherds, activeFarm.shepherds),
    [shepherds, activeFarm.shepherds],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.cnic.toLowerCase().includes(q) ||
        r.phoneNumber.toLowerCase().includes(q),
    );
  }, [rows, search]);

  if (!isAdmin) return null;

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={onClose}
      >
        <div
          className="w-full sm:max-w-2xl bg-[var(--card)] rounded-t-3xl sm:rounded-3xl border border-[var(--outline)] max-h-[92vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 bg-[var(--card)] border-b border-[var(--outline)] px-5 py-3.5 flex items-center justify-between z-10">
            <div>
              <h3 className="font-bold text-base flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[var(--emerald)]" />
                <span>{s.manageShepherdsTitle}</span>
              </h3>
              <p className="text-[11px] text-[var(--muted)]">{s.manageShepherdsSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[var(--muted)]">
                {s.shepherdCountLabel.replace('%d', String(rows.length))}
              </span>
              <button
                type="button"
                onClick={() => setEditorState({ mode: 'create' })}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>{s.registerShepherdAction}</span>
              </button>
            </div>

            {rows.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--muted)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={s.shepherdDirectorySearchHint}
                  className="w-full ps-9 pe-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs"
                />
              </div>
            )}

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 text-xs text-[var(--muted)] text-center">
                {s.noShepherdsYet}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filtered.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-bold text-sm truncate">{row.name}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                        {row.cnic ? (
                          <span className="inline-flex items-center gap-1 font-mono" dir="ltr">
                            <CreditCard className="w-3.5 h-3.5 text-[var(--emerald)]" />
                            <span>{row.cnic}</span>
                          </span>
                        ) : null}
                        {row.phoneNumber ? (
                          <a
                            href={`tel:${row.phoneNumber.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 font-mono text-[var(--emerald)] hover:underline"
                            dir="ltr"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{row.phoneNumber}</span>
                          </a>
                        ) : null}
                        {!row.cnic && !row.phoneNumber && (
                          <span className="text-[11px] opacity-80">{s.shepherdNoDetailsHint}</span>
                        )}
                      </div>
                    </div>

                    <div className="w-full sm:w-auto grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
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
                            },
                          })
                        }
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                      >
                        <Pencil className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                        <span>{s.editShepherdAction}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-sm font-semibold cursor-pointer hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                        <span>{s.deleteShepherdAction}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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
    </>
  );
};
