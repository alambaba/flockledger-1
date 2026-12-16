import React, { useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  HelpCircle,
  MessageSquareReply,
  Send,
  X,
} from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { LedgerEntry, NotificationType } from '../types/farm';
import { formatDateTime, formatPKR } from '../utils/farmCalculations';

export type AdminReviewMode = 'APPROVE' | 'REJECT' | 'QUESTION';

export const AdminReviewDialog: React.FC<{
  entry: LedgerEntry;
  mode: AdminReviewMode;
  onClose: () => void;
}> = ({ entry, mode, onClose }) => {
  const { s, approveEntry, rejectEntry, askQuestionOnEntry } = useFlock();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const title =
    mode === 'APPROVE'
      ? s.approveWithNoteTitle
      : mode === 'REJECT'
        ? s.rejectWithReasonTitle
        : s.askQuestionTitle;

  const placeholder =
    mode === 'APPROVE'
      ? s.approveNotePlaceholder
      : mode === 'REJECT'
        ? s.rejectReasonPlaceholder
        : s.askQuestionPlaceholder;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'QUESTION' && !text.trim()) {
      setError(s.questionRequiredError);
      return;
    }
    setBusy(true);
    try {
      if (mode === 'APPROVE') {
        await approveEntry(entry.id, text);
        onClose();
      } else if (mode === 'REJECT') {
        await rejectEntry(entry.id, text);
        onClose();
      } else {
        const ok = await askQuestionOnEntry(entry.id, text);
        if (ok) onClose();
      }
    } finally {
      setBusy(false);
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
          <h3 className="text-base sm:text-lg font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-sm">{entry.title}</span>
              <span className="font-bold tabular-nums text-[var(--emerald)]">
                {formatPKR(entry.amount, s.currencyPrefix)}
              </span>
            </div>
            {entry.createdByName && (
              <p className="text-[var(--muted)]">
                {s.loggedByPrefix} {entry.createdByName}
              </p>
            )}
            {entry.userReply && (
              <p className="pt-1 text-emerald-700 dark:text-emerald-300 font-medium">
                {s.userReplyLabel} {entry.userReply}
              </p>
            )}
          </div>

          <textarea
            rows={3}
            maxLength={400}
            autoFocus
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
            placeholder={placeholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
          />

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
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
              disabled={busy}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-60 ${
                mode === 'APPROVE'
                  ? 'bg-[var(--emerald)] text-[var(--on-emerald)]'
                  : mode === 'REJECT'
                    ? 'bg-red-600 text-white'
                    : 'bg-amber-600 text-white'
              }`}
            >
              {mode === 'APPROVE' && <Check className="w-4 h-4 shrink-0" />}
              {mode === 'REJECT' && <X className="w-4 h-4 shrink-0" />}
              {mode === 'QUESTION' && <HelpCircle className="w-4 h-4 shrink-0" />}
              <span>
                {mode === 'APPROVE'
                  ? s.approveAction
                  : mode === 'REJECT'
                    ? s.rejectAction
                    : s.askQuestionAction}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const UserReplyDialog: React.FC<{
  entry: LedgerEntry;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const { s, replyToQuestionEntry } = useFlock();
  const [replyText, setReplyText] = useState(entry.userReply || '');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setBusy(true);
    try {
      const ok = await replyToQuestionEntry(entry.id, replyText);
      if (ok) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--outline)]">
          <h3 className="text-base sm:text-lg font-bold">{s.replyModalTitle}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3 space-y-1 text-xs">
            <p className="font-bold text-sm">{entry.title}</p>
            <p className="text-[var(--muted)] tabular-nums">
              {s.currencyPrefix} {entry.amount.toLocaleString()}
              {entry.note ? ` · ${entry.note}` : ''}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-1">
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
              {s.adminQuestionLabel}
            </p>
            <p className="text-sm font-medium">{entry.adminNote}</p>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--muted)]">
              {s.userReplyLabel}
            </label>
            <textarea
              rows={3}
              maxLength={400}
              autoFocus
              required
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={s.replyPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]"
            />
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
              disabled={busy}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>{s.replyAndResubmitAction}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const NotificationsModal: React.FC<{
  onClose: () => void;
  onReplyQuestion: (entry: LedgerEntry) => void;
}> = ({ onClose, onReplyQuestion }) => {
  const {
    s,
    isAdmin,
    entries,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useFlock();

  const getTypeStyle = (type: NotificationType) => {
    switch (type) {
      case NotificationType.APPROVED:
        return {
          title: s.notifApprovedTitle,
          border: 'border-emerald-500/40 bg-emerald-500/5',
          iconBg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
          icon: <Check className="w-4 h-4" />,
        };
      case NotificationType.REJECTED:
        return {
          title: s.notifRejectedTitle,
          border: 'border-red-500/40 bg-red-500/5',
          iconBg: 'bg-red-500/15 text-red-700 dark:text-red-300',
          icon: <X className="w-4 h-4" />,
        };
      case NotificationType.QUESTION:
        return {
          title: s.notifQuestionTitle,
          border: 'border-amber-500/40 bg-amber-500/5',
          iconBg: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
          icon: <HelpCircle className="w-4 h-4" />,
        };
      case NotificationType.USER_REPLY:
        return {
          title: s.notifUserReplyTitle,
          border: 'border-sky-500/40 bg-sky-500/5',
          iconBg: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
          icon: <MessageSquareReply className="w-4 h-4" />,
        };
      case NotificationType.NEW_ENTRY:
        return {
          title: s.notifNewEntryTitle,
          border: 'border-[var(--outline)] bg-[var(--surface)]',
          iconBg: 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)]',
          icon: <Bell className="w-4 h-4" />,
        };
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] shadow-xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--outline)]">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[var(--emerald)]" />
            <h2 className="text-base font-bold">{s.notificationsTitle}</h2>
            {unreadNotificationCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[var(--emerald)] text-[var(--on-emerald)] text-[11px] font-bold tabular-nums">
                {unreadNotificationCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs sm:text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
              >
                <CheckCheck className="w-4 h-4 shrink-0" />
                <span>{s.markAllReadAction}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-xl hover:bg-[var(--card-hi)] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--muted)]">
              {s.noNotificationsYet}
            </div>
          ) : (
            notifications.map((n) => {
              const style = getTypeStyle(n.type);
              const linkedEntry = entries.find((e) => e.id === n.entryId);
              const canReply =
                !isAdmin &&
                n.type === NotificationType.QUESTION &&
                linkedEntry &&
                linkedEntry.approvalStatus === 'QUESTION';

              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead) void markNotificationRead(n.id);
                  }}
                  className={`rounded-2xl border p-3.5 space-y-1.5 transition cursor-pointer ${style.border} ${
                    !n.isRead ? 'ring-1 ring-[var(--emerald)]/40' : 'opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${style.iconBg}`}
                      >
                        {style.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold flex items-center gap-1.5">
                          <span>{style.title}</span>
                          {!n.isRead && (
                            <span className="w-2 h-2 rounded-full bg-[var(--emerald)] inline-block" />
                          )}
                        </p>
                        <p className="text-sm font-semibold truncate">{n.entryTitle}</p>
                      </div>
                    </div>
                    <div className="text-end shrink-0">
                      {n.entryAmount > 0 && (
                        <p className="text-xs font-bold tabular-nums">
                          {formatPKR(n.entryAmount, s.currencyPrefix)}
                        </p>
                      )}
                      <p className="text-[10px] text-[var(--muted)]">
                        {formatDateTime(n.createdAtMillis)}
                      </p>
                    </div>
                  </div>

                  {n.message && (
                    <p className="text-xs text-[var(--ink)]/90 ps-9 leading-relaxed">
                      {n.message}
                    </p>
                  )}

                  {canReply && linkedEntry && (
                    <div className="pt-1.5 sm:ps-9">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void markNotificationRead(n.id);
                          onClose();
                          onReplyQuestion(linkedEntry);
                        }}
                        className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer hover:opacity-95"
                      >
                        <MessageSquareReply className="w-4 h-4 shrink-0" />
                        <span>{s.replyAndResubmitAction}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
