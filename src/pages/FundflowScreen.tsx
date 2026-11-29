import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Calculator,
  Check,
  CheckCheck,
  CloudUpload,
  FileText,
  HelpCircle,
  Landmark,
  MessageSquareReply,
  PieChart,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AdminReviewMode } from '../components/ApprovalAndNotificationModals';
import { EntryModalSeed } from '../components/EntryModals';
import { LedgerEntryCard } from '../components/LedgerEntryCard';
import { BudgetAlertBanner, MonthlyBudgetCard } from '../components/MonthlyBudgetCard';
import { useFlock } from '../context/FlockContext';
import { getCategoryColor, getCategoryLabel, getSubCategoryLabel } from '../i18n/strings';
import {
  ApprovalStatus,
  EntryCategory,
  ExpenseSubCategory,
  LedgerEntry,
  NotificationType,
} from '../types/farm';
import { formatDateTime, formatPKR } from '../utils/farmCalculations';

interface FundflowScreenProps {
  onOpenEntryModal: (seed: EntryModalSeed) => void;
  onViewReceipt: (base64: string) => void;
  onOpenBudgetDialog: () => void;
  onOpenBackupDialog: () => void;
  onReviewEntry: (entry: LedgerEntry, mode: AdminReviewMode) => void;
  onReplyQuestion: (entry: LedgerEntry) => void;
  onOpenNotifications: () => void;
}

export const FundflowScreen: React.FC<FundflowScreenProps> = ({
  onOpenEntryModal,
  onViewReceipt,
  onOpenBudgetDialog,
  onOpenBackupDialog,
  onReviewEntry,
  onReplyQuestion,
  onOpenNotifications,
}) => {
  const {
    s,
    firebaseUser,
    isSyncing,
    isAdmin,
    isInvitedUserOnly,
    farms,
    activeFarm,
    entries,
    notifications,
    unreadNotificationCount,
    summary,
    monthlyBudgetStatus,
    setActiveRoute,
    selectFarm,
    syncNow,
    markNotificationRead,
    markAllNotificationsRead,
    restoreSafetyJson,
    signInWithGoogle,
  } = useFlock();

  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [userStatusFilter, setUserStatusFilter] = useState<ApprovalStatus | 'ALL'>('ALL');

  const getNotifMeta = (type: NotificationType) => {
    switch (type) {
      case NotificationType.QUESTION:
        return {
          badgeCls: 'border-amber-500/40 bg-amber-500/10',
          label: s.notifQuestionTitle,
          icon: <HelpCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0" />,
        };
      case NotificationType.REJECTED:
        return {
          badgeCls: 'border-red-500/40 bg-red-500/10',
          label: s.notifRejectedTitle,
          icon: <X className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />,
        };
      case NotificationType.USER_REPLY:
        return {
          badgeCls: 'border-sky-500/40 bg-sky-500/10',
          label: s.notifUserReplyTitle,
          icon: (
            <MessageSquareReply className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300 shrink-0" />
          ),
        };
      case NotificationType.NEW_ENTRY:
        return {
          badgeCls: 'border-[var(--emerald)]/40 bg-[var(--emerald-container)]/35',
          label: s.notifNewEntryTitle,
          icon: <Bell className="w-3.5 h-3.5 text-[var(--emerald)] shrink-0" />,
        };
      case NotificationType.APPROVED:
      default:
        return {
          badgeCls: 'border-emerald-500/40 bg-emerald-500/10',
          label: s.notifApprovedTitle,
          icon: <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        };
    }
  };

  if (!isAdmin) {
    const userVisibleEntries =
      userStatusFilter === 'ALL'
        ? entries
        : entries.filter((e) => e.approvalStatus === userStatusFilter);
    const unreadOrRecentNotifs = notifications.slice(0, 5);
    const questionEntries = entries.filter((e) => e.approvalStatus === ApprovalStatus.QUESTION);
    const pendingCount = entries.filter((e) => e.approvalStatus === ApprovalStatus.PENDING).length;
    const questionCount = questionEntries.length;
    const approvedCount = entries.filter((e) => e.approvalStatus === ApprovalStatus.APPROVED).length;
    const rejectedCount = entries.filter((e) => e.approvalStatus === ApprovalStatus.REJECTED).length;

    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-[var(--emerald)]">
              <ShieldAlert className="w-5 h-5" />
              <h2 className="text-lg font-bold">{s.userSideTitle}</h2>
              <span className="px-2.5 py-0.5 rounded-xl bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-xs font-semibold">
                {activeFarm.name}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {firebaseUser && (
                <button
                  type="button"
                  onClick={syncNow}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)] disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[var(--emerald)] ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  <span>{isSyncing ? s.cloudSyncingStatus : s.firebaseSyncMenu}</span>
                </button>
              )}
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-bold cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>
                    {s.notificationsTitle} ({unreadNotificationCount})
                  </span>
                </button>
              )}
            </div>
          </div>
          <p className="text-sm text-[var(--muted)] leading-relaxed">{s.userWorkspaceSubtitle}</p>
          {farms.length > 1 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {farms.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => selectFarm(f.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer ${
                    f.id === activeFarm.id
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--surface)] border-[var(--outline)]'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          )}
          {isInvitedUserOnly && (
            <p className="text-xs font-semibold text-[var(--emerald)]">
              {s.userAccountInvitedNotice}
              {firebaseUser?.email ? ` (${firebaseUser.email})` : ''}
            </p>
          )}
          {!firebaseUser && (
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-2.5">
              <p className="text-xs text-[var(--muted)]">{s.userSignInEmailToSyncPrompt}</p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-3 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer hover:opacity-95 shrink-0"
              >
                {s.signInCloudAction}
              </button>
            </div>
          )}
        </div>

        {/* User Notifications & Admin Questions Alert Panel */}
        {(unreadOrRecentNotifs.length > 0 || questionEntries.length > 0) && (
          <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--emerald)]" />
                <h3 className="text-sm font-bold">{s.notificationsTitle}</h3>
                {unreadNotificationCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 text-[11px] font-bold tabular-nums">
                    {unreadNotificationCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>{s.markAllReadAction}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="text-xs font-semibold text-[var(--emerald)] hover:underline cursor-pointer"
                >
                  {s.catAll} ({notifications.length})
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {unreadOrRecentNotifs.map((n) => {
                const linkedEntry = entries.find((e) => e.id === n.entryId);
                const meta = getNotifMeta(n.type);
                const isQuestion = n.type === NotificationType.QUESTION;

                return (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (!n.isRead) void markNotificationRead(n.id);
                    }}
                    className={`rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer ${meta.badgeCls} ${
                      !n.isRead ? 'ring-1 ring-[var(--emerald)]/40' : 'opacity-85'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        {meta.icon}
                        <span>{meta.label}</span>
                        <span className="text-[var(--muted)] font-normal">
                          · {formatDateTime(n.createdAtMillis)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold truncate">{n.entryTitle}</p>
                      {n.message && <p className="text-xs text-[var(--ink)]/85">{n.message}</p>}
                    </div>

                    {isQuestion &&
                      linkedEntry &&
                      linkedEntry.approvalStatus === ApprovalStatus.QUESTION && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void markNotificationRead(n.id);
                            onReplyQuestion(linkedEntry);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                        >
                          <MessageSquareReply className="w-3.5 h-3.5" />
                          {s.replyAndResubmitAction}
                        </button>
                      )}
                  </div>
                );
              })}

              {unreadOrRecentNotifs.length === 0 &&
                questionEntries.slice(0, 3).map((qe) => (
                  <div
                    key={qe.id}
                    className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        {s.notifQuestionTitle}
                      </p>
                      <p className="text-sm font-semibold truncate">{qe.title}</p>
                      {qe.adminNote && <p className="text-xs">{qe.adminNote}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => onReplyQuestion(qe)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <MessageSquareReply className="w-3.5 h-3.5" />
                      {s.replyAndResubmitAction}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* User Quick Add Data Section */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-[var(--muted)]">{s.userAddDataHeading}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.EXPENSE })}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 text-start hover:border-[var(--emerald)] cursor-pointer space-y-2"
            >
              <ArrowUpRight className="w-5 h-5 text-[#C04235]" />
              <p className="text-sm font-bold">{s.quickExpense}</p>
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.MEDICINE_VET })}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 text-start hover:border-[var(--emerald)] cursor-pointer space-y-2"
            >
              <Stethoscope className="w-5 h-5 text-[#1B6B8A]" />
              <p className="text-sm font-bold">{s.quickMedicine}</p>
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.LIVESTOCK_BUY })}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 text-start hover:border-[var(--emerald)] cursor-pointer space-y-2"
            >
              <ArrowDownLeft className="w-5 h-5 text-[#0E7466]" />
              <p className="text-sm font-bold">{s.quickLivestockTrade}</p>
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.SHEPHERD_SALARY })}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 text-start hover:border-[var(--emerald)] cursor-pointer space-y-2"
            >
              <Users className="w-5 h-5 text-[#3B5998]" />
              <p className="text-sm font-bold">{s.catShepherdSalary}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('counter')}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 text-start hover:border-[var(--emerald)] cursor-pointer space-y-2"
            >
              <Calculator className="w-5 h-5 text-[var(--emerald)]" />
              <p className="text-sm font-bold">{s.navCounter}</p>
            </button>
            <button
              type="button"
              onClick={() => setActiveRoute('reports')}
              className="rounded-2xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] p-4 text-start cursor-pointer space-y-2"
            >
              <FileText className="w-5 h-5" />
              <p className="text-sm font-bold">{s.openReportsBoldBtn}</p>
            </button>
          </div>
        </div>

        {/* User Entries & Status Filter */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold">
              {s.userMyEntriesHeading} ({entries.length})
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'ALL' as const, label: s.catAll, count: entries.length },
                { key: ApprovalStatus.PENDING, label: s.pendingApprovalBadge, count: pendingCount },
                { key: ApprovalStatus.QUESTION, label: s.questionBadge, count: questionCount },
                { key: ApprovalStatus.APPROVED, label: s.approvedBadge, count: approvedCount },
                { key: ApprovalStatus.REJECTED, label: s.rejectedBadge, count: rejectedCount },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setUserStatusFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border cursor-pointer tabular-nums ${
                    userStatusFilter === tab.key
                      ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                      : 'bg-[var(--card)] border-[var(--outline)]'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {userVisibleEntries.length === 0 ? (
            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-6 text-center space-y-1">
              <p className="text-sm font-semibold">{s.emptyEntriesTitle}</p>
              <p className="text-xs text-[var(--muted)]">{s.emptyEntriesBody}</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {userVisibleEntries.map((entry) => (
                <LedgerEntryCard
                  key={entry.id}
                  entry={entry}
                  s={s}
                  isAdmin={false}
                  onViewReceipt={onViewReceipt}
                  onReplyQuestion={onReplyQuestion}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const reviewQueueEntries = entries.filter(
    (e) =>
      e.approvalStatus === ApprovalStatus.PENDING ||
      e.approvalStatus === ApprovalStatus.QUESTION,
  );

  const breakdownCategories = [
    { cat: EntryCategory.EXPENSE, amount: summary.generalExpenses },
    { cat: EntryCategory.MEDICINE_VET, amount: summary.medicineVetExpenses },
    { cat: EntryCategory.LIVESTOCK_BUY, amount: summary.livestockBuyCost },
    { cat: EntryCategory.SHEPHERD_ADVANCE, amount: summary.shepherdAdvancesTotal },
    { cat: EntryCategory.SHEPHERD_SALARY, amount: summary.shepherdSalariesTotal },
  ];
  const maxCatAmount = Math.max(1, ...breakdownCategories.map((b) => b.amount));

  return (
    <div className="space-y-5">
      {/* Pastoral Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--outline)] bg-[#113F26] text-white shadow-sm">
        <img
          src="/img_flock_hero.jpg"
          alt={activeFarm.name}
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="relative z-10 p-5 sm:p-6 bg-gradient-to-br from-[#0F3822]/90 via-[#165634]/80 to-[#0C2B1A]/90 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-emerald-100/80 font-semibold">
                {activeFarm.name}
              </p>
              <p className="text-xs text-emerald-100/80">{s.kpiCashInHand}</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight">
                {formatPKR(summary.remainingCashBalance, s.currencyPrefix)}
              </h2>
            </div>

            <div className="rounded-2xl bg-white/12 backdrop-blur-xs border border-white/15 px-4 py-3 text-end">
              <p className="text-xs text-emerald-100/80">{s.currentFlock}</p>
              <p className="text-2xl font-extrabold tabular-nums">
                {summary.currentFlockCount}{' '}
                <span className="text-sm font-semibold">{s.sheepUnit}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 border-t border-white/15">
            <div>
              <p className="text-[11px] text-emerald-100/75">{s.ownerFundsReceived}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums">
                {formatPKR(summary.ownerFundsReceived, s.currencyPrefix)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-100/75">{s.totalSpent}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums">
                {formatPKR(summary.totalOutflows, s.currencyPrefix)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-100/75">{s.livestockSales}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums">
                {formatPKR(summary.livestockSalesRevenue, s.currencyPrefix)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-100/75">{s.kpiNetAssets}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums">
                {formatPKR(summary.netAssets, s.currencyPrefix)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Action Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <button
          type="button"
          onClick={() => setActiveRoute('reports')}
          className="col-span-2 sm:col-span-1 lg:col-span-2 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] px-4 py-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:opacity-95"
        >
          <Printer className="w-4 h-4" />
          {s.openReportsBoldBtn}
        </button>
        <button
          type="button"
          onClick={() => setActiveRoute('budget')}
          className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <PieChart className="w-4 h-4 text-[var(--amber)]" />
          {s.navBudget}
        </button>
        <button
          type="button"
          onClick={onOpenBackupDialog}
          className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <CloudUpload className="w-4 h-4 text-[var(--emerald)]" />
          {s.backupNow}
        </button>
        <button
          type="button"
          onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.OWNER_FUNDS })}
          className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <Wallet className="w-4 h-4 text-[#B57214]" />
          {s.quickOwnerFunds}
        </button>
        <button
          type="button"
          onClick={() => setActiveRoute('counter')}
          className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <Calculator className="w-4 h-4 text-[var(--emerald)]" />
          {s.navCounter}
        </button>
      </div>

      {/* Farm Switcher (when multiple farms exist) */}
      {farms.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {farms.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => selectFarm(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                f.id === activeFarm.id
                  ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                  : 'bg-[var(--card)] border-[var(--outline)]'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Admin Notifications Panel */}
      {notifications.length > 0 && (
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--emerald)]" />
              <h3 className="text-sm font-bold">{s.notificationsTitle}</h3>
              {unreadNotificationCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 text-[11px] font-bold tabular-nums">
                  {unreadNotificationCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{s.markAllReadAction}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNotifications}
                className="text-xs font-semibold text-[var(--emerald)] hover:underline cursor-pointer"
              >
                {s.catAll} ({notifications.length})
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {notifications.slice(0, 5).map((n) => {
              const linkedEntry = entries.find((e) => e.id === n.entryId);
              const meta = getNotifMeta(n.type);
              const canApproveQuick =
                linkedEntry &&
                (linkedEntry.approvalStatus === ApprovalStatus.PENDING ||
                  linkedEntry.approvalStatus === ApprovalStatus.QUESTION);

              return (
                <div
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead) void markNotificationRead(n.id);
                  }}
                  className={`rounded-2xl border p-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer ${meta.badgeCls} ${
                    !n.isRead ? 'ring-1 ring-[var(--emerald)]/40' : 'opacity-85'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {meta.icon}
                      <span>{meta.label}</span>
                      <span className="text-[var(--muted)] font-normal">
                        · {formatDateTime(n.createdAtMillis)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold truncate">{n.entryTitle}</p>
                    {n.message && <p className="text-xs text-[var(--ink)]/85">{n.message}</p>}
                  </div>

                  {canApproveQuick && linkedEntry && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void markNotificationRead(n.id);
                        onReviewEntry(linkedEntry, 'APPROVE');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {s.approveAction}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pending & Questioned Approvals Queue */}
      {reviewQueueEntries.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 space-y-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-5 h-5" />
              <h3 className="text-sm font-bold">
                {s.pendingApprovalsHeading.replace('%d', String(reviewQueueEntries.length))}
              </h3>
            </div>
            <p className="text-xs text-[var(--muted)]">{s.adminPendingSectionHint}</p>
          </div>
          <div className="space-y-2.5">
            {reviewQueueEntries.map((entry: LedgerEntry) => (
              <LedgerEntryCard
                key={entry.id}
                entry={entry}
                s={s}
                isAdmin={true}
                onEdit={(item) => onOpenEntryModal({ editingEntry: item })}
                onViewReceipt={onViewReceipt}
                onReviewEntry={onReviewEntry}
              />
            ))}
          </div>
        </div>
      )}

      <BudgetAlertBanner
        status={monthlyBudgetStatus}
        s={s}
        onOpenBudget={() => setActiveRoute('budget')}
      />

      <MonthlyBudgetCard
        status={monthlyBudgetStatus}
        s={s}
        isAdmin={true}
        onEditCaps={onOpenBudgetDialog}
      />

      {/* 8-KPI Financial Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: s.kpiOwnerCapital, value: formatPKR(summary.ownerFundsReceived, s.currencyPrefix) },
          { label: s.kpiLivestockInvestment, value: formatPKR(summary.livestockBuyCost, s.currencyPrefix) },
          { label: s.kpiOperatingExpenses, value: formatPKR(summary.totalOperatingExpenses, s.currencyPrefix) },
          { label: s.kpiTotalSales, value: formatPKR(summary.livestockSalesRevenue, s.currencyPrefix) },
          { label: s.kpiLoansGiven, value: formatPKR(summary.loansReceivableBalance, s.currencyPrefix) },
          { label: s.kpiLoansTaken, value: formatPKR(summary.loansPayableBalance, s.currencyPrefix) },
          { label: s.kpiInventoryValue, value: formatPKR(summary.livestockInventoryValue, s.currencyPrefix) },
          { label: s.outstandingAdvanceLabel, value: formatPKR(summary.shepherdAdvancesOutstanding, s.currencyPrefix) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-1"
          >
            <p className="text-xs text-[var(--muted)] font-medium">{kpi.label}</p>
            <p className="text-base sm:text-lg font-bold tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Balance Sheet & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-[var(--emerald)]" />
            <h3 className="text-sm font-bold">{s.balanceSheetHeading}</h3>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[var(--outline)]">
              <span className="text-[var(--muted)]">{s.totalAssetsLabel}</span>
              <span className="font-bold tabular-nums">
                {formatPKR(summary.totalAssets, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--outline)]">
              <span className="text-[var(--muted)]">{s.totalLiabilitiesLabel}</span>
              <span className="font-bold tabular-nums">
                {formatPKR(summary.totalLiabilities, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--outline)]">
              <span className="text-[var(--muted)]">{s.totalOwnerEquityLabel}</span>
              <span className="font-bold tabular-nums">
                {formatPKR(summary.totalOwnerEquity, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[var(--outline)]">
              <span className="text-[var(--muted)]">{s.retainedProfitLossLabel}</span>
              <span
                className={`font-bold tabular-nums ${
                  summary.retainedProfitLoss >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatPKR(summary.retainedProfitLoss, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] text-[var(--muted)] tabular-nums">
              <span>
                {s.openingFlockLabel}: {summary.openingFlockCount}
              </span>
              <span>
                {s.deathsCountLabel}: {summary.livestockDeathCount}
              </span>
              <span>
                {s.avgCostPerSheepLabel}: {formatPKR(summary.avgPurchaseCostPerSheep, s.currencyPrefix)}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3">
          <h3 className="text-sm font-bold">{s.totalSpent}</h3>
          <div className="space-y-2.5">
            {breakdownCategories.map(({ cat, amount }) => {
              const pct = Math.round((amount / maxCatAmount) * 100);
              const color = getCategoryColor(cat);
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{getCategoryLabel(cat, s)}</span>
                    <span className="font-bold tabular-nums">
                      {formatPKR(amount, s.currencyPrefix)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {summary.generalExpenses > 0 && (
            <div className="pt-2 border-t border-[var(--outline)] flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--muted)] tabular-nums">
              {Object.values(ExpenseSubCategory).map((sub) => {
                const amt = summary.farmExpenseSubTotals[sub] ?? 0;
                if (amt <= 0) return null;
                return (
                  <span key={sub}>
                    {getSubCategoryLabel(sub, s)}: {formatPKR(amt, s.currencyPrefix)}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Entries */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{s.recentEntries}</h3>
          <button
            type="button"
            onClick={() => setActiveRoute('ledger')}
            className="text-xs font-semibold text-[var(--emerald)] hover:underline cursor-pointer"
          >
            {s.catAll} ({entries.length})
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-6 text-center space-y-3">
            <p className="text-sm font-semibold">{s.emptyEntriesTitle}</p>
            <p className="text-xs text-[var(--muted)]">{s.emptyEntriesBody}</p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.EXPENSE })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {s.addEntryTitle}
              </button>
              <button
                type="button"
                onClick={() => restoreInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {s.restoreBackupFile}
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) await restoreSafetyJson(await f.text());
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {entries.slice(0, 10).map((entry) => (
              <LedgerEntryCard
                key={entry.id}
                entry={entry}
                s={s}
                isAdmin={true}
                onEdit={(item) => onOpenEntryModal({ editingEntry: item })}
                onViewReceipt={onViewReceipt}
                onReviewEntry={onReviewEntry}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
