import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  ChevronLeft,
  Cloud,
  CloudOff,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import { NotificationsModal, UserReplyDialog } from '../components/ApprovalAndNotificationModals';
import { DashboardHero } from '../components/DashboardHero';
import { ReceiptViewerDialog } from '../components/EntryModals';
import { OfflineIndicator } from '../components/PWAInstallControls';
import { ChangeOwnPinDialog, StorageInfoDialog } from '../components/SettingsModals';
import { SyncBanners } from '../components/SyncBanners';
import { useFlock } from '../context/FlockContext';
import { AnimalRegisterScreen } from '../pages/AnimalRegisterScreen';
import { SheepCounterScreen } from '../pages/SheepCounterScreen';
import { AppLanguage, AppRole, ApprovalStatus, LedgerEntry } from '../types/farm';
import { KapiIndex, KapiPages } from './kapi/KapiBook';
import { inSection, SECTION_STYLE, SectionId } from './sections';
import { userText } from './text';
import { Tile } from './ui';
import { CashBook, CreditBook } from './UserBooks';
import { UserEntryForm } from './UserEntryForm';
import { UserEntryList } from './UserEntryList';
import { UserPhotos } from './UserPhotos';
import { UserReports } from './UserReports';
import { UserStock } from './UserStock';

type Screen =
  | 'home'
  | 'animalFarm'
  | 'landFarm'
  | 'cashBook'
  | 'creditBook'
  | 'reports'
  | 'counter'
  | 'animals'
  | 'kapi'
  | `kapi:${string}`
  | SectionId;
// 'stock' has its own screen rather than the generic entry form.

const isSection = (screen: Screen): screen is Exclude<SectionId, 'stock'> =>
  screen !== 'stock' && screen in SECTION_STYLE;

export const UserApp: React.FC = () => {
  const {
    s,
    prefs,
    firebaseUser,
    isSyncing,
    pendingUploadCount,
    unreadNotificationCount,
    canSwitchBothSides,
    isInvitedUserOnly,
    farms,
    activeFarm,
    entries,
    cloudSyncError,
    toastMessage,
    availableUpdate,
    clearToast,
    dismissUpdate,
    selectFarm,
    syncNow,
    signInWithGoogle,
    signOutGoogle,
    toggleLanguage,
    toggleTheme,
    lockWorkspace,
    switchViewSide,
  } = useFlock();
  const t = userText(prefs.language);

  // Screens are kept in browser history so the phone's back button works.
  const [screen, setScreen] = useState<Screen>('home');
  useEffect(() => {
    const onPop = (e: PopStateEvent) => setScreen((e.state?.userScreen as Screen) ?? 'home');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);
  const go = (next: Screen) => {
    window.history.pushState({ userScreen: next }, '');
    setScreen(next);
  };
  const back = () => window.history.back();
  // How the open ledger was reached: from the index, or by flipping pages.
  const [flip, setFlip] = useState<{ startAtFirst: boolean } | null>(null);
  const turnToLedger = (id: string, startAtFirst: boolean) => {
    const next: Screen = `kapi:${id}`;
    // Flipping does not pile up history, so Back still returns to the index.
    window.history.replaceState({ userScreen: next }, '');
    setFlip({ startAtFirst });
    setScreen(next);
  };

  const [menuOpen, setMenuOpen] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [replyEntry, setReplyEntry] = useState<LedgerEntry | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showOwnPin, setShowOwnPin] = useState(false);
  const [showStorage, setShowStorage] = useState(false);

  const questions = entries.filter((e) => e.approvalStatus === ApprovalStatus.QUESTION);
  const listProps = { onViewReceipt: setReceipt, onReply: setReplyEntry };
  const iconBtn =
    'relative min-w-[46px] min-h-[46px] rounded-xl border border-[var(--outline)] bg-[var(--card)] flex items-center justify-center cursor-pointer shrink-0';

  const titles: Record<Exclude<Screen, `kapi:${string}`>, string> = {
    home: activeFarm.name,
    animalFarm: t.animalFarm,
    landFarm: t.landFarm,
    cashBook: t.cashBook,
    creditBook: t.creditBook,
    reports: t.reports,
    counter: t.counter,
    animals: t.animals,
    kapi: 'ڪاپي تي لکت',
    trade: t.trade,
    stock: t.stock,
    general: t.general,
    medical: t.medical,
    feed: t.feed,
    shepherd: t.shepherd,
    landExpense: `${t.landFarm} · ${t.landExpense}`,
    landIncome: `${t.landFarm} · ${t.landIncome}`,
  };

  const sectionTile = (id: SectionId) => (
    <Tile icon={SECTION_STYLE[id].icon} color={SECTION_STYLE[id].color} label={t[id]} onClick={() => go(id)} />
  );

  const renderScreen = () => {
    if (screen.startsWith('kapi:')) {
      return (
        <KapiPages
          key={screen}
          ledgerId={screen.slice('kapi:'.length)}
          startAtFirst={flip?.startAtFirst}
          flipped={flip !== null}
          onLedger={turnToLedger}
        />
      );
    }
    if (isSection(screen)) {
      return (
        <div className="space-y-5">
          <UserEntryForm key={screen} section={screen} />
          <div className="space-y-2">
            <h3 className="font-extrabold text-lg">{t.recent}</h3>
            <UserEntryList entries={entries.filter((e) => inSection(e, screen))} limit={5} {...listProps} />
          </div>
        </div>
      );
    }
    switch (screen) {
      case 'stock':
        return <UserStock onBuy={() => go('feed')} {...listProps} />;
      case 'animalFarm':
        return (
          <div className="space-y-4">
            <Tile wide icon={SECTION_STYLE.trade.icon} color={SECTION_STYLE.trade.color} label={t.trade} onClick={() => go('trade')} />
            <Tile wide icon={SECTION_STYLE.stock.icon} color={SECTION_STYLE.stock.color} label={t.stock} onClick={() => go('stock')} />
            <div className="grid grid-cols-2 gap-3">
              {sectionTile('general')}
              {sectionTile('medical')}
              {sectionTile('feed')}
              {sectionTile('shepherd')}
              <Tile icon="💵" color="#2e7d4f" label={t.cashBook} onClick={() => go('cashBook')} />
              <Tile icon="📒" color="#7a3d6b" label={t.creditBook} onClick={() => go('creditBook')} />
            </div>
            <UserPhotos onViewReceipt={setReceipt} />
          </div>
        );
      case 'landFarm':
        return (
          <div className="grid grid-cols-1 gap-3">
            {sectionTile('landExpense')}
            {sectionTile('landIncome')}
          </div>
        );
      case 'cashBook':
        return <CashBook {...listProps} />;
      case 'creditBook':
        return <CreditBook {...listProps} />;
      case 'reports':
        return <UserReports {...listProps} />;
      case 'kapi':
        return (
          <KapiIndex
            onOpen={(id) => {
              setFlip(null);
              go(`kapi:${id}`);
            }}
          />
        );
      case 'counter':
        return <SheepCounterScreen />;
      case 'animals':
        return <AnimalRegisterScreen onViewPhoto={setReceipt} />;
      default:
        return (
          <div className="space-y-4">
            <SyncBanners />
            <DashboardHero />

            {farms.length > 1 && (
              <div className="grid grid-cols-2 gap-2">
                {farms.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => selectFarm(f.id)}
                    className={`min-h-[46px] rounded-xl border font-bold truncate px-3 cursor-pointer ${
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

            <Tile wide icon="🐑" color="#8a6a34" label={t.animalFarm} onClick={() => go('animalFarm')} />
            <Tile wide icon="🌾" color="#3f6b2a" label={t.landFarm} onClick={() => go('landFarm')} />
            <Tile wide icon="📖" color="#8e2f2a" label="ڪاپي تي لکت" onClick={() => go('kapi')} />
            <button
              type="button"
              onClick={() => go('reports')}
              className="w-full min-h-[60px] rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] text-lg font-extrabold cursor-pointer"
            >
              🖨️ {t.reports}
            </button>

            {questions.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-extrabold text-lg">❓ {t.questions}</h3>
                <UserEntryList entries={questions} {...listProps} />
              </div>
            )}
          </div>
        );
    }
  };

  const menuItem = (icon: string, label: string, action: () => void) => (
    <button
      type="button"
      onClick={() => {
        setMenuOpen(false);
        action();
      }}
      className="w-full min-h-[52px] flex items-center gap-3 px-3 rounded-2xl text-base font-bold hover:bg-[var(--card)] cursor-pointer text-start"
    >
      <span className="text-2xl" aria-hidden="true">{icon}</span>
      <span>{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <header className="no-print sticky top-0 z-30 border-b border-[var(--outline)] bg-[var(--surface)] px-2.5 py-2.5">
        <div className="max-w-xl mx-auto flex items-center gap-2">
          {screen === 'home' ? (
            <button type="button" onClick={() => setMenuOpen(true)} className={iconBtn} aria-label={t.menu}>
              <Menu className="w-5 h-5" />
            </button>
          ) : (
            <button type="button" onClick={back} className={iconBtn} aria-label={t.back}>
              <ChevronLeft className="w-7 h-7 rtl:rotate-180" />
            </button>
          )}
          <h1 className="flex-1 min-w-0 truncate text-lg font-extrabold">{screen.startsWith('kapi:') ? titles.kapi : titles[screen as keyof typeof titles]}</h1>
          <button type="button" onClick={() => setShowNotifications(true)} className={iconBtn} aria-label={s.notificationsTitle}>
            <Bell className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={firebaseUser ? syncNow : signInWithGoogle}
            disabled={isSyncing}
            className={iconBtn}
            aria-label={firebaseUser ? s.firebaseSyncMenu : s.signInCloudAction}
          >
            {isSyncing ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : firebaseUser ? (
              <Cloud className={`w-5 h-5 ${pendingUploadCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
            ) : (
              <CloudOff className="w-5 h-5 text-amber-600" />
            )}
          </button>
          {canSwitchBothSides && (
            <button
              type="button"
              onClick={() => switchViewSide(AppRole.ADMIN)}
              className={iconBtn}
              aria-label={s.adminSideTitle}
              title={s.adminSideTitle}
            >
              <ArrowLeftRight className="w-5 h-5" />
            </button>
          )}
        </div>
        <div className="ajrak-band absolute inset-x-0 bottom-0 translate-y-full" aria-hidden="true" />
      </header>

      <main className="max-w-xl mx-auto p-3 pt-5 pb-24">
        {firebaseUser && cloudSyncError && (
          <button
            type="button"
            onClick={syncNow}
            className="mb-4 w-full rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm font-bold cursor-pointer"
          >
            {s.cloudSyncErrorPrefix} {cloudSyncError} · {s.cloudSyncRetryAction}
          </button>
        )}
        {availableUpdate && (
          <div className="mb-4 rounded-2xl border border-[var(--emerald)] bg-[var(--emerald-container)] text-[var(--on-emerald-container)] p-3 flex items-center justify-between gap-2 text-sm font-bold">
            <span>{s.updateAvailableTitle.replace('%s', availableUpdate.versionName)}</span>
            <span className="flex items-center gap-2">
              <a href={availableUpdate.downloadUrl} target="_blank" rel="noreferrer" className="underline">
                {s.updateDownloadButton}
              </a>
              <button type="button" onClick={dismissUpdate} aria-label={s.dismissAction} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </span>
          </div>
        )}
        {renderScreen()}
      </main>

      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex" onClick={() => setMenuOpen(false)}>
          <div
            className="w-72 max-w-[85vw] h-full overflow-y-auto bg-[var(--surface)] p-3 space-y-1"
            onClick={(e) => e.stopPropagation()}
          >
            {menuItem('🐑', t.animals, () => go('animals'))}
            {menuItem('🔢', t.counter, () => go('counter'))}
            {menuItem('🌐', prefs.language === AppLanguage.SINDHI ? 'English' : 'سنڌي', toggleLanguage)}
            {menuItem(prefs.isDarkTheme ? '☀️' : '🌙', prefs.isDarkTheme ? s.lightMode : s.darkMode, toggleTheme)}
            {!canSwitchBothSides && !isInvitedUserOnly && Boolean(prefs.caretakerPinHash) &&
              menuItem('🔑', s.changeMyPinMenu, () => setShowOwnPin(true))}
            {menuItem('💾', s.connectSyncMenuLabel, () => setShowStorage(true))}
            {menuItem('🔒', s.switchUserLock, lockWorkspace)}
            {firebaseUser && menuItem('🚪', s.firebaseSignOutAction, signOutGoogle)}
          </div>
        </div>
      )}

      <OfflineIndicator />
      {toastMessage && (
        <div
          onClick={clearToast}
          className="no-print fixed bottom-6 inset-x-4 max-w-md mx-auto z-50 rounded-2xl bg-[var(--ink)] text-[var(--bg)] px-4 py-3 text-sm font-bold shadow-lg text-center cursor-pointer"
        >
          {toastMessage}
        </div>
      )}
      {receipt && <ReceiptViewerDialog receiptBase64={receipt} onClose={() => setReceipt(null)} />}
      {showNotifications && (
        <NotificationsModal onClose={() => setShowNotifications(false)} onReplyQuestion={setReplyEntry} />
      )}
      {replyEntry && <UserReplyDialog entry={replyEntry} onClose={() => setReplyEntry(null)} />}
      {showOwnPin && <ChangeOwnPinDialog onClose={() => setShowOwnPin(false)} />}
      {showStorage && <StorageInfoDialog onClose={() => setShowStorage(false)} />}
    </div>
  );
};
