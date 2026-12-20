import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Calculator,
  Camera,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  ImagePlus,
  Landmark,
  MessageSquareReply,
  PieChart,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { AdminReviewMode } from '../components/ApprovalAndNotificationModals';
import { EntryModalSeed } from '../components/EntryModals';
import { LedgerEntryCard } from '../components/LedgerEntryCard';
import { ShepherdCardsStrip } from '../components/ShepherdCards';
import { BudgetAlertBanner, MonthlyBudgetCard } from '../components/MonthlyBudgetCard';
import { useFlock } from '../context/FlockContext';
import {
  getCategoryColor,
  getCategoryLabel,
  getLandSubCategoryLabel,
  getSubCategoryLabel,
} from '../i18n/strings';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import {
  ApprovalStatus,
  DashboardEntryFilterMode,
  EntryCategory,
  ExpenseSubCategory,
  LandExpenseSubCategory,
  LedgerEntry,
  NotificationType,
} from '../types/farm';
import {
  filterEntriesByPeriod,
  formatDateTime,
  formatMonthYear,
  formatPKR,
  formatWeekRange,
  fromDateInputValue,
  toDateInputValue,
} from '../utils/farmCalculations';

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
    prefs,
    firebaseUser,
    isSigningIn,
    isSyncing,
    isAdmin,
    isWaitingForAdminInvite,
    pendingUploadCount,
    farms,
    activeFarm,
    entries,
    notifications,
    unreadNotificationCount,
    flockPhotos,
    summary,
    monthlyBudgetStatus,
    setActiveRoute,
    selectFarm,
    syncNow,
    approveAllPending,
    markNotificationRead,
    markAllNotificationsRead,
    restoreSafetyJson,
    signInWithGoogle,
    refreshAuthUser,
    addFlockPhoto,
    deleteFlockPhoto,
    setDashboardHeroImage,
    showToast,
  } = useFlock();

  const restoreInputRef = useRef<HTMLInputElement>(null);
  const flockCameraInputRef = useRef<HTMLInputElement>(null);
  const flockGalleryInputRef = useRef<HTMLInputElement>(null);
  const heroBgInputRef = useRef<HTMLInputElement>(null);
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | 'ALL'>('ALL');
  const [showAdminEntries, setShowAdminEntries] = useState(false);
  const [periodFilter, setPeriodFilter] = useState<DashboardEntryFilterMode>('ALL');
  const nowInitial = useMemo(() => new Date(), []);
  const [filterYear, setFilterYear] = useState(nowInitial.getFullYear());
  const [filterMonth, setFilterMonth] = useState(nowInitial.getMonth());
  const [weekAnchorMillis, setWeekAnchorMillis] = useState(() => Date.now());
  const [customStartStr, setCustomStartStr] = useState(() =>
    toDateInputValue(new Date(nowInitial.getFullYear(), nowInitial.getMonth(), 1).getTime()),
  );
  const [customEndStr, setCustomEndStr] = useState(() => toDateInputValue(Date.now()));
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const handleFlockPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const base64 = await compressImageFileToBase64(file, {
        maxChars: 180_000,
        maxDimension: 1024,
      });
      await addFlockPhoto(base64);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleHeroBgPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const base64 = await compressImageFileToBase64(file, {
      maxChars: 240_000,
      maxDimension: 1280,
    });
    setDashboardHeroImage(toImageSrc(base64));
  };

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

  const reviewQueueEntries = entries.filter(
    (e) =>
      e.approvalStatus === ApprovalStatus.PENDING ||
      e.approvalStatus === ApprovalStatus.QUESTION,
  );
  const questionEntries = entries.filter((e) => e.approvalStatus === ApprovalStatus.QUESTION);

  const periodFilteredEntries = useMemo(
    () =>
      filterEntriesByPeriod({
        entries,
        mode: periodFilter,
        weekAnchorMillis,
        year: filterYear,
        monthZeroBased: filterMonth,
        customStartMillis: fromDateInputValue(customStartStr),
        customEndMillis: fromDateInputValue(customEndStr),
      }),
    [entries, periodFilter, weekAnchorMillis, filterYear, filterMonth, customStartStr, customEndStr],
  );

  const pendingCount = periodFilteredEntries.filter(
    (e) => e.approvalStatus === ApprovalStatus.PENDING,
  ).length;
  const questionCount = periodFilteredEntries.filter(
    (e) => e.approvalStatus === ApprovalStatus.QUESTION,
  ).length;
  const approvedCount = periodFilteredEntries.filter(
    (e) => e.approvalStatus === ApprovalStatus.APPROVED,
  ).length;
  const rejectedCount = periodFilteredEntries.filter(
    (e) => e.approvalStatus === ApprovalStatus.REJECTED,
  ).length;

  const filteredEntries =
    statusFilter === 'ALL'
      ? periodFilteredEntries
      : periodFilteredEntries.filter((e) => e.approvalStatus === statusFilter);
  const unreadOrRecentNotifs = notifications.slice(0, 5);
  const entriesExpanded = !isAdmin || showAdminEntries;

  const stepFilterMonth = (delta: number) => {
    const next = new Date(filterYear, filterMonth + delta, 1);
    setFilterYear(next.getFullYear());
    setFilterMonth(next.getMonth());
  };

  const stepFilterWeek = (deltaWeeks: number) => {
    setWeekAnchorMillis((prev) => prev + deltaWeeks * 7 * 24 * 60 * 60 * 1000);
  };

  const breakdownCategories = [
    { cat: EntryCategory.EXPENSE, amount: summary.generalExpenses },
    { cat: EntryCategory.MEDICINE_VET, amount: summary.medicineVetExpenses },
    { cat: EntryCategory.LIVESTOCK_BUY, amount: summary.livestockBuyCost },
    { cat: EntryCategory.SHEPHERD_ADVANCE, amount: summary.shepherdAdvancesTotal },
    { cat: EntryCategory.SHEPHERD_SALARY, amount: summary.shepherdSalariesTotal },
  ];
  const maxCatAmount = Math.max(1, ...breakdownCategories.map((b) => b.amount));

  const renderFlockPhotosCard = (showSyncIconButton: boolean) => (
    <div className="rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Camera className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <h3 className="text-sm sm:text-base font-bold truncate">{s.flockPhotosTitle}</h3>
          {flockPhotos.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-[11px] font-bold tabular-nums">
              {flockPhotos.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => flockCameraInputRef.current?.click()}
            disabled={isUploadingPhoto}
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer hover:opacity-95 disabled:opacity-60"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>{s.takePhotoCamera}</span>
          </button>

          <button
            type="button"
            onClick={() => flockGalleryInputRef.current?.click()}
            disabled={isUploadingPhoto}
            title={s.pickFromGallery}
            aria-label={s.pickFromGallery}
            className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center hover:bg-[var(--card-hi)] cursor-pointer disabled:opacity-60"
          >
            <ImagePlus className="w-4 h-4 text-[var(--emerald)]" />
          </button>

          {showSyncIconButton &&
            (firebaseUser ? (
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                title={s.firebaseSyncMenu}
                aria-label={s.firebaseSyncMenu}
                className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center hover:bg-[var(--card-hi)] cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 text-[var(--emerald)] ${isSyncing ? 'animate-spin' : ''}`}
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                title={s.signInCloudAction}
                aria-label={s.signInCloudAction}
                className="w-10 h-10 rounded-xl border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center hover:bg-[var(--card-hi)] cursor-pointer"
              >
                <CloudUpload className="w-4 h-4 text-[var(--emerald)]" />
              </button>
            ))}
        </div>
      </div>

      {flockPhotos.length === 0 ? (
        <button
          type="button"
          onClick={() => flockCameraInputRef.current?.click()}
          disabled={isUploadingPhoto}
          className="w-full min-h-[56px] rounded-2xl border border-dashed border-[var(--outline)] bg-[var(--surface)] py-5 px-4 flex items-center justify-center gap-2 text-sm font-semibold text-[var(--muted)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] cursor-pointer disabled:opacity-60"
        >
          <Camera className="w-4 h-4 shrink-0" />
          <span>{s.flockPhotosEmpty}</span>
        </button>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {flockPhotos.map((photo) => {
            const imgSrc = toImageSrc(photo.imageBase64);
            if (!imgSrc) return null;
            const canDelete = isAdmin;

            return (
              <div
                key={photo.id}
                onClick={() => onViewReceipt(imgSrc)}
                className="relative group rounded-2xl overflow-hidden border border-[var(--outline)] bg-[var(--surface)] aspect-square cursor-pointer"
              >
                <img
                  src={imgSrc}
                  alt={photo.caption || s.flockPhotosTitle}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-black/60 px-1.5 py-0.5 text-[10px] text-white truncate">
                  {formatDateTime(photo.createdAtMillis)}
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void deleteFlockPhoto(photo.id);
                    }}
                    title={s.deleteEntry}
                    aria-label={s.deleteEntry}
                    className="absolute top-1.5 end-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const customHeroBg = toImageSrc(prefs.dashboardHeroImage);

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      <input
        ref={flockCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFlockPhotoPick}
      />
      <input
        ref={flockGalleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFlockPhotoPick}
      />
      <input
        ref={heroBgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleHeroBgPick}
      />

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

      {/* Pastoral Hero Banner (Fund Flow Top Card) */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--hero-line)] bg-transparent text-[var(--hero-ink)] min-w-0">
        <div className="ajrak-band relative z-20" aria-hidden="true" />
        <img
          src={customHeroBg ?? '/img_flock_hero.jpg'}
          alt={activeFarm.name}
          className={`absolute inset-0 w-full h-full object-cover ${customHeroBg ? 'opacity-100' : 'opacity-30'}`}
        />
        <div className="relative z-10 p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1 rounded-2xl bg-[var(--hero-glass)] backdrop-blur-sm border border-[var(--hero-line)] p-3">
              <p className="text-sm text-[var(--hero-muted)] font-semibold truncate">
                {activeFarm.name}
              </p>
              <p className="text-xs text-[var(--hero-muted)]">{s.kpiCashInHand}</p>
              <h2 className="text-2xl sm:text-4xl font-extrabold tabular-nums tracking-tight break-words">
                {formatPKR(summary.remainingCashBalance, s.currencyPrefix)}
              </h2>
            </div>

            <div className="rounded-2xl bg-[var(--hero-glass)] backdrop-blur-sm border border-[var(--hero-line)] px-3.5 py-2.5 sm:px-4 sm:py-3 text-end shrink-0">
              <p className="text-xs text-[var(--hero-muted)]">{s.currentFlock}</p>
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums">
                {summary.currentFlockCount}{' '}
                <span className="text-sm font-semibold">{s.sheepUnit}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-2xl bg-[var(--hero-glass)] backdrop-blur-sm border border-[var(--hero-line)]">
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--hero-muted)] truncate">{s.ownerFundsReceived}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums break-words">
                {formatPKR(summary.ownerFundsReceived, s.currencyPrefix)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--hero-muted)] truncate">{s.totalSpent}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums break-words">
                {formatPKR(summary.totalOutflows, s.currencyPrefix)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--hero-muted)] truncate">{s.livestockSales}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums break-words">
                {formatPKR(summary.livestockSalesRevenue, s.currencyPrefix)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--hero-muted)] truncate">{s.kpiNetAssets}</p>
              <p className="text-sm sm:text-base font-bold tabular-nums break-words">
                {formatPKR(summary.netAssets, s.currencyPrefix)}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => heroBgInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--hero-glass)] backdrop-blur-sm hover:bg-[var(--hero-line)] border border-[var(--hero-line)] text-xs font-semibold text-[var(--hero-ink)] cursor-pointer transition"
              >
                <ImagePlus className="w-4 h-4 shrink-0" />
                <span>{s.changeDashboardBg}</span>
              </button>
              {customHeroBg && (
                <button
                  type="button"
                  onClick={() => setDashboardHeroImage(null)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--hero-glass)] backdrop-blur-sm hover:bg-[var(--hero-line)] border border-[var(--hero-line)] text-xs font-semibold text-[var(--hero-ink)] cursor-pointer transition"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>{s.resetDashboardBg}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Primary Action Strip */}
      <div
        className={`grid grid-cols-2 gap-2.5 ${
          isAdmin ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-4 lg:grid-cols-5'
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveRoute('reports')}
          className="col-span-2 sm:col-span-1 lg:col-span-2 min-h-[48px] rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer hover:opacity-95"
        >
          <Printer className="w-4 h-4 shrink-0" />
          <span>{s.openReportsBoldBtn}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveRoute('budget')}
          className="min-h-[48px] rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--card-hi)] cursor-pointer text-center"
        >
          <PieChart className="w-4 h-4 text-[var(--amber)] shrink-0" />
          <span>{s.navBudget}</span>
        </button>
        {isAdmin ? (
          <>
            <button
              type="button"
              onClick={onOpenBackupDialog}
              className="min-h-[48px] rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--card-hi)] cursor-pointer text-center"
            >
              <CloudUpload className="w-4 h-4 text-[var(--emerald)] shrink-0" />
              <span>{s.backupNow}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.OWNER_FUNDS })}
              className="min-h-[48px] rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--card-hi)] cursor-pointer text-center"
            >
              <Wallet className="w-4 h-4 text-[#B57214] shrink-0" />
              <span>{s.quickOwnerFunds}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.EXPENSE })}
            className="min-h-[48px] rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--card-hi)] cursor-pointer text-center"
          >
            <Plus className="w-4 h-4 text-[var(--emerald)] shrink-0" />
            <span>{s.addEntryTitle}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveRoute('counter')}
          className="min-h-[48px] rounded-2xl border border-[var(--outline)] bg-[var(--card)] px-3 py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[var(--card-hi)] cursor-pointer text-center"
        >
          <Calculator className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <span>{s.navCounter}</span>
        </button>
      </div>

      {/* Shepherd Cards */}
      <ShepherdCardsStrip />

      {/* Farm Switcher (when multiple farms exist) */}
      {farms.length > 1 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {farms.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => selectFarm(f.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border cursor-pointer text-center truncate ${
                f.id === activeFarm.id
                  ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                  : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      {/* Balance Sheet & Category Breakdown (Page 1 right below Fund Flow) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[var(--emerald)]" />
              <h3 className="text-sm font-bold">{s.balanceSheetHeading}</h3>
            </div>
            <span className="text-[10px] font-semibold text-[var(--emerald)] bg-[var(--emerald-container)]/60 px-2 py-0.5 rounded-lg tabular-nums">
              {s.bsEquationLabel}
            </span>
          </div>

          {/* ASSETS */}
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)]/70 p-3 space-y-1.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--emerald)]">
              {s.bsAssetsHeading}
            </p>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsLivestockInventory}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.livestockInventoryValue, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsCashInHand}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.remainingCashBalance, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsLoansReceivable}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.loansReceivableBalance, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsMachineryEquipment}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.machineryEquipmentValue, s.currencyPrefix)}
              </span>
            </div>
            {summary.otherReceivablesBalance > 0 && (
              <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
                <span className="text-[var(--muted)]">{s.bsOtherReceivables}</span>
                <span className="font-semibold tabular-nums">
                  {formatPKR(summary.otherReceivablesBalance, s.currencyPrefix)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1 font-bold">
              <span>{s.totalAssetsLabel}</span>
              <span className="tabular-nums text-[var(--emerald)]">
                {formatPKR(summary.totalAssets, s.currencyPrefix)}
              </span>
            </div>
          </div>

          {/* LIABILITIES */}
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)]/70 p-3 space-y-1.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
              {s.bsLiabilitiesHeading}
            </p>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsLoansTaken}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.loansPayableBalance, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsOutstandingPayables}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.otherPayablesBalance, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between pt-1 font-bold">
              <span>{s.totalLiabilitiesLabel}</span>
              <span className="tabular-nums">
                {formatPKR(summary.totalLiabilities, s.currencyPrefix)}
              </span>
            </div>
          </div>

          {/* OWNER'S EQUITY */}
          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)]/70 p-3 space-y-1.5 text-xs">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--ink)]">
              {s.bsOwnerEquityHeading}
            </p>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsOwnerCapital}</span>
              <span className="font-semibold tabular-nums">
                {formatPKR(summary.ownerCapitalTotal, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsCurrentYearProfitLoss}</span>
              <span
                className={`font-semibold tabular-nums ${
                  summary.currentYearProfitLoss >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatPKR(summary.currentYearProfitLoss, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[var(--outline)]/60">
              <span className="text-[var(--muted)]">{s.bsRetainedEarnings}</span>
              <span
                className={`font-semibold tabular-nums ${
                  summary.priorRetainedEarnings >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatPKR(summary.priorRetainedEarnings, s.currencyPrefix)}
              </span>
            </div>
            <div className="flex justify-between pt-1 font-bold">
              <span>{s.totalOwnerEquityLabel}</span>
              <span className="tabular-nums">
                {formatPKR(summary.totalOwnerEquity, s.currencyPrefix)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-[11px] text-[var(--muted)] tabular-nums">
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
              {Object.values(LandExpenseSubCategory).map((sub) => {
                const amt = summary.landExpenseSubTotals[sub] ?? 0;
                if (amt <= 0) return null;
                return (
                  <span key={`land-${sub}`}>
                    {getLandSubCategoryLabel(sub, s)}: {formatPKR(amt, s.currencyPrefix)}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Notifications Panel (Shared across Admin & User) */}
      {(unreadOrRecentNotifs.length > 0 || (!isAdmin && questionEntries.length > 0)) && (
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
            <div className="flex items-center gap-2">
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4 shrink-0" />
                  <span>{s.markAllReadAction}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNotifications}
                className="min-h-[38px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[var(--emerald)] hover:bg-[var(--emerald-container)]/40 cursor-pointer"
              >
                {s.catAll} ({notifications.length})
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {unreadOrRecentNotifs.map((n) => {
              const linkedEntry = entries.find((e) => e.id === n.entryId);
              const meta = getNotifMeta(n.type);
              const canApproveQuick =
                isAdmin &&
                linkedEntry &&
                (linkedEntry.approvalStatus === ApprovalStatus.PENDING ||
                  linkedEntry.approvalStatus === ApprovalStatus.QUESTION);
              const canReplyQuick =
                !isAdmin &&
                n.type === NotificationType.QUESTION &&
                linkedEntry &&
                linkedEntry.approvalStatus === ApprovalStatus.QUESTION;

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
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer shrink-0"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      {s.approveAction}
                    </button>
                  )}

                  {canReplyQuick && linkedEntry && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void markNotificationRead(n.id);
                        onReplyQuestion(linkedEntry);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer shrink-0"
                    >
                      <MessageSquareReply className="w-4 h-4 shrink-0" />
                      {s.replyAndResubmitAction}
                    </button>
                  )}
                </div>
              );
            })}

            {!isAdmin &&
              unreadOrRecentNotifs.length === 0 &&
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
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer shrink-0"
                  >
                    <MessageSquareReply className="w-4 h-4 shrink-0" />
                    {s.replyAndResubmitAction}
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Pending & Questioned Approvals Queue (Visible to both; ONLY Admin can approve/reject/edit) */}
      {reviewQueueEntries.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 space-y-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-5 h-5" />
              <h3 className="text-sm font-bold">
                {s.pendingApprovalsHeading.replace('%d', String(reviewQueueEntries.length))}
              </h3>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {isAdmin ? s.adminPendingSectionHint : s.userDashboardReadOnlyHint}
            </p>
            {isAdmin && summary.pendingApprovalCount > 1 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(s.approveAllPendingConfirm)) void approveAllPending();
                }}
                className="mt-2 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
              >
                {s.approveAllPendingAction} ({summary.pendingApprovalCount})
              </button>
            )}
          </div>
          <div className="space-y-2.5">
            {reviewQueueEntries.map((entry: LedgerEntry) => (
              <LedgerEntryCard
                key={entry.id}
                entry={entry}
                s={s}
                isAdmin={isAdmin}
                onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
                onViewReceipt={onViewReceipt}
                onReviewEntry={isAdmin ? onReviewEntry : undefined}
                onReplyQuestion={!isAdmin ? onReplyQuestion : undefined}
              />
            ))}
          </div>
        </div>
      )}

      {/* User Sheep Photos Card & Sync Icon (User Side Only) */}
      {!isAdmin && renderFlockPhotosCard(true)}

      <BudgetAlertBanner
        status={monthlyBudgetStatus}
        s={s}
        onOpenBudget={() => setActiveRoute('budget')}
      />

      <MonthlyBudgetCard
        status={monthlyBudgetStatus}
        s={s}
        isAdmin={isAdmin}
        onEditCaps={isAdmin ? onOpenBudgetDialog : undefined}
      />

      {/* 8-KPI Financial Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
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
            className="min-w-0 rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-1"
          >
            <p className="text-xs text-[var(--muted)] font-medium truncate">{kpi.label}</p>
            <p className="text-sm sm:text-lg font-bold tabular-nums break-words">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Bottom Entries List (Admin uses Eye toggle + Week/Month/Year/Custom Date filters) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">
            {isAdmin ? s.recentEntries : s.userMyEntriesHeading} ({entries.length})
          </h3>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAdminEntries((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl text-sm font-semibold border cursor-pointer transition ${
                  showAdminEntries
                    ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                    : 'bg-[var(--card)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                }`}
              >
                {showAdminEntries ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{showAdminEntries ? s.hideEntriesAction : s.showEntriesAction}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveRoute('ledger')}
              className="min-h-[42px] px-3 rounded-xl text-sm font-semibold text-[var(--emerald)] hover:bg-[var(--emerald-container)]/40 cursor-pointer"
            >
              {s.navLedger} →
            </button>
          </div>
        </div>

        {entriesExpanded && (
          <>
            {/* Period & Date Filters (All / Weekly / Monthly / Yearly / Custom Date) */}
            <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-3 sm:p-4 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { mode: 'ALL' as const, label: s.filterAllDates },
                  { mode: 'WEEKLY' as const, label: s.filterWeekly },
                  { mode: 'MONTHLY' as const, label: s.filterMonthly },
                  { mode: 'YEARLY' as const, label: s.filterYearly },
                  { mode: 'CUSTOM' as const, label: s.filterCustom },
                ].map((opt, idx) => (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => setPeriodFilter(opt.mode)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border cursor-pointer text-center flex items-center justify-center ${
                      idx === 4 ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      periodFilter === opt.mode
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {periodFilter === 'WEEKLY' && (
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => stepFilterWeek(-1)}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span className="truncate">{s.previousWeekAction}</span>
                  </button>
                  <span className="text-xs sm:text-sm font-bold tabular-nums text-center px-1">
                    {formatWeekRange(weekAnchorMillis)}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepFilterWeek(1)}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    <span className="truncate">{s.nextWeekAction}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              )}

              {periodFilter === 'MONTHLY' && (
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => stepFilterMonth(-1)}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span className="truncate">{s.previousMonthAction}</span>
                  </button>
                  <span className="text-xs sm:text-sm font-bold tabular-nums text-center px-1">
                    {formatMonthYear(filterYear, filterMonth)}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepFilterMonth(1)}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    <span className="truncate">{s.nextMonthAction}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              )}

              {periodFilter === 'YEARLY' && (
                <div className="grid grid-cols-3 items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setFilterYear((y) => y - 1)}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    -1
                  </button>
                  <span className="text-sm font-bold tabular-nums text-center">{filterYear}</span>
                  <button
                    type="button"
                    onClick={() => setFilterYear((y) => y + 1)}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                  >
                    +1
                  </button>
                </div>
              )}

              {periodFilter === 'CUSTOM' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <label className="space-y-1 text-xs">
                    <span className="text-[var(--muted)] font-semibold">{s.startDateLabel}</span>
                    <input
                      type="date"
                      value={customStartStr}
                      onChange={(e) => setCustomStartStr(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[var(--muted)] font-semibold">{s.endDateLabel}</span>
                    <input
                      type="date"
                      value={customEndStr}
                      onChange={(e) => setCustomEndStr(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm tabular-nums"
                    />
                  </label>
                </div>
              )}

              {/* Status filter pills */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[var(--outline)]/70">
                {[
                  { key: 'ALL' as const, label: s.catAll, count: periodFilteredEntries.length },
                  { key: ApprovalStatus.PENDING, label: s.pendingApprovalBadge, count: pendingCount },
                  { key: ApprovalStatus.QUESTION, label: s.questionBadge, count: questionCount },
                  { key: ApprovalStatus.APPROVED, label: s.approvedBadge, count: approvedCount },
                  { key: ApprovalStatus.REJECTED, label: s.rejectedBadge, count: rejectedCount },
                ].map((tab, idx) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer tabular-nums flex items-center justify-center text-center ${
                      idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      statusFilter === tab.key
                        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
                        : 'bg-[var(--surface)] border-[var(--outline)] hover:bg-[var(--card-hi)]'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-6 text-center space-y-3">
                <p className="text-sm font-semibold">{s.emptyEntriesTitle}</p>
                <p className="text-xs text-[var(--muted)]">{s.emptyEntriesBody}</p>
                {entries.length === 0 && (
                  <div
                    className={`grid grid-cols-1 ${
                      isAdmin ? 'sm:grid-cols-2 max-w-md' : 'max-w-xs'
                    } mx-auto gap-2.5 pt-1`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEntryModal({ initialCategory: EntryCategory.EXPENSE })}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>{s.addEntryTitle}</span>
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => restoreInputRef.current?.click()}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                        >
                          <Upload className="w-4 h-4 shrink-0" />
                          <span>{s.restoreBackupFile}</span>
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
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredEntries.map((entry) => (
                  <LedgerEntryCard
                    key={entry.id}
                    entry={entry}
                    s={s}
                    isAdmin={isAdmin}
                    onEdit={isAdmin ? (item) => onOpenEntryModal({ editingEntry: item }) : undefined}
                    onViewReceipt={onViewReceipt}
                    onReviewEntry={isAdmin ? onReviewEntry : undefined}
                    onReplyQuestion={!isAdmin ? onReplyQuestion : undefined}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

