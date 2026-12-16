import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import {
  AppSignatureInfo,
  getNativeAppSignatures,
} from '../services/nativeGoogleAuth';

export const GoogleSignInScreen: React.FC = () => {
  const {
    s,
    prefs,
    firebaseUser,
    needsUserPinCreation,
    toggleLanguage,
    toggleTheme,
    signInWithGoogle,
    signInWithEmailPassword,
    signUpWithEmailPassword,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
    signOutGoogle,
    continueOffline,
    unlockWithPin,
    showToast,
    isSigningIn,
    authError,
    androidSha1Hint,
    unauthorizedDomainHint,
  } = useFlock();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [showPinForm, setShowPinForm] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [nativeSig, setNativeSig] = useState<AppSignatureInfo | null>(null);

  useEffect(() => {
    let mounted = true;
    void getNativeAppSignatures().then((sig) => {
      if (mounted && sig) setNativeSig(sig);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (androidSha1Hint || unauthorizedDomainHint) {
      setShowEmailForm(true);
    }
  }, [androidSha1Hint, unauthorizedDomainHint]);

  const resolvedSha1 = androidSha1Hint || nativeSig?.sha1 || '';

  const handleCopySha1 = async (value = resolvedSha1) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      showToast(s.pathCopiedMsg);
    } catch {
      showToast(value);
    }
  };

  const handleCopyDomain = async () => {
    if (!unauthorizedDomainHint) return;
    try {
      await navigator.clipboard.writeText(unauthorizedDomainHint);
      showToast(s.pathCopiedMsg);
    } catch {
      showToast(unauthorizedDomainHint);
    }
  };

  const handleEnterPinOption = () => {
    setShowPinForm((v) => !v);
    setPinError(null);
    setPin('');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSigningIn) return;
    if (emailMode === 'signup') {
      await signUpWithEmailPassword(email, password);
    } else {
      await signInWithEmailPassword(email, password);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await unlockWithPin(pin, undefined, true);
    if (!res.ok) {
      setPinError(res.error ?? s.invalidPinError);
      setPin('');
    }
  };

  const needsEmailVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--ink)]">
      <div className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-6 sm:p-7 shadow-sm space-y-5 overflow-hidden relative">
        <div className="ajrak-band absolute inset-x-0 top-0" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer hover:bg-[var(--card-hi)]"
            aria-label={s.themeLabel}
          >
            {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="text-center space-y-2.5">
          <img
            src="/flock_icon_art.png?v=9"
            alt={s.appTitle}
            referrerPolicy="no-referrer"
            className="w-20 h-20 mx-auto rounded-full object-cover border border-[var(--outline)] shadow-sm"
          />
          <h1 className="text-2xl font-bold tracking-tight">{s.firebaseSignInTitle}</h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            {s.firebaseSignInSubtitle}
          </p>
        </div>

        {authError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300 space-y-2">
            <p className="leading-relaxed break-words">{authError}</p>
            {resolvedSha1 && (
              <div
                dir="ltr"
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 space-y-1.5 text-left"
              >
                {nativeSig?.packageName && (
                  <p className="font-mono break-all font-semibold">
                    {nativeSig.packageName}
                  </p>
                )}
                <p className="font-mono break-all select-all">{resolvedSha1}</p>
                <button
                  type="button"
                  onClick={() => void handleCopySha1(resolvedSha1)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--outline)] text-[var(--ink)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.androidSha1CopyLabel}</span>
                </button>
              </div>
            )}
            {unauthorizedDomainHint && (
              <div
                dir="ltr"
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-900 dark:text-amber-200 space-y-1.5 text-left"
              >
                <p className="font-mono break-all select-all">{unauthorizedDomainHint}</p>
                <button
                  type="button"
                  onClick={() => void handleCopyDomain()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--card)] border border-[var(--outline)] text-[var(--ink)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.copyDomainAction}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {needsEmailVerification ? (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <p className="font-bold break-all">{firebaseUser?.email}</p>
                <p>{s.emailVerificationNeededMsg}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshAuthUser}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:opacity-95"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>{s.refreshVerificationAction}</span>
            </button>
            <button
              type="button"
              onClick={resendVerificationEmail}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-[var(--outline)] bg-[var(--card)] font-semibold text-sm cursor-pointer hover:bg-[var(--card-hi)]"
            >
              {s.resendVerificationAction}
            </button>
            <button
              type="button"
              onClick={signOutGoogle}
              className="w-full min-h-[40px] py-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {s.firebaseSignOutAction}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={signInWithGoogle}
              className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 cursor-pointer hover:opacity-95 disabled:opacity-60 transition shadow-sm"
            >
              <span>{isSigningIn ? s.signingInLabel : s.continueWithGoogleAction}</span>
            </button>

            <div className="rounded-2xl border border-[var(--emerald)]/30 bg-[var(--emerald-container)]/40 px-3.5 py-3 text-xs text-[var(--ink)] space-y-1.5 leading-relaxed">
              <p className="font-medium">{s.dualAccountStepAdmin}</p>
              <p className="font-medium border-t border-[var(--emerald)]/20 pt-1.5">
                {s.dualAccountStepUser}
              </p>
            </div>

            <button
              type="button"
              onClick={handleEnterPinOption}
              className="w-full min-h-[46px] py-3 px-4 rounded-2xl border border-[var(--emerald)]/50 bg-[var(--emerald-container)] text-[var(--on-emerald-container)] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{s.enterPinLoginAction}</span>
            </button>

            {showPinForm && (
              <form
                onSubmit={handlePinSubmit}
                className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5"
              >
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{s.offlinePinSyncWarning}</span>
                </div>
                {needsUserPinCreation && (
                  <p className="text-[11px] text-[var(--muted)] text-center leading-relaxed">
                    {s.userCreatePinPrompt}
                  </p>
                )}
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
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm cursor-pointer hover:opacity-95 transition"
                >
                  {s.unlockAction}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={continueOffline}
              className="w-full min-h-[46px] py-3 px-4 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-sm cursor-pointer hover:bg-[var(--card-hi)] transition"
            >
              {s.continueOfflineAction}
            </button>

            <button
              type="button"
              onClick={() => setShowEmailForm((v) => !v)}
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl border border-[var(--outline)] bg-transparent text-[var(--muted)] hover:text-[var(--ink)] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{s.emailLoginOptionalToggle}</span>
            </button>

            {showEmailForm && (
              <form
                onSubmit={handleEmailSubmit}
                className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                  <Mail className="w-4 h-4 text-[var(--emerald)]" />
                  <span>{s.emailLoginHeading}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEmailMode('signin')}
                    className={`min-h-[42px] py-2 px-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition ${
                      emailMode === 'signin'
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--card)] text-[var(--ink)] border-[var(--outline)]'
                    }`}
                  >
                    {s.emailSignInTabLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailMode('signup')}
                    className={`min-h-[42px] py-2 px-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition ${
                      emailMode === 'signup'
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--card)] text-[var(--ink)] border-[var(--outline)]'
                    }`}
                  >
                    {s.emailSignUpTabLabel}
                  </button>
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alamnizamani@gmail.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                  required
                />
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={s.passwordInputLabel}
                    autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                    minLength={emailMode === 'signup' ? 6 : undefined}
                    className="w-full px-3.5 py-2.5 pe-10 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 end-2.5 flex items-center text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full min-h-[44px] py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm cursor-pointer hover:opacity-95 disabled:opacity-60 transition"
                >
                  {isSigningIn
                    ? s.signingInLabel
                    : emailMode === 'signup'
                      ? s.signUpWithEmailAction
                      : s.signInWithEmailAction}
                </button>
                {emailMode === 'signin' && (
                  <button
                    type="button"
                    disabled={!email.trim() || isSigningIn}
                    onClick={() => void sendPasswordReset(email)}
                    className="w-full min-h-[38px] py-1.5 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--emerald)] disabled:opacity-50 cursor-pointer"
                  >
                    {s.forgotPasswordAction}
                  </button>
                )}
              </form>
            )}

          </div>
        )}

        <p className="text-xs text-center text-[var(--muted)] leading-relaxed">
          {s.offlineModeSubtitle}
        </p>

        {nativeSig && (
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 text-[10px] text-[var(--muted)] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{s.androidAppSignatureLabel}</span>
              {nativeSig.sha1 && (
                <button
                  type="button"
                  onClick={() => void handleCopySha1(nativeSig.sha1)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--outline)] bg-[var(--card)] text-xs text-[var(--emerald)] font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.androidSha1CopyLabel}</span>
                </button>
              )}
            </div>
            <p dir="ltr" className="font-mono break-all text-[var(--ink)] text-left">
              {nativeSig.packageName}
            </p>
            {nativeSig.sha1 && (
              <p dir="ltr" className="font-mono break-all select-all text-left">
                {nativeSig.sha1}
              </p>
            )}
          </div>
        )}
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
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-5 overflow-hidden relative"
      >
        <div className="ajrak-band absolute inset-x-0 top-0" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer"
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
          className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm sm:text-base cursor-pointer hover:opacity-95 transition"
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
    needsUserPinCreation,
    isWaitingForAdminInvite,
    isSigningIn,
    isSyncing,
    cloudSyncError,
    toggleLanguage,
    toggleTheme,
    unlockWithPin,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
    showToast,
  } = useFlock();

  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCopyUserGmail = async () => {
    if (!firebaseUser?.email) return;
    try {
      await navigator.clipboard.writeText(firebaseUser.email);
      showToast(s.pathCopiedMsg);
    } catch {
      showToast(firebaseUser.email);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await unlockWithPin(pin);
      if (!res.ok) {
        setError(res.error ?? s.invalidPinError);
        setPin('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--ink)]">
      <form
        onSubmit={handleUnlock}
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-5 overflow-hidden relative"
      >
        <div className="ajrak-band absolute inset-x-0 top-0" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer"
          >
            {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="space-y-2 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold">
            {isWaitingForAdminInvite ? s.waitingInviteTitle : s.enterPinLoginAction}
          </h1>
          {!isWaitingForAdminInvite && needsUserPinCreation && (
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {s.userCreatePinPrompt}
            </p>
          )}
          {firebaseUser?.email && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5 break-all">
                <UserCheck className="w-3.5 h-3.5 text-[var(--emerald)] shrink-0" />
                <span>{firebaseUser.email}</span>
              </span>
              {!cloudSyncError && !isWaitingForAdminInvite && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void syncNow()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] cursor-pointer hover:bg-[var(--card-hi)] disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? s.cloudSyncingStatus : s.cloudSyncRetryAction}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {isWaitingForAdminInvite && firebaseUser?.email && (
          <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-3.5 space-y-2.5 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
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
                onClick={() => void handleCopyUserGmail()}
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

        {!isWaitingForAdminInvite && (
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
              placeholder={s.enterPinHint}
              className="w-full px-4 py-3.5 text-center rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-lg tracking-[0.35em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
              required
            />
          </div>
        )}

        {firebaseUser && cloudSyncError && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-2">
            <p className="leading-relaxed break-words">
              {s.cloudSyncErrorPrefix} {cloudSyncError}
            </p>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void syncNow()}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--card)] border border-[var(--outline)] text-[var(--ink)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)] disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{s.cloudSyncRetryAction}</span>
            </button>
          </div>
        )}

        {error && !isWaitingForAdminInvite && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 text-center">
            {error}
          </div>
        )}

        {!isWaitingForAdminInvite && (
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm sm:text-base cursor-pointer hover:opacity-95 disabled:opacity-60 transition"
          >
            {s.unlockAction}
          </button>
        )}

        {!firebaseUser && (
          <div className="space-y-2.5 pt-1">
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>{s.offlinePinSyncWarning}</span>
            </div>
            <button
              type="button"
              disabled={isSigningIn}
              onClick={signInWithGoogle}
              className="w-full min-h-[48px] py-3 px-4 rounded-2xl border border-[var(--emerald)]/50 bg-[var(--emerald-container)] text-[var(--on-emerald-container)] font-semibold text-sm cursor-pointer hover:opacity-95 disabled:opacity-60 transition"
            >
              {isSigningIn ? s.signingInLabel : s.continueWithGoogleAction}
            </button>
          </div>
        )}

        {firebaseUser && (
          <button
            type="button"
            onClick={signOutGoogle}
            className="w-full min-h-[40px] py-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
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
        className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-7 shadow-sm space-y-5 overflow-hidden relative"
      >
        <div className="ajrak-band absolute inset-x-0 top-0" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{prefs.language === 'sd' ? s.switchToEnglish : s.switchToSindhi}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center cursor-pointer"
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
          className="w-full min-h-[48px] py-3.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold text-sm sm:text-base cursor-pointer hover:opacity-95 transition"
        >
          {s.savePinsAction}
        </button>

        <button
          type="button"
          onClick={lockWorkspace}
          className="w-full min-h-[40px] py-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          {s.switchUserLock}
        </button>
      </form>
    </div>
  );
};
