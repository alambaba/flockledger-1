import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { AppRole } from '../types/farm';

export const GoogleSignInScreen: React.FC = () => {
  const {
    s,
    prefs,
    hasPinsConfigured,
    toggleLanguage,
    toggleTheme,
    signInWithGoogle,
    continueOffline,
    unlockWithPin,
    isSigningIn,
    authError,
  } = useFlock();

  const [showPinForm, setShowPinForm] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const handleEnterPinOption = () => {
    if (!hasPinsConfigured) {
      continueOffline();
      return;
    }
    setShowPinForm((v) => !v);
    setPinError(null);
    setPin('');
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await unlockWithPin(pin, undefined, true);
    if (!res.ok) {
      setPinError(res.error ?? s.invalidPinError);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--ink)]">
      <div className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Globe className="w-3.5 h-3.5" />
            {prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] cursor-pointer hover:bg-[var(--card-hi)]"
            aria-label={s.themeLabel}
          >
            {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="text-center space-y-3">
          <img
            src="/flock_icon_art.png"
            alt={s.appTitle}
            className="w-20 h-20 mx-auto rounded-2xl object-cover border border-[var(--outline)] shadow-sm"
          />
          <h1 className="text-2xl font-bold tracking-tight">{s.firebaseSignInTitle}</h1>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            {s.firebaseSignInSubtitle}
          </p>
        </div>

        {authError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            {authError}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={isSigningIn}
            onClick={signInWithGoogle}
            className="w-full py-3.5 px-4 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm flex items-center justify-center gap-2.5 cursor-pointer hover:opacity-95 disabled:opacity-60 transition"
          >
            <span>{isSigningIn ? s.signingInLabel : s.continueWithGoogleAction}</span>
          </button>

          <button
            type="button"
            onClick={handleEnterPinOption}
            className="w-full py-3 px-4 rounded-2xl border border-[var(--emerald)]/50 bg-[var(--emerald-container)] text-[var(--on-emerald-container)] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition"
          >
            <KeyRound className="w-4 h-4" />
            <span>{s.enterPinLoginAction}</span>
          </button>

          {showPinForm && hasPinsConfigured && (
            <form
              onSubmit={handlePinSubmit}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5"
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, ''));
                  setPinError(null);
                }}
                placeholder={s.enterPinHint}
                className="w-full px-3.5 py-2.5 text-center rounded-xl border border-[var(--outline)] bg-[var(--card)] text-base tracking-[0.35em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                required
              />
              {pinError && (
                <p className="text-xs text-red-600 dark:text-red-400 text-center font-medium">
                  {pinError}
                </p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-xs cursor-pointer hover:opacity-95 transition"
              >
                {s.unlockAction}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={continueOffline}
            className="w-full py-3 px-4 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-sm cursor-pointer hover:bg-[var(--card-hi)] transition"
          >
            {s.continueOfflineAction}
          </button>
        </div>

        <p className="text-xs text-center text-[var(--muted)] leading-relaxed">
          {s.offlineModeSubtitle}
        </p>
      </div>
    </div>
  );
};

export const PinSetupScreen: React.FC = () => {
  const { s, prefs, toggleLanguage, toggleTheme, setupPins } = useFlock();
  const [adminPin, setAdminPin] = useState('');
  const [caretakerPin, setCaretakerPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await setupPins(adminPin, caretakerPin);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--ink)]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] cursor-pointer"
          >
            {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="space-y-2 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold">{s.pinSetupTitle}</h1>
          <p className="text-xs text-[var(--muted)] leading-relaxed">{s.pinSetupSubtitle}</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.adminPinLabel}
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              value={adminPin}
              onChange={(e) => {
                setAdminPin(e.target.value.replace(/\D/g, ''));
                setError(null);
              }}
              className="w-full px-4 py-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              placeholder="••••"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.caretakerPinLabel}
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              value={caretakerPin}
              onChange={(e) => {
                setCaretakerPin(e.target.value.replace(/\D/g, ''));
                setError(null);
              }}
              className="w-full px-4 py-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              placeholder="••••"
              required
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPins((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPins ? 'Hide PINs' : 'Show PINs'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm cursor-pointer hover:opacity-95 transition"
        >
          {s.savePinsAction}
        </button>
      </form>
    </div>
  );
};

export const PinUnlockScreen: React.FC = () => {
  const {
    s,
    prefs,
    firebaseUser,
    canUnlockAdmin,
    toggleLanguage,
    toggleTheme,
    unlockWithPin,
    signOutGoogle,
  } = useFlock();

  const [selectedRole, setSelectedRole] = useState<AppRole>(
    canUnlockAdmin ? AppRole.ADMIN : AppRole.CARETAKER,
  );
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await unlockWithPin(pin, selectedRole);
    if (!res.ok) {
      setError(res.error ?? s.invalidPinError);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--ink)]">
      <form
        onSubmit={handleUnlock}
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] cursor-pointer"
          >
            {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="space-y-2 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold">{s.pinUnlockTitle}</h1>
          <p className="text-sm text-[var(--muted)]">{s.pinUnlockSubtitle}</p>
          {firebaseUser?.email && (
            <p className="text-xs text-[var(--muted)] flex items-center justify-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[var(--emerald)]" />
              <span>{firebaseUser.email}</span>
            </p>
          )}
        </div>

        {/* Strict Role Selector: Admin Side vs User Side */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!canUnlockAdmin}
            onClick={() => {
              setSelectedRole(AppRole.ADMIN);
              setError(null);
            }}
            className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              !canUnlockAdmin
                ? 'opacity-45 cursor-not-allowed bg-[var(--surface)] border-[var(--outline)] text-[var(--muted)]'
                : selectedRole === AppRole.ADMIN
                  ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)] cursor-pointer'
                  : 'bg-[var(--surface)] border-[var(--outline)] cursor-pointer hover:bg-[var(--card-hi)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">{s.adminSideTitle}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedRole(AppRole.CARETAKER);
              setError(null);
            }}
            className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              selectedRole === AppRole.CARETAKER
                ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">{s.userSideTitle}</span>
          </button>
        </div>

        {!canUnlockAdmin && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{s.adminOnlyRestrictedMsg}</span>
          </div>
        )}

        <div className="space-y-2">
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ''));
              setError(null);
            }}
            placeholder={
              selectedRole === AppRole.ADMIN ? s.adminPinLabel : s.caretakerPinLabel
            }
            className="w-full px-4 py-3.5 text-center rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-lg tracking-[0.35em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            required
          />
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 text-center">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm cursor-pointer hover:opacity-95 transition"
        >
          {s.unlockAction}
        </button>

        {firebaseUser && (
          <button
            type="button"
            onClick={signOutGoogle}
            className="w-full py-2 text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {s.firebaseSignOutAction}
          </button>
        )}
      </form>
    </div>
  );
};

export const UserChangePinScreen: React.FC = () => {
  const {
    s,
    prefs,
    toggleLanguage,
    toggleTheme,
    changeOwnUserPin,
    lockWorkspace,
  } = useFlock();
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await changeOwnUserPin(newPin, confirmPin);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--ink)]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] cursor-pointer"
          >
            {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="space-y-2 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center">
            <KeyRound className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold">{s.userChangePinTitle}</h1>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            {s.userChangePinSubtitle}
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.newUserPinLabel}
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              autoFocus
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, ''));
                setError(null);
              }}
              className="w-full px-4 py-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              placeholder="••••"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.confirmPinLabel}
            </label>
            <input
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={8}
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, ''));
                setError(null);
              }}
              className="w-full px-4 py-3 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              placeholder="••••"
              required
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPins((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPins ? 'Hide PINs' : 'Show PINs'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 text-center">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm cursor-pointer hover:opacity-95 transition"
        >
          {s.savePinsAction}
        </button>

        <button
          type="button"
          onClick={lockWorkspace}
          className="w-full py-2 text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          {s.switchUserLock}
        </button>
      </form>
    </div>
  );
};
