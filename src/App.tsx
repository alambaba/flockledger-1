import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Calculator,
  ClipboardList,
  Cloud,
  CloudOff,
  CloudUpload,
  FileText,
  Globe,
  HardDrive,
  Home,
  KeyRound,
  Landmark,
  LayoutList,
  Lock,
  LogOut,
  Menu,
  Moon,
  PieChart,
  Plus,
  RefreshCw,
  Scale,
  Settings,
  SlidersHorizontal,
  Stethoscope,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  AdminReviewDialog,
  AdminReviewMode,
  NotificationsModal,
  UserReplyDialog,
} from './components/ApprovalAndNotificationModals';
import {
  GoogleSignInScreen,
  PinSetupScreen,
  PinUnlockScreen,
  UserChangePinScreen,
} from './components/AuthAndPinScreens';
import {
  EntryEditorDialog,
  EntryModalSeed,
  ReceiptViewerDialog,
} from './components/EntryModals';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  BackupSettingsDialog,
  ChangeOwnPinDialog,
  ChangePinsDialog,
  FarmSettingsDialog,
  MonthlyBudgetDialog,
  StorageInfoDialog,
} from './components/SettingsModals';
import { AdminShepherdManagerModal } from './components/ShepherdModals';
import { OfflineIndicator } from './components/PWAInstallControls';
import { FlockProvider, USER_ALLOWED_ROUTES, useFlock } from './context/FlockContext';
import { AnimalRegisterScreen } from './pages/AnimalRegisterScreen';
import { UserApp } from './user/UserApp';
import { FundflowScreen } from './pages/FundflowScreen';
import { ReportsScreen } from './pages/ReportsScreen';
import {
  BudgetScreen,
  LedgerScreen,
  LoansScreen,
  MedicalScreen,
  SalariesScreen,
  SuppliersScreen,
  TradeScreen,
} from './pages/SectionScreens';
import { SheepCounterScreen } from './pages/SheepCounterScreen';
import { JournalVouchersScreen } from './pages/JournalVouchersScreen';
import { JournalVoucherModal } from './components/JournalVoucherModal';
import { JournalVoucherPrintSlip } from './components/JournalVoucherPrintSlip';
import { AppLanguage, AppRole, AppRoute, EntryCategory, LedgerEntry } from './types/farm';

const AppContent: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    offlineSessionActive,
    isSyncing,
    prefs,
    s,
    hasPinsConfigured,
    unlockedRole,
    mustChangeUserPin,
    isConfirmedAdminAccount,
    isAdmin,
    canSwitchBothSides,
    isInvitedUserOnly,
    isUserActive,
    pendingUploadCount,
    unreadNotificationCount,
    activeRoute,
    setActiveRoute,
    activeFarm,
    cloudSyncError,
    toastMessage,
    clearToast,
    availableUpdate,
    dismissUpdate,
    toggleLanguage,
    toggleTheme,
    lockWorkspace,
    switchViewSide,
    syncNow,
    signInWithGoogle,
    signOutGoogle,
  } = useFlock();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [entryModalSeed, setEntryModalSeed] = useState<EntryModalSeed | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<string | null>(null);
  const [showFarmModal, setShowFarmModal] = useState(false);
  const [showShepherdsModal, setShowShepherdsModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showPinsModal, setShowPinsModal] = useState(false);
  const [showOwnPinModal, setShowOwnPinModal] = useState(false);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [reviewState, setReviewState] = useState<{
    entry: LedgerEntry;
    mode: AdminReviewMode;
  } | null>(null);
  const [replyEntry, setReplyEntry] = useState<LedgerEntry | null>(null);
  const [jvModalTargetEntry, setJvModalTargetEntry] = useState<LedgerEntry | null>(null);
  const [isJvModalOpen, setIsJvModalOpen] = useState(false);
  const [viewingJvSlip, setViewingJvSlip] = useState<{
    entry: LedgerEntry;
    linkedEntry?: LedgerEntry | null;
  } | null>(null);

  const handleAdjustJV = (entry: LedgerEntry) => {
    setJvModalTargetEntry(entry);
    setIsJvModalOpen(true);
  };

  const renderActiveContent = () => {
    if (!authReady || (firebaseUser && isSyncing && !unlockedRole)) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--ink)]">
          <p className="text-sm font-semibold text-[var(--muted)]">{s.loadingText}</p>
        </div>
      );
    }

    if ((!firebaseUser || !firebaseUser.emailVerified) && !offlineSessionActive) {
      return <GoogleSignInScreen />;
    }

    if (!isInvitedUserOnly && isConfirmedAdminAccount && !hasPinsConfigured) {
      return <PinSetupScreen />;
    }

    if (!unlockedRole) {
      return <PinUnlockScreen />;
    }

    if (mustChangeUserPin && unlockedRole === AppRole.CARETAKER) {
      return <UserChangePinScreen />;
    }

    return null;
  };

  const preWorkspaceScreen = renderActiveContent();
  if (preWorkspaceScreen) {
    return (
      <>
        {preWorkspaceScreen}
        {toastMessage && (
          <div
            onClick={clearToast}
            className="no-print fixed bottom-6 inset-x-4 max-w-md mx-auto z-50 rounded-2xl bg-[var(--ink)] text-[var(--bg)] px-4 py-3 text-xs font-semibold shadow-lg text-center cursor-pointer"
          >
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // The user (caretaker) side has its own simple, button-first layout.
  if (!isAdmin) {
    return <UserApp />;
  }

  const allNavItems: { route: AppRoute; label: string; icon: React.ReactNode }[] = [
    { route: 'fundflow', label: s.navFundflow, icon: <Home className="w-4 h-4" /> },
    { route: 'ledger', label: s.navLedger, icon: <LayoutList className="w-4 h-4" /> },
    { route: 'trade', label: s.navTrade, icon: <ArrowLeftRight className="w-4 h-4" /> },
    { route: 'animals', label: s.navAnimals, icon: <ClipboardList className="w-4 h-4" /> },
    { route: 'salaries', label: s.navSalaries, icon: <Users className="w-4 h-4" /> },
    { route: 'medical', label: s.navMedical, icon: <Stethoscope className="w-4 h-4" /> },
    { route: 'budget', label: s.navBudget, icon: <PieChart className="w-4 h-4" /> },
    { route: 'loans', label: s.navLoans, icon: <Landmark className="w-4 h-4" /> },
    { route: 'suppliers', label: s.navSuppliers, icon: <Users className="w-4 h-4" /> },
    { route: 'jv', label: s.navJournalVouchers, icon: <Scale className="w-4 h-4" /> },
    { route: 'reports', label: s.navReports, icon: <FileText className="w-4 h-4" /> },
    { route: 'counter', label: s.navCounter, icon: <Calculator className="w-4 h-4" /> },
  ];

  const navItems = isAdmin
    ? allNavItems
    : allNavItems.filter((item) => USER_ALLOWED_ROUTES.includes(item.route));

  const bottomNavRoutes: AppRoute[] = isAdmin
    ? ['fundflow', 'ledger', 'trade', 'salaries', 'reports']
    : ['fundflow', 'ledger', 'reports', 'counter'];

  const handleReviewEntry = (entry: LedgerEntry, mode: AdminReviewMode) => {
    if (!isAdmin) return;
    setReviewState({ entry, mode });
  };

  const handleReplyQuestion = (entry: LedgerEntry) => {
    if (isAdmin) return;
    setReplyEntry(entry);
  };

  const renderPage = () => {
    const safeRoute: AppRoute =
      !isAdmin && !USER_ALLOWED_ROUTES.includes(activeRoute) ? 'fundflow' : activeRoute;

    switch (safeRoute) {
      case 'fundflow':
        return (
          <FundflowScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onOpenBudgetDialog={() => setShowBudgetModal(true)}
            onOpenBackupDialog={() => setShowBackupModal(true)}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onOpenNotifications={() => setShowNotificationsModal(true)}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'ledger':
        return (
          <LedgerScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'trade':
        return (
          <TradeScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'animals':
        return <AnimalRegisterScreen onViewPhoto={setViewingReceipt} />;
      case 'salaries':
        return (
          <SalariesScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'medical':
        return (
          <MedicalScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'budget':
        return (
          <BudgetScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onOpenBudgetDialog={() => setShowBudgetModal(true)}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'loans':
        return (
          <LoansScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'suppliers':
        return (
          <SuppliersScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'jv':
        return (
          <JournalVouchersScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
          />
        );
      case 'reports':
        return (
          <ReportsScreen
            onOpenEntryModal={setEntryModalSeed}
            onViewReceipt={setViewingReceipt}
            onReviewEntry={handleReviewEntry}
            onReplyQuestion={handleReplyQuestion}
            onAdjustJV={handleAdjustJV}
          />
        );
      case 'counter':
        return <SheepCounterScreen />;
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Top App Bar */}
      <header className="no-print sticky top-0 z-30 w-full max-w-full border-b border-[var(--outline)] bg-[var(--surface)]/95 backdrop-blur-xs px-2.5 sm:px-4 py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden min-w-[42px] min-h-[42px] p-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] flex items-center justify-center cursor-pointer shrink-0"
              aria-label={s.menuTitle}
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/flock_icon_art.png?v=9"
              alt={s.appTitle}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-[var(--outline)] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg font-bold truncate leading-tight">
                {s.appTitle}
              </h1>
              <p className="text-xs text-[var(--muted)] truncate flex items-center gap-1.5">
                <span className="truncate">
                  {activeFarm.name} · {isAdmin ? s.adminSideTitle : s.userSideTitle}
                </span>
                {isAdmin && (
                  <span
                    title={isUserActive ? s.userOnlineLabel : s.userOfflineLabel}
                    aria-label={isUserActive ? s.userOnlineLabel : s.userOfflineLabel}
                    className={`w-2.5 h-2.5 rounded-full shrink-0 inline-block transition-colors ${
                      isUserActive
                        ? 'bg-emerald-500 ring-2 ring-emerald-500/25'
                        : 'bg-yellow-200 border border-yellow-400/70'
                    }`}
                  />
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowNotificationsModal(true)}
              title={s.notificationsTitle}
              className="relative min-w-[42px] min-h-[42px] p-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] flex items-center justify-center cursor-pointer hover:bg-[var(--card-hi)] shrink-0"
              aria-label={s.notificationsTitle}
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </span>
              )}
            </button>

            {firebaseUser ? (
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                title={
                  pendingUploadCount > 0
                    ? `${s.firebaseSyncMenu} (${pendingUploadCount})`
                    : s.firebaseSyncMenu
                }
                aria-label={s.firebaseSyncMenu}
                className={`relative inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] p-2 sm:px-3 sm:py-2 rounded-xl border text-sm font-semibold cursor-pointer shrink-0 ${
                  pendingUploadCount > 0
                    ? 'border-amber-500/50 bg-amber-500/12 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20'
                    : 'border-[var(--outline)] bg-[var(--card)] hover:bg-[var(--card-hi)]'
                }`}
              >
                {isSyncing ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[var(--emerald)]" />
                ) : (
                  <Cloud
                    className={`w-4 h-4 ${
                      pendingUploadCount > 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-[var(--emerald)]'
                    }`}
                  />
                )}
                {pendingUploadCount > 0 && (
                  <span className="sm:hidden absolute -top-1 -end-1 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {pendingUploadCount > 99 ? '99+' : pendingUploadCount}
                  </span>
                )}
                <span className="hidden sm:inline tabular-nums whitespace-nowrap">
                  {isSyncing
                    ? s.cloudSyncingStatus
                    : pendingUploadCount > 0
                      ? `${s.cloudSyncedStatus} (${pendingUploadCount})`
                      : s.cloudSyncedStatus}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                title={s.signInCloudAction}
                aria-label={s.signInCloudAction}
                className="relative inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] p-2 sm:px-3 sm:py-2 rounded-xl border border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200 text-sm font-semibold cursor-pointer hover:bg-amber-500/25 shrink-0"
              >
                <CloudOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span
                  className="sm:hidden w-2 h-2 rounded-full bg-amber-500 shrink-0"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline whitespace-nowrap">{s.signInCloudAction}</span>
              </button>
            )}

            {canSwitchBothSides && (
              <button
                type="button"
                onClick={() =>
                  switchViewSide(isAdmin ? AppRole.CARETAKER : AppRole.ADMIN)
                }
                title={isAdmin ? s.userSideTitle : s.adminSideTitle}
                aria-label={isAdmin ? s.userSideTitle : s.adminSideTitle}
                className="inline-flex items-center justify-center gap-1.5 min-w-[42px] min-h-[42px] p-2 sm:px-3 sm:py-2 rounded-xl border border-[var(--outline)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] text-sm font-semibold cursor-pointer hover:opacity-90 shrink-0"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span className="hidden sm:inline whitespace-nowrap">
                  {isAdmin ? s.userSideTitle : s.adminSideTitle}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={lockWorkspace}
              title={s.switchUserLock}
              className="hidden sm:inline-flex items-center justify-center min-w-[42px] min-h-[42px] p-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] cursor-pointer hover:bg-[var(--card-hi)] shrink-0"
              aria-label={s.switchUserLock}
            >
              <Lock className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-bold cursor-pointer hover:bg-[var(--card-hi)] shrink-0 whitespace-nowrap"
            >
              <Globe className="w-4 h-4" />
              <span>{prefs.language === AppLanguage.SINDHI ? 'EN' : 'سنڌي'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="hidden sm:inline-flex items-center justify-center min-w-[42px] min-h-[42px] p-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] cursor-pointer hover:bg-[var(--card-hi)] shrink-0"
              aria-label={s.themeLabel}
            >
              {prefs.isDarkTheme ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="ajrak-band absolute inset-x-0 bottom-0 translate-y-full" aria-hidden="true" />
      </header>

      {/* Main Content + Desktop Sidebar */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        <aside className="no-print hidden md:flex flex-col w-64 shrink-0 border-e border-[var(--outline)] bg-[var(--surface)] p-3.5 justify-between">
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => setActiveRoute(item.route)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] font-bold'
                      : 'text-[var(--ink)] hover:bg-[var(--card)]'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="space-y-1.5 border-t border-[var(--outline)] pt-3">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setShowFarmModal(true)}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[var(--muted)] shrink-0" />
                  <span className="truncate">{s.farmTeamMenu}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFarmModal(true)}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <UserCheck className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                  <span className="truncate">{s.clientUserEmailMenu}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowShepherdsModal(true)}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                  <span className="truncate">{s.manageShepherdsMenu}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBudgetModal(true)}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[var(--muted)] shrink-0" />
                  <span className="truncate">{s.monthlyBudgetsMenu}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBackupModal(true)}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4 text-[var(--muted)] shrink-0" />
                  <span className="truncate">{s.backupSettingsMenu}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPinsModal(true)}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[var(--muted)] shrink-0" />
                  <span className="truncate">{s.changePinsMenu}</span>
                </button>
              </>
            )}
            {canSwitchBothSides && (
              <button
                type="button"
                onClick={() =>
                  switchViewSide(isAdmin ? AppRole.CARETAKER : AppRole.ADMIN)
                }
                className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[var(--emerald-container)] text-[var(--on-emerald-container)] cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {isAdmin ? s.userSideTitle : s.adminSideTitle}
                </span>
              </button>
            )}
            {!isAdmin && !canSwitchBothSides && !isInvitedUserOnly && Boolean(prefs.caretakerPinHash) && (
              <button
                type="button"
                onClick={() => setShowOwnPinModal(true)}
                className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-[var(--muted)] shrink-0" />
                <span className="truncate">{s.changeMyPinMenu}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowStorageModal(true)}
              className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
            >
              <HardDrive className="w-4 h-4 text-[var(--muted)] shrink-0" />
              <span className="truncate">{s.connectSyncMenuLabel}</span>
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={signOutGoogle}
                className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="truncate">{s.firebaseSignOutAction}</span>
              </button>
            )}
          </div>
        </aside>

        <main className="flex-1 min-w-0 w-full max-w-full p-3 sm:p-6 pb-24 md:pb-10">
          {firebaseUser && cloudSyncError && (
            <div className="no-print mb-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {s.cloudSyncErrorPrefix} {cloudSyncError}
                </p>
              </div>
              <button
                type="button"
                disabled={isSyncing}
                onClick={syncNow}
                className="px-3 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{s.cloudSyncRetryAction}</span>
              </button>
            </div>
          )}

          {availableUpdate && (
            <div className="no-print mb-4 rounded-2xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold">
                  {s.updateAvailableTitle.replace('%s', availableUpdate.versionName)}
                </p>
                {availableUpdate.releaseNotes && (
                  <p className="opacity-85">{availableUpdate.releaseNotes}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={availableUpdate.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] font-semibold"
                >
                  {s.updateDownloadButton}
                </a>
                <button
                  type="button"
                  onClick={dismissUpdate}
                  className="px-2.5 py-1.5 rounded-xl border border-current/25 font-semibold cursor-pointer"
                >
                  {s.dismissAction}
                </button>
              </div>
            </div>
          )}

          {renderPage()}
        </main>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/50 md:hidden flex"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] bg-[var(--surface)] h-full p-4 flex flex-col justify-between overflow-y-auto border-e border-[var(--outline)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--outline)] pb-3">
                <span className="font-bold text-base">{s.menuTitle}</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="min-w-[40px] min-h-[40px] p-1.5 rounded-xl hover:bg-[var(--card)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 pb-3 border-b border-[var(--outline)]">
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="min-h-[54px] flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-bold cursor-pointer hover:bg-[var(--card-hi)]"
                >
                  <Globe className="w-4 h-4 text-[var(--emerald)]" />
                  <span className="truncate max-w-full">
                    {prefs.language === AppLanguage.SINDHI ? 'EN' : 'سنڌي'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="min-h-[54px] flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                >
                  {prefs.isDarkTheme ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-[var(--emerald)]" />
                  )}
                  <span className="truncate max-w-full">
                    {prefs.isDarkTheme ? s.lightMode : s.darkMode}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    lockWorkspace();
                  }}
                  className="min-h-[54px] flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--card-hi)]"
                >
                  <Lock className="w-4 h-4 text-[var(--muted)]" />
                  <span className="truncate max-w-full">{s.unlockAction}</span>
                </button>
              </div>

              <div className="space-y-1.5">
                {navItems.map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => {
                      setActiveRoute(item.route);
                      setDrawerOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activeRoute === item.route
                        ? 'bg-[var(--emerald-container)] text-[var(--on-emerald-container)] font-bold'
                        : 'hover:bg-[var(--card)]'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="border-t border-[var(--outline)] pt-3 space-y-1.5">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setShowFarmModal(true);
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                    >
                      <Settings className="w-4 h-4 shrink-0" />
                      <span className="truncate">{s.farmTeamMenu}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setShowFarmModal(true);
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                      <span className="truncate">{s.clientUserEmailMenu}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setShowShepherdsModal(true);
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                    >
                      <Users className="w-4 h-4 text-[var(--emerald)] shrink-0" />
                      <span className="truncate">{s.manageShepherdsMenu}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setShowBudgetModal(true);
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4 shrink-0" />
                      <span className="truncate">{s.monthlyBudgetsMenu}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setShowBackupModal(true);
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                    >
                      <CloudUpload className="w-4 h-4 shrink-0" />
                      <span className="truncate">{s.backupSettingsMenu}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setShowPinsModal(true);
                      }}
                      className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" />
                      <span className="truncate">{s.changePinsMenu}</span>
                    </button>
                  </>
                )}
                {canSwitchBothSides && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      switchViewSide(isAdmin ? AppRole.CARETAKER : AppRole.ADMIN);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-[var(--emerald-container)] text-[var(--on-emerald-container)] cursor-pointer"
                  >
                    <ArrowLeftRight className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isAdmin ? s.userSideTitle : s.adminSideTitle}
                    </span>
                  </button>
                )}
                {!isAdmin && !canSwitchBothSides && !isInvitedUserOnly && Boolean(prefs.caretakerPinHash) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setShowOwnPinModal(true);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span className="truncate">{s.changeMyPinMenu}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setShowStorageModal(true);
                  }}
                  className="w-full min-h-[42px] flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium hover:bg-[var(--card)] cursor-pointer"
                >
                  <HardDrive className="w-4 h-4 shrink-0" />
                  <span className="truncate">{s.connectSyncMenuLabel}</span>
                </button>
              </div>
            </div>

            {firebaseUser && (
              <button
                type="button"
                onClick={signOutGoogle}
                className="w-full min-h-[44px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{s.firebaseSignOutAction}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        className={`no-print md:hidden fixed bottom-0 inset-x-0 w-full max-w-full overflow-hidden px-1 z-30 border-t border-[var(--outline)] bg-[var(--surface)]/95 backdrop-blur-xs grid ${
          isAdmin ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {navItems
          .filter((item) => bottomNavRoutes.includes(item.route))
          .map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setActiveRoute(item.route)}
                className={`min-w-0 w-full py-2 px-1 flex flex-col items-center justify-center gap-1 text-xs font-semibold cursor-pointer overflow-hidden ${
                  active ? 'text-[var(--emerald)] font-bold' : 'text-[var(--muted)]'
                }`}
              >
                {item.icon}
                <span className="truncate block w-full text-center leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
      </nav>

      <OfflineIndicator />

      {/* Floating Quick-Add Button */}
      <button
        type="button"
        onClick={() => setEntryModalSeed({ initialCategory: EntryCategory.EXPENSE })}
        className="no-print fixed bottom-20 md:bottom-6 end-4 z-40 w-14 h-14 rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] shadow-lg flex items-center justify-center cursor-pointer hover:opacity-95 transition"
        aria-label={s.addEntryTitle}
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          onClick={clearToast}
          className="no-print fixed bottom-36 md:bottom-24 inset-x-4 max-w-md mx-auto z-50 rounded-2xl bg-[var(--ink)] text-[var(--bg)] px-4 py-3 text-xs font-semibold shadow-lg text-center cursor-pointer"
        >
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      {entryModalSeed && (
        <EntryEditorDialog seed={entryModalSeed} onClose={() => setEntryModalSeed(null)} />
      )}
      {viewingReceipt && (
        <ReceiptViewerDialog
          receiptBase64={viewingReceipt}
          onClose={() => setViewingReceipt(null)}
        />
      )}
      {showFarmModal && <FarmSettingsDialog onClose={() => setShowFarmModal(false)} />}
      {showShepherdsModal && isAdmin && (
        <AdminShepherdManagerModal onClose={() => setShowShepherdsModal(false)} />
      )}
      {showBackupModal && isAdmin && <BackupSettingsDialog onClose={() => setShowBackupModal(false)} />}
      {showBudgetModal && <MonthlyBudgetDialog onClose={() => setShowBudgetModal(false)} />}
      {showPinsModal && <ChangePinsDialog onClose={() => setShowPinsModal(false)} />}
      {showOwnPinModal && <ChangeOwnPinDialog onClose={() => setShowOwnPinModal(false)} />}
      {showStorageModal && <StorageInfoDialog onClose={() => setShowStorageModal(false)} />}
      {showNotificationsModal && (
        <NotificationsModal
          onClose={() => setShowNotificationsModal(false)}
          onReplyQuestion={handleReplyQuestion}
        />
      )}
      {reviewState && isAdmin && (
        <AdminReviewDialog
          entry={reviewState.entry}
          mode={reviewState.mode}
          onClose={() => setReviewState(null)}
        />
      )}
      {replyEntry && !isAdmin && (
        <UserReplyDialog entry={replyEntry} onClose={() => setReplyEntry(null)} />
      )}
      <JournalVoucherModal
        isOpen={isJvModalOpen}
        targetEntry={jvModalTargetEntry}
        onClose={() => {
          setIsJvModalOpen(false);
          setJvModalTargetEntry(null);
        }}
        onSuccess={(jvEntry) => {
          setViewingJvSlip({
            entry: jvEntry,
            linkedEntry: jvModalTargetEntry,
          });
        }}
      />
      {viewingJvSlip && (
        <JournalVoucherPrintSlip
          entry={viewingJvSlip.entry}
          linkedEntry={viewingJvSlip.linkedEntry}
          onClose={() => setViewingJvSlip(null)}
        />
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <FlockProvider>
        <AppContent />
      </FlockProvider>
    </ErrorBoundary>
  );
};

export default App;
