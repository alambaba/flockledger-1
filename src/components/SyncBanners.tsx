import React from 'react';
import { AlertCircle, CloudUpload, Copy, RefreshCw } from 'lucide-react';
import { useFlock } from '../context/FlockContext';

/** Sign-in, invite and pending-upload warnings, shared by both sides. */
export const SyncBanners: React.FC = () => {
  const {
    s,
    firebaseUser,
    isSigningIn,
    isSyncing,
    isAdmin,
    isWaitingForAdminInvite,
    pendingUploadCount,
    syncNow,
    signInWithGoogle,
    refreshAuthUser,
    showToast,
  } = useFlock();

  return (
    <>
      {/* Offline / Unverified Sync Warning Banner */}
      {(!firebaseUser || !firebaseUser.emailVerified) && (
        <div className="rounded-3xl border border-amber-500/50 bg-amber-500/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 leading-relaxed">
              {!firebaseUser
                ? isAdmin
                  ? s.offlineNotSyncedAdminWarning
                  : s.offlineNotSyncedUserWarning
                : s.emailVerificationNeededMsg}
            </p>
          </div>
          <button
            type="button"
            disabled={isSigningIn}
            onClick={firebaseUser ? refreshAuthUser : signInWithGoogle}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold shrink-0 cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            <CloudUpload className="w-4 h-4 shrink-0" />
            <span>
              {firebaseUser ? s.refreshVerificationAction : s.signInAndSyncNowAction}
            </span>
          </button>
        </div>
      )}

      {/* Waiting for Admin Invite Card */}
      {isWaitingForAdminInvite && firebaseUser?.email && (
        <div className="rounded-3xl border border-amber-500/45 bg-amber-500/10 p-4 space-y-2.5 text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="text-xs sm:text-sm font-bold">{s.waitingInviteTitle}</p>
              <p className="text-xs leading-relaxed">{s.waitingInviteBody}</p>
              <p className="font-mono text-xs font-semibold break-all select-all">
                {firebaseUser.email}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!firebaseUser?.email) return;
                try {
                  await navigator.clipboard.writeText(firebaseUser.email);
                  showToast(s.pathCopiedMsg);
                } catch {
                  showToast(firebaseUser.email);
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-2xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
            >
              <Copy className="w-4 h-4 shrink-0" />
              <span>{s.copyMyGmailAction}</span>
            </button>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void syncNow()}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer hover:opacity-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{s.checkAdminInviteAction}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pending Cloud Uploads Banner */}
      {firebaseUser?.emailVerified && pendingUploadCount > 0 && (
        <div className="rounded-3xl border border-amber-500/45 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
            <CloudUpload className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="tabular-nums">
              {s.pendingUploadsLabel}: {pendingUploadCount}
            </span>
          </div>
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => void syncNow()}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold shrink-0 cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{s.uploadPendingNowAction.replace('%d', String(pendingUploadCount))}</span>
          </button>
        </div>
      )}
    </>
  );
};
