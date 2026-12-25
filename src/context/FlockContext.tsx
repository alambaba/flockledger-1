import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { auth, firebaseConfigInfo, googleProvider } from '../firebase/config';
import {
  getNativeAppSignatures,
  isNativeAndroidApp,
  nativeGoogleSignIn,
  nativeGoogleSignOut,
} from '../services/nativeGoogleAuth';
import { AppStrings, getStrings } from '../i18n/strings';
import {
  BackupSyncMeta,
  buildFullSafetyBackupJson,
  checkAppUpdate,
  downloadFullSafetyBackup,
  exportCsvFile,
  getLocalDateKey,
  listSavedSnapshots,
  parseFullSafetyBackupJson,
  performBackup,
  saveDailySnapshot,
  SavedBackupSnapshot,
  triggerDownload,
} from '../services/backup';
import {
  triggerEntryWebhook,
  triggerAllDataWebhook,
  WebhookSendResult,
} from '../services/webhook';
import {
  generateSalt,
  hashPin,
  loadPreferences,
  savePreferences,
  verifyPin,
} from '../services/preferences';
import {
  BOOTSTRAPPED_ADMIN_EMAILS,
  createDefaultFarm,
  deleteAnimalRemote,
  deleteCommentRemote,
  deleteEntryRemote,
  deleteFarmRemote,
  deleteFlockPhotoRemote,
  deleteNotificationRemote,
  deleteShepherdRemote,
  getCaretakerAllowedCategories,
  loadFlockPhotos,
  loadLocalStore,
  loadSheepCounts,
  LocalStoreData,
  PRIMARY_ADMIN_EMAIL,
  purgeStaleFarmDocsRemote,
  resetFarmUserPinRemote,
  saveAnimalRemote,
  saveCommentRemote,
  saveEntryRemote,
  saveFarmPresenceRemote,
  saveFarmRemote,
  saveFarmUserPinRemote,
  saveFlockPhotoRemote,
  saveFlockPhotos,
  saveLocalStore,
  saveNotificationRemote,
  saveSheepCounts,
  saveShepherdRemote,
  subscribeToFarmAnimals,
  subscribeToFarmComments,
  subscribeToFarmEntries,
  subscribeToFarmFlockPhotos,
  subscribeToFarmNotifications,
  subscribeToFarms,
  subscribeToFarmShepherds,
  subscribeToInvitedFarmAccess,
  syncWithCloud,
} from '../services/storage';
import {
  AnimalOrigin,
  AnimalRecord,
  AnimalRegisterSummary,
  AnimalSex,
  AnimalStage,
  AppLanguage,
  AppRole,
  AppRoute,
  ApprovalStatus,
  AvailableAppUpdate,
  BackupExecutionResult,
  BiometricVerificationMethod,
  CommentStatus,
  EntryCategory,
  ExpenseSubCategory,
  Farm,
  FarmNotification,
  FarmStockItem,
  FarmSummary,
  FlockPhoto,
  LedgerEntry,
  MonthlyBudgetStatus,
  NotificationType,
  PaymentMethod,
  ReportComment,
  SheepCountRecord,
  SheepMarker,
  ShepherdProfile,
  StockCategory,
  StockExchangeDraft,
  StockSaleDraft,
  UserPreferences,
} from '../types/farm';
import {
  computeAnimalRegisterSummary,
  computeFarmSummary,
  computeMonthlyBudgetStatus,
  formatPKR,
  makeCleanId,
} from '../utils/farmCalculations';

export const USER_ALLOWED_ROUTES: AppRoute[] = [
  'fundflow',
  'ledger',
  'trade',
  'animals',
  'salaries',
  'medical',
  'budget',
  'loans',
  'reports',
  'counter',
];

export interface AnimalDraft {
  id?: string;
  tagNumber: string;
  name: string;
  sex: AnimalSex;
  stage: AnimalStage;
  origin: AnimalOrigin;
  count: number;
  motherTag: string;
  breedOrColor: string;
  purchasePrice: number;
  eventDateMillis: number;
  photoBase64: string | null;
  note: string;
}

export interface EntryDraft {
  id?: string;
  category: EntryCategory;
  subCategory: string;
  amount: number;
  livestockCount: number;
  shepherdName: string;
  title: string;
  note: string;
  receiptBase64: string | null;
  entryDateMillis: number;
  paymentMethod: PaymentMethod;
  biometricMethod?: BiometricVerificationMethod;
  biometricVerifiedAtMillis?: number;
  biometricProofNote?: string;
  biometricPhotoBase64?: string | null;
}

export interface ShepherdDraft {
  shepherdId?: string;
  previousName?: string;
  name: string;
  cnic?: string;
  phoneNumber?: string;
  fatherName?: string;
  fixedSalary?: number;
  photoBase64?: string | null;
}

interface FlockContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  offlineSessionActive: boolean;
  isSigningIn: boolean;
  isSyncing: boolean;
  authError: string | null;
  cloudSyncError: string | null;
  androidSha1Hint: string | null;
  unauthorizedDomainHint: string | null;
  prefs: UserPreferences;
  s: AppStrings;
  isRtl: boolean;
  hasPinsConfigured: boolean;
  unlockedRole: AppRole | null;
  mustChangeUserPin: boolean;
  needsUserPinCreation: boolean;
  isConfirmedAdminAccount: boolean;
  isAdmin: boolean;
  canSwitchBothSides: boolean;
  isInvitedUserOnly: boolean;
  isWaitingForAdminInvite: boolean;
  canUnlockAdmin: boolean;
  isUserActive: boolean;
  pendingUploadCount: number;
  lastSyncedAtMillis: number | null;
  activeFarmOwnerId: string;
  activeRoute: AppRoute;
  setActiveRoute: (route: AppRoute) => void;
  farms: Farm[];
  activeFarm: Farm;
  entries: LedgerEntry[];
  allEntries: LedgerEntry[];
  comments: ReportComment[];
  notifications: FarmNotification[];
  unreadNotificationCount: number;
  flockPhotos: FlockPhoto[];
  sheepCounts: SheepCountRecord[];
  summary: FarmSummary;
  monthlyBudgetStatus: MonthlyBudgetStatus;
  toastMessage: string | null;
  clearToast: () => void;
  showToast: (msg: string) => void;
  availableUpdate: AvailableAppUpdate | null;
  dismissUpdate: () => void;
  // Auth & Sync
  signInWithGoogle: () => Promise<void>;
  signInWithEmailPassword: (email: string, password: string) => Promise<boolean>;
  signUpWithEmailPassword: (email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  continueOffline: () => void;
  signOutGoogle: () => Promise<void>;
  syncNow: () => Promise<void>;
  // Language & Theme
  toggleLanguage: () => void;
  toggleTheme: () => void;
  // PINs & Role Lock
  setupPins: (adminPin: string, caretakerPin: string) => Promise<string | null>;
  unlockWithPin: (
    pin: string,
    expectedRole?: AppRole,
    enableOffline?: boolean,
  ) => Promise<{ ok: boolean; error?: string }>;
  lockWorkspace: () => void;
  switchViewSide: (role: AppRole) => void;
  changePins: (adminPin: string, caretakerPin: string) => Promise<string | null>;
  changeOwnUserPin: (newPin: string, confirmPin: string) => Promise<string | null>;
  resetUserPin: () => Promise<void>;
  // Farms & Shepherds
  selectFarm: (farmId: string) => void;
  updateFarm: (
    farmId: string,
    name: string,
    initialFlockCount: number,
    caretakerEmails?: string[],
  ) => Promise<boolean>;
  createFarm: (name: string, initialFlockCount: number) => Promise<void>;
  keepSingleFarmAndDeleteOthers: (keepFarmId: string) => Promise<number>;
  updateOpeningFlockCount: (nextCount: number) => Promise<void>;
  shepherds: ShepherdProfile[];
  addShepherd: (name: string) => Promise<void>;
  registerShepherd: (draft: {
    name: string;
    cnic?: string;
    phoneNumber?: string;
    fatherName?: string;
    fixedSalary?: number;
    photoBase64?: string | null;
  }) => Promise<boolean>;
  updateShepherd: (draft: ShepherdDraft) => Promise<boolean>;
  deleteShepherd: (params: {
    shepherdId?: string;
    shepherdName: string;
  }) => Promise<boolean>;
  // Ledger Entries & Approval / Question Workflow
  saveEntry: (draft: EntryDraft) => Promise<boolean>;
  deleteEntry: (entryId: string) => Promise<void>;
  approveEntry: (entryId: string, adminNote?: string) => Promise<void>;
  approveAllPending: () => Promise<number>;
  rejectEntry: (entryId: string, reason?: string) => Promise<void>;
  askQuestionOnEntry: (entryId: string, questionText: string) => Promise<boolean>;
  replyToQuestionEntry: (
    entryId: string,
    replyText: string,
    updatedDraft?: Partial<EntryDraft>,
  ) => Promise<boolean>;
  // Notifications
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  // Comments
  submitComment: (entryId: string | null, commentText: string) => Promise<void>;
  resolveComment: (commentId: string, adminResponse: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;
  // Budgets & Backups
  saveBudgetCaps: (feedCap: number, medVetCap: number, thresholdPercent: number) => void;
  saveBackupConfig: (
    googleSheetWebhookUrl: string,
    siaEndpointUrl: string,
    siaBucket: string,
    siaAuthToken: string,
    updateSourceUrl: string,
  ) => Promise<void>;
  saveWebhookUrl: (url: string) => Promise<boolean>;
  sendAllDataWebhookAction: () => Promise<WebhookSendResult>;
  triggerManualBackup: () => Promise<void>;
  exportCsv: (entriesToExport?: LedgerEntry[], filenameOverride?: string) => void;
  exportFilteredJson: (entriesToExport: LedgerEntry[], dateLabel?: string) => void;
  exportSafetyJson: () => void;
  restoreSafetyJson: (rawJson: string, mode?: 'replace' | 'merge') => Promise<boolean>;
  savedSnapshots: SavedBackupSnapshot[];
  refreshSavedSnapshots: () => void;
  exportCutoffData: (cutoffMillis: number, onlyDateKey?: string) => number;
  cleanupAfterCutoff: (
    cutoffMillis: number,
  ) => Promise<{ removedEntries: number; removedAnimals: number }>;
  runUpdateCheck: () => Promise<void>;
  // Sheep Counter
  saveSheepCountRecord: (params: {
    countedSheep: number;
    note: string;
    photoDataUrl: string | null;
    markers: SheepMarker[];
  }) => SheepCountRecord;
  downloadSheepCountText: (record: SheepCountRecord) => void;
  // Flock Photos & Dashboard Background
  addFlockPhoto: (imageBase64: string, caption?: string) => Promise<void>;
  deleteFlockPhoto: (photoId: string) => Promise<void>;
  setDashboardHeroImage: (imageBase64OrDataUrl: string | null) => void;
  // Animal Register
  animals: AnimalRecord[];
  animalSummary: AnimalRegisterSummary;
  saveAnimal: (draft: AnimalDraft) => Promise<boolean>;
  promoteAnimalToAdult: (animalId: string) => Promise<void>;
  recordAnimalOutcome: (
    animalId: string,
    outcome: 'SOLD' | 'DEAD',
    qty: number,
    salePrice?: number,
    dateMillis?: number,
  ) => Promise<void>;
  deleteAnimal: (animalId: string) => Promise<void>;
  importLedgerTradeToAnimals: () => Promise<number>;
  // Stock & Inventory
  stockItems: FarmStockItem[];
  saveStockItem: (draft: Partial<FarmStockItem> & {
    itemName: string;
    category: StockCategory;
    totalQuantity: number;
    unit?: string;
    unitCost?: number;
    note?: string;
  }) => Promise<boolean>;
  recordStockSale: (draft: StockSaleDraft) => Promise<boolean>;
  recordStockUsage: (stockItemId: string, usedQty: number, note?: string) => Promise<boolean>;
  recordStockExchange: (draft: StockExchangeDraft) => Promise<boolean>;
  deleteStockItem: (stockItemId: string) => Promise<boolean>;
}

const FlockContext = createContext<FlockContextValue | null>(null);

export const FlockProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [store, setStore] = useState<LocalStoreData>(() => loadLocalStore());
  const [sheepCounts, setSheepCounts] = useState<SheepCountRecord[]>(() => loadSheepCounts());
  const [flockPhotosState, setFlockPhotosState] = useState<FlockPhoto[]>(() => loadFlockPhotos());
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [invitedFarmOwnerId, setInvitedFarmOwnerId] = useState<string | null>(null);
  const [offlineSessionActive, setOfflineSessionActive] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [androidSha1Hint, setAndroidSha1Hint] = useState<string | null>(null);
  const [unauthorizedDomainHint, setUnauthorizedDomainHint] = useState<string | null>(null);
  const [unlockedRole, setUnlockedRole] = useState<AppRole | null>(null);
  const [authenticatedAsAdmin, setAuthenticatedAsAdmin] = useState(false);
  const [mustChangeUserPin, setMustChangeUserPin] = useState(false);
  const [activeRouteState, setActiveRouteState] = useState<AppRoute>('fundflow');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [availableUpdate, setAvailableUpdate] = useState<AvailableAppUpdate | null>(null);
  const [syncedAuthUid, setSyncedAuthUid] = useState<string | null>(null);
  const [lastSyncedAtMillis, setLastSyncedAtMillis] = useState<number | null>(null);
  const [savedSnapshots, setSavedSnapshots] = useState<SavedBackupSnapshot[]>(() =>
    listSavedSnapshots(),
  );
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const initializedNotifScopeRef = useRef<string>('');
  const sheetSyncPromiseRef = useRef<Promise<void>>(Promise.resolve());
  const dirtyEntryIdsRef = useRef<Set<string>>(new Set());
  const dirtyCommentIdsRef = useRef<Set<string>>(new Set());
  const dirtyAnimalIdsRef = useRef<Set<string>>(new Set());
  const dirtyShepherdIdsRef = useRef<Set<string>>(new Set());
  const cleanedStaleAdminNotifIdsRef = useRef<Set<string>>(new Set());
  const prevEntryStatusMapRef = useRef<Map<string, ApprovalStatus>>(new Map());
  const initializedEntryStatusScopeRef = useRef<string>('');
  const prefsRef = useRef<UserPreferences>(prefs);
  prefsRef.current = prefs;
  const storeEntriesRef = useRef<LedgerEntry[]>(store.entries);
  storeEntriesRef.current = store.entries;
  const storeAnimalsRef = useRef<AnimalRecord[]>(store.animals ?? []);
  storeAnimalsRef.current = store.animals ?? [];
  const pendingUploadPhotoIdsRef = useRef<string[]>(store.pendingUploadPhotoIds ?? []);
  pendingUploadPhotoIdsRef.current = store.pendingUploadPhotoIds ?? [];
  const silentSyncRef = useRef(false);
  const lastAutoSyncAtRef = useRef(0);
  const lastSubErrorToastAtRef = useRef(0);
  const [presenceNowTick, setPresenceNowTick] = useState(() => Date.now());

  const extractReadableError = useCallback((err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed && typeof parsed.error === 'string') return parsed.error;
    } catch {
      // plain string
    }
    return raw;
  }, []);

  const s = useMemo(() => getStrings(prefs.language), [prefs.language]);
  const isRtl = prefs.language === AppLanguage.SINDHI;

  const currentUserEmail = (firebaseUser?.email ?? '').trim().toLowerCase();
  const isBootstrappedAdminEmail = BOOTSTRAPPED_ADMIN_EMAILS.includes(currentUserEmail);

  const activeFarm = useMemo(() => {
    return (
      store.farms.find((f) => f.id === prefs.selectedFarmId) ??
      store.farms[0] ??
      createDefaultFarm(firebaseUser?.uid ?? 'local_admin', currentUserEmail)
    );
  }, [store.farms, prefs.selectedFarmId, firebaseUser?.uid, currentUserEmail]);

  const activeFarmOwnerId = useMemo(() => {
    if (invitedFarmOwnerId) return invitedFarmOwnerId;
    if (activeFarm.ownerId && activeFarm.ownerId !== 'local_admin') return activeFarm.ownerId;
    return firebaseUser?.uid ?? 'local_admin';
  }, [invitedFarmOwnerId, activeFarm.ownerId, firebaseUser?.uid]);

  const isInvitedUserOnly = useMemo(() => {
    if (!firebaseUser || isBootstrappedAdminEmail) return false;
    if (invitedFarmOwnerId && invitedFarmOwnerId !== firebaseUser.uid) return true;
    if (
      activeFarm.ownerId &&
      activeFarm.ownerId !== 'local_admin' &&
      activeFarm.ownerId !== firebaseUser.uid
    ) {
      return true;
    }
    return false;
  }, [firebaseUser, isBootstrappedAdminEmail, invitedFarmOwnerId, activeFarm.ownerId]);

  const canUnlockAdmin = useMemo(() => {
    if (firebaseUser) {
      return isBootstrappedAdminEmail && !isInvitedUserOnly;
    }
    return true;
  }, [firebaseUser, isBootstrappedAdminEmail, isInvitedUserOnly]);

  const isConfirmedAdminAccount = useMemo(() => {
    if (!firebaseUser) return false;
    return isBootstrappedAdminEmail && !isInvitedUserOnly;
  }, [firebaseUser, isBootstrappedAdminEmail, isInvitedUserOnly]);

  const needsUserPinCreation = useMemo(() => {
    if (isInvitedUserOnly) {
      return !(activeFarm.userPinHash ?? '').trim();
    }
    return !prefs.caretakerPinHash;
  }, [isInvitedUserOnly, activeFarm.userPinHash, prefs.caretakerPinHash]);

  const isWaitingForAdminInvite = useMemo(
    () =>
      Boolean(
        firebaseUser &&
          firebaseUser.emailVerified &&
          !isConfirmedAdminAccount &&
          !isInvitedUserOnly,
      ),
    [firebaseUser, isConfirmedAdminAccount, isInvitedUserOnly],
  );

  const pendingUploadCount = useMemo(
    () =>
      (store.pendingUploadEntryIds?.length ?? 0) +
      (store.pendingUploadCommentIds?.length ?? 0) +
      (store.pendingUploadAnimalIds?.length ?? 0) +
      (store.pendingUploadPhotoIds?.length ?? 0) +
      (store.pendingUploadShepherdIds?.length ?? 0) +
      (store.deletedEntryIds?.length ?? 0) +
      (store.deletedAnimalIds?.length ?? 0) +
      (store.deletedShepherdIds?.length ?? 0),
    [
      store.pendingUploadEntryIds,
      store.pendingUploadCommentIds,
      store.pendingUploadAnimalIds,
      store.pendingUploadPhotoIds,
      store.pendingUploadShepherdIds,
      store.deletedEntryIds,
      store.deletedAnimalIds,
      store.deletedShepherdIds,
    ],
  );

  const isAdmin = unlockedRole === AppRole.ADMIN && canUnlockAdmin;
  const canSwitchBothSides = authenticatedAsAdmin && canUnlockAdmin;
  const hasPinsConfigured = Boolean(prefs.adminPinHash && prefs.pinSalt);

  useEffect(() => {
    if (!isAdmin) return;
    setPresenceNowTick(Date.now());
    const id = window.setInterval(() => setPresenceNowTick(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, [isAdmin]);

  const isUserActive = useMemo(() => {
    if (!activeFarm.caretakerActive) return false;
    const lastSeen = activeFarm.caretakerLastSeenMillis ?? 0;
    if (!lastSeen) return false;
    return presenceNowTick - lastSeen < 90_000;
  }, [activeFarm.caretakerActive, activeFarm.caretakerLastSeenMillis, presenceNowTick]);

  // Real-time User/Caretaker presence heartbeat when using the app
  useEffect(() => {
    const isCaretakerClientSession =
      authReady &&
      Boolean(firebaseUser) &&
      Boolean(firebaseUser?.emailVerified) &&
      syncedAuthUid === firebaseUser?.uid &&
      activeFarmOwnerId !== 'local_admin' &&
      Boolean(activeFarm.id) &&
      (isInvitedUserOnly || unlockedRole === AppRole.CARETAKER);

    if (!isCaretakerClientSession || !currentUserEmail) return;

    const sendPresence = (active: boolean) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void saveFarmPresenceRemote(activeFarmOwnerId, activeFarm.id, {
        caretakerActive: active,
        caretakerLastSeenMillis: Date.now(),
        caretakerActiveEmail: currentUserEmail,
      });
    };

    const isVisible =
      typeof document === 'undefined' || document.visibilityState !== 'hidden';
    sendPresence(isVisible);

    const intervalId = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        sendPresence(true);
      }
    }, 30_000);

    const onVisibility = () => {
      sendPresence(document.visibilityState !== 'hidden');
    };
    const onPageHide = () => {
      sendPresence(false);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [
    authReady,
    firebaseUser,
    syncedAuthUid,
    activeFarmOwnerId,
    activeFarm.id,
    isInvitedUserOnly,
    unlockedRole,
    currentUserEmail,
  ]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.isDarkTheme);
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = prefs.language;
  }, [prefs.isDarkTheme, prefs.language, isRtl]);

  const setActiveRoute = useCallback(
    (route: AppRoute) => {
      if (!isAdmin && !USER_ALLOWED_ROUTES.includes(route)) {
        setActiveRouteState('fundflow');
        showToast(s.userCannotAccessAdminMsg);
        return;
      }
      setActiveRouteState(route);
    },
    [isAdmin, s.userCannotAccessAdminMsg, showToast],
  );

  const activeRoute = useMemo<AppRoute>(() => {
    if (!isAdmin && !USER_ALLOWED_ROUTES.includes(activeRouteState)) {
      return 'fundflow';
    }
    return activeRouteState;
  }, [isAdmin, activeRouteState]);

  const updatePrefs = useCallback((updater: (prev: UserPreferences) => UserPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      savePreferences(next);
      return next;
    });
  }, []);

  const updateStore = useCallback((updater: (prev: LocalStoreData) => LocalStoreData) => {
    setStore((prev) => {
      const next = updater(prev);
      saveLocalStore(next);
      return next;
    });
  }, []);

  const pickPreferredFarmId = useCallback(
    (
      farms: Farm[],
      entriesList: LedgerEntry[],
      animalsList: AnimalRecord[],
      currentSelectedId: string,
    ): string => {
      if (farms.length === 0) return currentSelectedId;
      const farmHasActivity = (farm: Farm) =>
        entriesList.some((e) => e.farmId === farm.id) ||
        animalsList.some((a) => a.farmId === farm.id) ||
        farm.initialFlockCount > 0 ||
        farm.shepherds.length > 0;
      const farmScore = (farm: Farm) => {
        const entryCount = entriesList.filter((e) => e.farmId === farm.id).length;
        const animalCount = animalsList.filter((a) => a.farmId === farm.id).length;
        return (
          entryCount * 100 +
          animalCount * 50 +
          (farm.initialFlockCount > 0 ? 20 : 0) +
          (farm.shepherds.length > 0 ? 10 : 0) +
          (farm.id !== 'farm_default' ? 1 : 0)
        );
      };
      const currentFarm = farms.find((f) => f.id === currentSelectedId);
      if (currentFarm && (farmHasActivity(currentFarm) || currentFarm.id !== 'farm_default')) {
        return currentFarm.id;
      }
      const bestFarm = [...farms].sort((a, b) => farmScore(b) - farmScore(a))[0];
      if (bestFarm && (farmHasActivity(bestFarm) || bestFarm.id !== 'farm_default')) {
        return bestFarm.id;
      }
      return currentFarm?.id ?? bestFarm?.id ?? farms[0].id;
    },
    [],
  );

  const captureSafetySnapshot = useCallback(
    (
      farmsList: Farm[],
      allEntriesList: LedgerEntry[],
      allAnimalsList: AnimalRecord[],
      targetFarmId?: string,
    ) => {
      if (allEntriesList.length === 0 && allAnimalsList.length === 0) return;
      const fid = targetFarmId ?? activeFarm.id;
      const scopedEntries = allEntriesList.filter((e) => e.farmId === fid);
      const scopedAnimals = allAnimalsList.filter((a) => a.farmId === fid);
      if (scopedEntries.length === 0 && scopedAnimals.length === 0) {
        saveDailySnapshot(farmsList, allEntriesList, allAnimalsList);
      } else {
        saveDailySnapshot(farmsList, scopedEntries, scopedAnimals);
      }
      setSavedSnapshots(listSavedSnapshots());
    },
    [activeFarm.id],
  );

  const runCloudSyncForUser = useCallback(
    async (user: User) => {
      if (!user.emailVerified || auth.currentUser?.uid !== user.uid) {
        setSyncedAuthUid(null);
        setCloudSyncError(null);
        setIsSyncing(false);
        setAuthReady(true);
        return;
      }
      setSyncedAuthUid(null);
      setCloudSyncError(null);
      setIsSyncing(true);
      setAuthReady(true);
      let timeoutId: number | undefined;
      try {
        const currentLocal = loadLocalStore();
        const localCount = currentLocal.entries.length + (currentLocal.animals?.length ?? 0);
        if (localCount > 0) {
          const preSyncFarmId = pickPreferredFarmId(
            currentLocal.farms,
            currentLocal.entries,
            currentLocal.animals ?? [],
            prefsRef.current.selectedFarmId,
          );
          captureSafetySnapshot(
            currentLocal.farms,
            currentLocal.entries,
            currentLocal.animals ?? [],
            preSyncFarmId,
          );
        }
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutId = window.setTimeout(() => {
            reject(new Error('Firebase sync timed out. Check internet connection and retry.'));
          }, 40_000);
        });
        const {
          merged,
          uploadedCount,
          downloadedCount,
          invitedFarmOwnerId: foreignOwner,
          flockPhotos: syncedPhotos,
        } = await Promise.race([
          syncWithCloud(user.uid, user.email, currentLocal),
          timeoutPromise,
        ]);
        setStore(merged);
        setLastSyncedAtMillis(Date.now());
        if (syncedPhotos) {
          setFlockPhotosState(syncedPhotos);
        }
        setInvitedFarmOwnerId(foreignOwner);
        const userEmailLower = (user.email ?? '').trim().toLowerCase();
        const isCloudAdminUser = BOOTSTRAPPED_ADMIN_EMAILS.includes(userEmailLower);
        const preferredId = pickPreferredFarmId(
          merged.farms,
          merged.entries,
          merged.animals ?? [],
          prefsRef.current.selectedFarmId,
        );
        const mergedCount = merged.entries.length + (merged.animals?.length ?? 0);
        if (mergedCount >= localCount && mergedCount > 0) {
          captureSafetySnapshot(
            merged.farms,
            merged.entries,
            merged.animals ?? [],
            preferredId,
          );
        }
        updatePrefs((p) => {
          const selectedId = pickPreferredFarmId(
            merged.farms,
            merged.entries,
            merged.animals ?? [],
            p.selectedFarmId,
          );
          const targetFarm = merged.farms.find((f) => f.id === selectedId) ?? merged.farms[0];
          const syncedSheetUrl = (targetFarm?.googleSheetWebhookUrl || p.googleSheetWebhookUrl || '').trim();
          return {
            ...p,
            selectedFarmId: selectedId,
            ...(syncedSheetUrl && syncedSheetUrl !== p.googleSheetWebhookUrl
              ? { googleSheetWebhookUrl: syncedSheetUrl }
              : {}),
          };
        });
        if (!isCloudAdminUser) {
          setAuthenticatedAsAdmin(false);
          setMustChangeUserPin(false);
          setUnlockedRole(null);
          setActiveRouteState('fundflow');
        }
        if (uploadedCount > 0) {
          showToast(
            s.cloudSyncDoneMsg
              .replace('%d', String(uploadedCount))
              .replace('%d', String(downloadedCount)),
          );
        }
      } catch (err) {
        const readable = extractReadableError(err);
        const lower = readable.toLowerCase();
        const friendlyError =
          lower.includes('timed out') ||
          lower.includes('client is offline') ||
          lower.includes('unavailable') ||
          lower.includes('network-request-failed')
            ? s.googleAuthNetworkErrorMsg
            : readable;
        console.warn('Initial cloud sync warning:', err);
        setCloudSyncError(friendlyError);
        showToast(`${s.cloudSyncErrorPrefix} ${friendlyError}`);
      } finally {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
        setSyncedAuthUid(user.uid);
        setIsSyncing(false);
      }
    },
    [
      captureSafetySnapshot,
      extractReadableError,
      pickPreferredFarmId,
      s.cloudSyncDoneMsg,
      s.cloudSyncErrorPrefix,
      s.googleAuthNetworkErrorMsg,
      showToast,
      updatePrefs,
    ],
  );

  // Check web redirect sign-in result on startup (for mobile browsers where popups are blocked)
  useEffect(() => {
    if (isNativeAndroidApp()) return;
    let active = true;
    getRedirectResult(auth)
      .then((res) => {
        if (!active || !res?.user) return;
        setOfflineSessionActive(false);
        setAuthError(null);
        setUnauthorizedDomainHint(null);
        updatePrefs((p) => ({ ...p, offlineContinueEnabled: false }));
      })
      .catch((err) => {
        if (!active) return;
        const code = (err as { code?: string })?.code ?? '';
        const raw = extractReadableError(err);
        console.warn('Google redirect sign-in result warning:', err);
        if (code === 'auth/unauthorized-domain' || raw.includes('auth/unauthorized-domain')) {
          const host = typeof window !== 'undefined' ? window.location.hostname.trim() : '';
          if (host) setUnauthorizedDomainHint(host);
          setAuthError(s.googleAuthUnauthorizedDomainMsg);
          return;
        }
        setAuthError(raw);
      });
    return () => {
      active = false;
    };
  }, [extractReadableError, s.googleAuthUnauthorizedDomainMsg, updatePrefs]);

  // Auth listener & initial bidirectional sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        if (user.emailVerified) {
          setOfflineSessionActive(false);
          setAuthError(null);
          setAndroidSha1Hint(null);
          setUnauthorizedDomainHint(null);
        }
        await runCloudSyncForUser(user);
      } else {
        setInvitedFarmOwnerId(null);
        setSyncedAuthUid(null);
        setCloudSyncError(null);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [runCloudSyncForUser]);

  // Lock remote invited user if Admin reset their User PIN from another device
  useEffect(() => {
    if (
      isInvitedUserOnly &&
      unlockedRole === AppRole.CARETAKER &&
      !(activeFarm.userPinHash ?? '').trim()
    ) {
      setAuthenticatedAsAdmin(false);
      setMustChangeUserPin(false);
      setUnlockedRole(null);
    }
  }, [isInvitedUserOnly, unlockedRole, activeFarm.userPinHash]);

  // Auto-discover invitation in real time if Admin adds this User's email (or co-admin farm links) while signed in
  useEffect(() => {
    const cleanEmail = (firebaseUser?.email ?? '').trim().toLowerCase();
    if (
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      invitedFarmOwnerId ||
      !cleanEmail ||
      cleanEmail === PRIMARY_ADMIN_EMAIL
    ) {
      return;
    }
    const unsubAccess = subscribeToInvitedFarmAccess(
      cleanEmail,
      async (ownerId) => {
        if (
          ownerId === firebaseUser.uid ||
          auth.currentUser?.uid !== firebaseUser.uid ||
          !auth.currentUser?.emailVerified
        ) {
          return;
        }
        try {
          const currentLocal = loadLocalStore();
          const {
            merged,
            invitedFarmOwnerId: foreignOwner,
            flockPhotos: syncedPhotos,
          } = await syncWithCloud(
            firebaseUser.uid,
            firebaseUser.email,
            currentLocal,
          );
          if (foreignOwner) {
            setStore(merged);
            if (syncedPhotos) {
              setFlockPhotosState(syncedPhotos);
            }
            setInvitedFarmOwnerId(foreignOwner);
            const isCloudAdminUser = BOOTSTRAPPED_ADMIN_EMAILS.includes(cleanEmail);
            updatePrefs((p) => {
              const nextFarmId = pickPreferredFarmId(
                merged.farms,
                merged.entries,
                merged.animals ?? [],
                p.selectedFarmId,
              );
              const targetFarm = merged.farms.find((f) => f.id === nextFarmId) ?? merged.farms[0];
              const syncedSheetUrl = (targetFarm?.googleSheetWebhookUrl || p.googleSheetWebhookUrl || '').trim();
              return {
                ...p,
                selectedFarmId: nextFarmId,
                ...(syncedSheetUrl && syncedSheetUrl !== p.googleSheetWebhookUrl
                  ? { googleSheetWebhookUrl: syncedSheetUrl }
                  : {}),
              };
            });
            if (!isCloudAdminUser) {
              setAuthenticatedAsAdmin(false);
              setMustChangeUserPin(false);
              setUnlockedRole(null);
              setActiveRouteState('fundflow');
            }
          }
        } catch (err) {
          console.warn('Auto-link invited farm failed:', err);
        }
      },
      firebaseUser.uid,
    );
    return () => unsubAccess();
  }, [authReady, firebaseUser, invitedFarmOwnerId, pickPreferredFarmId, updatePrefs]);

  // Live Firestore subscriptions when authenticated (gated until initial sync resolves ownerUid)
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      syncedAuthUid !== firebaseUser.uid ||
      auth.currentUser?.uid !== firebaseUser.uid ||
      !auth.currentUser?.emailVerified
    ) {
      return;
    }
    const ownerUid = invitedFarmOwnerId ?? firebaseUser.uid;
    const isSelfOwner = ownerUid === firebaseUser.uid || isBootstrappedAdminEmail;
    const notifySubscriptionError = (label: string, err: Error) => {
      console.warn(`${label} subscription warning:`, err);
      const readable = extractReadableError(err);
      setCloudSyncError(readable);
      const now = Date.now();
      if (now - lastSubErrorToastAtRef.current > 10_000) {
        lastSubErrorToastAtRef.current = now;
        showToast(`${s.cloudSyncErrorPrefix} ${readable}`);
      }
    };
    const unsubFarms = subscribeToFarms(
      ownerUid,
      firebaseUser.email,
      isSelfOwner,
      (remoteFarms) => {
        if (remoteFarms.length === 0) return;
        setCloudSyncError(null);
        updateStore((prev) => ({
          ...prev,
          farms: remoteFarms,
        }));
        updatePrefs((p) => {
          const currentSelectedFarm = remoteFarms.find((f) => f.id === p.selectedFarmId);
          const currentHasRealActivity = Boolean(
            currentSelectedFarm &&
              (storeEntriesRef.current.some((e) => e.farmId === currentSelectedFarm.id) ||
                storeAnimalsRef.current.some((a) => a.farmId === currentSelectedFarm.id) ||
                currentSelectedFarm.initialFlockCount > 0 ||
                currentSelectedFarm.shepherds.length > 0),
          );
          const nextFarmId =
            currentSelectedFarm && (currentHasRealActivity || isSelfOwner)
              ? currentSelectedFarm.id
              : pickPreferredFarmId(
                  remoteFarms,
                  storeEntriesRef.current,
                  storeAnimalsRef.current,
                  p.selectedFarmId,
                );
          const targetFarm = remoteFarms.find((f) => f.id === nextFarmId) ?? remoteFarms[0];
          const remoteSheetUrl = (targetFarm?.googleSheetWebhookUrl ?? '').trim();
          const needFarmSelect = nextFarmId !== p.selectedFarmId;
          const needSheetSync = Boolean(remoteSheetUrl && remoteSheetUrl !== p.googleSheetWebhookUrl);
          if (!needFarmSelect && !needSheetSync) return p;
          return {
            ...p,
            selectedFarmId: nextFarmId,
            ...(needSheetSync
              ? { googleSheetWebhookUrl: remoteSheetUrl }
              : {}),
          };
        });
      },
      (err) => {
        notifySubscriptionError('Farms', err);
      },
    );
    return () => unsubFarms();
  }, [authReady, extractReadableError, firebaseUser, syncedAuthUid, invitedFarmOwnerId, isBootstrappedAdminEmail, pickPreferredFarmId, s.cloudSyncErrorPrefix, showToast, updatePrefs, updateStore]);

  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      auth.currentUser?.uid !== firebaseUser.uid ||
      !auth.currentUser?.emailVerified ||
      syncedAuthUid !== firebaseUser.uid ||
      !activeFarm.id
    ) {
      return;
    }
    const ownerUid = activeFarmOwnerId;
    if (!ownerUid || ownerUid === 'local_admin') return;
    const isSelfOwner = ownerUid === firebaseUser.uid || isBootstrappedAdminEmail;
    const fid = activeFarm.id;
    const notifySubError = (label: string, err: Error) => {
      console.warn(`${label} subscription warning:`, err);
      const readable = extractReadableError(err);
      setCloudSyncError(readable);
      const now = Date.now();
      if (now - lastSubErrorToastAtRef.current > 10_000) {
        lastSubErrorToastAtRef.current = now;
        showToast(`${s.cloudSyncErrorPrefix} ${readable}`);
      }
    };

    const unsubEntries = subscribeToFarmEntries(
      ownerUid,
      fid,
      firebaseUser.email,
      isSelfOwner,
      (remoteEntries) => {
        setCloudSyncError(null);
        updateStore((prev) => {
          const pendingIds = new Set(prev.pendingUploadEntryIds ?? []);
          const deletedIds = new Set(
            (prev.deletedEntryIds ?? [])
              .filter((d) => d.farmId === fid)
              .map((d) => d.id),
          );
          const visibleRemoteEntries = remoteEntries.filter((e) => !deletedIds.has(e.id));
          const remoteById = new Map(visibleRemoteEntries.map((e) => [e.id, e]));
          const preservedPending = prev.entries.filter((e) => {
            if (e.farmId !== fid || deletedIds.has(e.id)) return false;
            const isUnsynced = dirtyEntryIdsRef.current.has(e.id) || pendingIds.has(e.id);
            if (!isUnsynced) return false;
            const remote = remoteById.get(e.id);
            return !remote || e.updatedAtMillis > remote.updatedAtMillis;
          });
          const preservedIds = new Set(preservedPending.map((e) => e.id));
          for (const e of visibleRemoteEntries) {
            if (!preservedIds.has(e.id)) {
              dirtyEntryIdsRef.current.delete(e.id);
            }
          }
          return {
            ...prev,
            entries: [
              ...prev.entries.filter((e) => e.farmId !== fid),
              ...preservedPending,
              ...visibleRemoteEntries.filter((e) => !preservedIds.has(e.id)),
            ].sort((a, b) => b.entryDateMillis - a.entryDateMillis),
            pendingUploadEntryIds: (prev.pendingUploadEntryIds ?? []).filter(
              (id) =>
                !remoteById.has(id) ||
                dirtyEntryIdsRef.current.has(id) ||
                preservedIds.has(id),
            ),
          };
        });
      },
      (err) => {
        notifySubError('Entries', err);
      },
    );

    const unsubComments = subscribeToFarmComments(
      ownerUid,
      fid,
      firebaseUser.email,
      isSelfOwner,
      (remoteComments) => {
        updateStore((prev) => {
          const pendingIds = new Set(prev.pendingUploadCommentIds ?? []);
          const remoteById = new Map(remoteComments.map((c) => [c.id, c]));
          const preservedPending = prev.comments.filter((c) => {
            if (c.farmId !== fid) return false;
            const isUnsynced = dirtyCommentIdsRef.current.has(c.id) || pendingIds.has(c.id);
            if (!isUnsynced) return false;
            const remote = remoteById.get(c.id);
            return !remote || c.createdAtMillis > remote.createdAtMillis;
          });
          const preservedIds = new Set(preservedPending.map((c) => c.id));
          for (const c of remoteComments) {
            if (!preservedIds.has(c.id)) {
              dirtyCommentIdsRef.current.delete(c.id);
            }
          }
          return {
            ...prev,
            comments: [
              ...prev.comments.filter((c) => c.farmId !== fid),
              ...preservedPending,
              ...remoteComments.filter((c) => !preservedIds.has(c.id)),
            ].sort((a, b) => b.createdAtMillis - a.createdAtMillis),
            pendingUploadCommentIds: (prev.pendingUploadCommentIds ?? []).filter(
              (id) =>
                !remoteById.has(id) ||
                dirtyCommentIdsRef.current.has(id) ||
                preservedIds.has(id),
            ),
          };
        });
      },
      (err) => {
        notifySubError('Comments', err);
      },
    );

    const unsubNotifs = subscribeToFarmNotifications(
      ownerUid,
      fid,
      firebaseUser.email,
      isSelfOwner,
      (remoteNotifs) => {
        updateStore((prev) => ({
          ...prev,
          notifications: [
            ...(prev.notifications ?? []).filter((n) => n.farmId !== fid),
            ...remoteNotifs,
          ].sort((a, b) => b.createdAtMillis - a.createdAtMillis),
        }));
      },
      (err) => {
        notifySubError('Notifications', err);
      },
    );

    const unsubPhotos = subscribeToFarmFlockPhotos(
      ownerUid,
      fid,
      firebaseUser.email,
      isSelfOwner,
      (remotePhotos) => {
        const remotePhotoIds = new Set(remotePhotos.map((p) => p.id));
        const pendingPhotoSet = new Set(pendingUploadPhotoIdsRef.current);
        setFlockPhotosState((prev) => {
          const preservedPending = prev.filter(
            (p) => p.farmId === fid && pendingPhotoSet.has(p.id) && !remotePhotoIds.has(p.id),
          );
          const next = [
            ...prev.filter((p) => p.farmId !== fid),
            ...preservedPending,
            ...remotePhotos,
          ].sort((a, b) => b.createdAtMillis - a.createdAtMillis);
          saveFlockPhotos(next);
          return next;
        });
        updateStore((prev) => ({
          ...prev,
          pendingUploadPhotoIds: (prev.pendingUploadPhotoIds ?? []).filter(
            (id) => !remotePhotoIds.has(id),
          ),
        }));
      },
      (err) => {
        notifySubError('FlockPhotos', err);
      },
    );

    const unsubAnimals = subscribeToFarmAnimals(
      ownerUid,
      fid,
      firebaseUser.email,
      isSelfOwner,
      (remoteAnimals) => {
        updateStore((prev) => {
          const pendingIds = new Set(prev.pendingUploadAnimalIds ?? []);
          const deletedIds = new Set(
            (prev.deletedAnimalIds ?? [])
              .filter((d) => d.farmId === fid)
              .map((d) => d.id),
          );
          const visibleRemoteAnimals = remoteAnimals.filter((a) => !deletedIds.has(a.id));
          const remoteById = new Map(visibleRemoteAnimals.map((a) => [a.id, a]));
          const preservedPending = (prev.animals ?? []).filter((a) => {
            if (a.farmId !== fid || deletedIds.has(a.id)) return false;
            const isUnsynced = dirtyAnimalIdsRef.current.has(a.id) || pendingIds.has(a.id);
            if (!isUnsynced) return false;
            const remote = remoteById.get(a.id);
            return !remote || a.updatedAtMillis > remote.updatedAtMillis;
          });
          const preservedIds = new Set(preservedPending.map((a) => a.id));
          for (const a of visibleRemoteAnimals) {
            if (!preservedIds.has(a.id)) {
              dirtyAnimalIdsRef.current.delete(a.id);
            }
          }
          return {
            ...prev,
            animals: [
              ...(prev.animals ?? []).filter((a) => a.farmId !== fid),
              ...preservedPending,
              ...visibleRemoteAnimals.filter((a) => !preservedIds.has(a.id)),
            ].sort(
              (a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
            ),
            pendingUploadAnimalIds: (prev.pendingUploadAnimalIds ?? []).filter(
              (id) =>
                !remoteById.has(id) ||
                dirtyAnimalIdsRef.current.has(id) ||
                preservedIds.has(id),
            ),
          };
        });
      },
      (err) => {
        notifySubError('Animals', err);
      },
    );

    const unsubShepherds = subscribeToFarmShepherds(
      ownerUid,
      fid,
      firebaseUser.email,
      isSelfOwner,
      (remoteShepherds) => {
        updateStore((prev) => {
          const pendingIds = new Set(prev.pendingUploadShepherdIds ?? []);
          const deletedIds = new Set(
            (prev.deletedShepherdIds ?? [])
              .filter((d) => d.farmId === fid)
              .map((d) => d.id),
          );
          const visibleRemoteShepherds = remoteShepherds.filter((sh) => !deletedIds.has(sh.id));
          const remoteById = new Map(visibleRemoteShepherds.map((sh) => [sh.id, sh]));
          const preservedPending = (prev.shepherds ?? []).filter((sh) => {
            if (sh.farmId !== fid || deletedIds.has(sh.id)) return false;
            const isUnsynced = dirtyShepherdIdsRef.current.has(sh.id) || pendingIds.has(sh.id);
            if (!isUnsynced) return false;
            const remote = remoteById.get(sh.id);
            return !remote || sh.updatedAtMillis > remote.updatedAtMillis;
          });
          const preservedIds = new Set(preservedPending.map((sh) => sh.id));
          for (const sh of visibleRemoteShepherds) {
            if (!preservedIds.has(sh.id)) {
              dirtyShepherdIdsRef.current.delete(sh.id);
            }
          }
          return {
            ...prev,
            shepherds: [
              ...(prev.shepherds ?? []).filter((sh) => sh.farmId !== fid),
              ...preservedPending,
              ...visibleRemoteShepherds.filter((sh) => !preservedIds.has(sh.id)),
            ].sort((a, b) => a.createdAtMillis - b.createdAtMillis),
            pendingUploadShepherdIds: (prev.pendingUploadShepherdIds ?? []).filter(
              (id) =>
                !remoteById.has(id) ||
                dirtyShepherdIdsRef.current.has(id) ||
                preservedIds.has(id),
            ),
          };
        });
      },
      (err) => {
        notifySubError('Shepherds', err);
      },
    );

    return () => {
      unsubEntries();
      unsubComments();
      unsubNotifs();
      unsubPhotos();
      unsubAnimals();
      unsubShepherds();
    };
  }, [authReady, extractReadableError, firebaseUser, syncedAuthUid, activeFarm.id, activeFarmOwnerId, isBootstrappedAdminEmail, s.cloudSyncErrorPrefix, showToast, updateStore]);

  const farmEntries = useMemo(
    () =>
      store.entries
        .filter((e) => e.farmId === activeFarm.id)
        .sort((a, b) => {
          if (b.entryDateMillis !== a.entryDateMillis) {
            return b.entryDateMillis - a.entryDateMillis;
          }
          return b.createdAtMillis - a.createdAtMillis;
        }),
    [store.entries, activeFarm.id],
  );

  const farmComments = useMemo(
    () =>
      store.comments
        .filter((c) => c.farmId === activeFarm.id)
        .sort((a, b) => b.createdAtMillis - a.createdAtMillis),
    [store.comments, activeFarm.id],
  );

  const roleNotifications = useMemo(() => {
    const targetRecipient = isAdmin ? 'ADMIN' : 'USER';
    const farmNotifs = (store.notifications ?? []).filter(
      (n) => n.farmId === activeFarm.id && n.recipientRole === targetRecipient,
    );
    const entryStatusById = new Map(farmEntries.map((e) => [e.id, e.approvalStatus]));
    if (!isAdmin) {
      return farmNotifs
        .filter((n) => {
          if (n.type === NotificationType.APPROVED) return false;
          const status = entryStatusById.get(n.entryId);
          if (!status) return false;
          if (n.type === NotificationType.QUESTION) {
            return status === ApprovalStatus.QUESTION;
          }
          if (n.type === NotificationType.REJECTED) {
            return status === ApprovalStatus.REJECTED && !n.isRead;
          }
          return false;
        })
        .sort((a, b) => b.createdAtMillis - a.createdAtMillis);
    }
    const activeAdminNotifs = farmNotifs.filter((n) => {
      const status = entryStatusById.get(n.entryId);
      return (
        status === ApprovalStatus.PENDING || status === ApprovalStatus.QUESTION
      );
    });
    const existingAdminNotifEntryIds = new Set(
      activeAdminNotifs.map((n) => n.entryId),
    );
    const missingPendingFallbacks: FarmNotification[] = farmEntries
      .filter(
        (e) =>
          e.approvalStatus === ApprovalStatus.PENDING &&
          !existingAdminNotifEntryIds.has(e.id),
      )
      .map((e) => ({
        id: `local_pending_${e.id}`,
        farmId: e.farmId,
        entryId: e.id,
        entryTitle: e.title,
        entryAmount: e.amount,
        type: NotificationType.NEW_ENTRY,
        message:
          e.amount > 0
            ? `${formatPKR(e.amount, s.currencyPrefix)}${e.note ? ` · ${e.note}` : ''}`
            : e.note,
        recipientRole: 'ADMIN',
        actorRole: 'USER',
        isRead: false,
        allowedEmails: e.allowedEmails ?? [],
        createdAtMillis: e.createdAtMillis,
        updatedAtMillis: e.updatedAtMillis,
      }));
    return [...activeAdminNotifs, ...missingPendingFallbacks].sort(
      (a, b) => b.createdAtMillis - a.createdAtMillis,
    );
  }, [store.notifications, activeFarm.id, isAdmin, farmEntries, s.currencyPrefix]);

  // Automatically purge stale notifications on Admin & User sides (approved, deleted, or resolved items)
  useEffect(() => {
    if (!isAdmin || !authReady) return;
    if (firebaseUser && (isSyncing || syncedAuthUid !== firebaseUser.uid)) return;

    const entryStatusById = new Map(farmEntries.map((e) => [e.id, e.approvalStatus]));
    const staleNotifs = (store.notifications ?? []).filter((n) => {
      if (n.farmId !== activeFarm.id) return false;
      const status = entryStatusById.get(n.entryId);
      if (n.recipientRole === 'ADMIN') {
        return status !== ApprovalStatus.PENDING && status !== ApprovalStatus.QUESTION;
      }
      if (n.recipientRole === 'USER') {
        if (n.type === NotificationType.APPROVED) return true;
        if (!status || status === ApprovalStatus.APPROVED) return true;
        if (n.type === NotificationType.QUESTION && status !== ApprovalStatus.QUESTION) return true;
        if (n.type === NotificationType.REJECTED && (status !== ApprovalStatus.REJECTED || n.isRead)) {
          return true;
        }
      }
      return false;
    });
    if (staleNotifs.length === 0) return;

    const staleIdSet = new Set(staleNotifs.map((n) => n.id));
    updateStore((prev) => ({
      ...prev,
      notifications: (prev.notifications ?? []).filter((n) => !staleIdSet.has(n.id)),
    }));

    if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
      for (const n of staleNotifs) {
        if (n.id.startsWith('local_pending_') || cleanedStaleAdminNotifIdsRef.current.has(n.id)) {
          continue;
        }
        cleanedStaleAdminNotifIdsRef.current.add(n.id);
        void deleteNotificationRemote(activeFarmOwnerId, activeFarm.id, n.id).catch((err) => {
          console.warn('Stale notification cleanup warning:', err);
        });
      }
    }
  }, [
    activeFarm.id,
    activeFarmOwnerId,
    authReady,
    farmEntries,
    firebaseUser,
    isAdmin,
    isSyncing,
    store.notifications,
    syncedAuthUid,
    updateStore,
  ]);

  const unreadNotificationCount = useMemo(
    () => roleNotifications.filter((n) => !n.isRead).length,
    [roleNotifications],
  );

  // Surface a live toast when a brand-new or pending unread notification exists for the active role
  useEffect(() => {
    if (!unlockedRole) return;
    const scopeKey = `${unlockedRole}:${activeFarm.id}`;
    const formatNotifToast = (n: FarmNotification) => {
      const titlePrefix =
        n.type === NotificationType.APPROVED
          ? s.notifApprovedTitle
          : n.type === NotificationType.REJECTED
            ? s.notifRejectedTitle
            : n.type === NotificationType.QUESTION
              ? s.notifQuestionTitle
              : n.type === NotificationType.USER_REPLY
                ? s.notifUserReplyTitle
                : s.notifNewEntryTitle;
      return `${titlePrefix}: ${n.entryTitle}${n.message ? ` — ${n.message}` : ''}`;
    };

    if (initializedNotifScopeRef.current !== scopeKey) {
      initializedNotifScopeRef.current = scopeKey;
      seenNotifIdsRef.current.clear();
      roleNotifications.forEach((n) => seenNotifIdsRef.current.add(n.id));
      const newestUnread = roleNotifications.find((n) => !n.isRead);
      if (newestUnread) {
        showToast(formatNotifToast(newestUnread));
      }
      return;
    }

    for (const n of roleNotifications) {
      if (!seenNotifIdsRef.current.has(n.id)) {
        seenNotifIdsRef.current.add(n.id);
        if (!n.isRead) {
          showToast(formatNotifToast(n));
          break;
        }
      }
    }
  }, [roleNotifications, unlockedRole, activeFarm.id, s, showToast]);

  // Brief live toast on Client side when an entry transitions to APPROVED (without storing persistent notification cards)
  useEffect(() => {
    if (!unlockedRole || isAdmin) {
      initializedEntryStatusScopeRef.current = '';
      prevEntryStatusMapRef.current.clear();
      return;
    }
    const scopeKey = `${unlockedRole}:${activeFarm.id}`;
    if (initializedEntryStatusScopeRef.current !== scopeKey) {
      initializedEntryStatusScopeRef.current = scopeKey;
      prevEntryStatusMapRef.current = new Map(farmEntries.map((e) => [e.id, e.approvalStatus]));
      return;
    }
    for (const entry of farmEntries) {
      const prevStatus = prevEntryStatusMapRef.current.get(entry.id);
      if (
        prevStatus &&
        (prevStatus === ApprovalStatus.PENDING || prevStatus === ApprovalStatus.QUESTION) &&
        entry.approvalStatus === ApprovalStatus.APPROVED
      ) {
        showToast(`${s.notifApprovedTitle}: ${entry.title}`);
        break;
      }
    }
    prevEntryStatusMapRef.current = new Map(farmEntries.map((e) => [e.id, e.approvalStatus]));
  }, [farmEntries, unlockedRole, isAdmin, activeFarm.id, s.notifApprovedTitle, showToast]);

  const farmSheepCounts = useMemo(
    () =>
      sheepCounts
        .filter((c) => c.farmId === activeFarm.id)
        .sort((a, b) => b.timestampMillis - a.timestampMillis),
    [sheepCounts, activeFarm.id],
  );

  const farmFlockPhotos = useMemo(
    () =>
      flockPhotosState
        .filter((p) => p.farmId === activeFarm.id)
        .sort((a, b) => b.createdAtMillis - a.createdAtMillis),
    [flockPhotosState, activeFarm.id],
  );

  const farmAnimals = useMemo(
    () =>
      (store.animals ?? [])
        .filter((a) => a.farmId === activeFarm.id)
        .sort(
          (a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
        ),
    [store.animals, activeFarm.id],
  );

  const farmShepherds = useMemo(
    () =>
      (store.shepherds ?? [])
        .filter((sh) => sh.farmId === activeFarm.id)
        .sort((a, b) => a.createdAtMillis - b.createdAtMillis),
    [store.shepherds, activeFarm.id],
  );

  const summary = useMemo(
    () => computeFarmSummary(activeFarm, farmEntries, farmAnimals),
    [activeFarm, farmEntries, farmAnimals],
  );

  const animalSummary = useMemo(
    () => computeAnimalRegisterSummary(farmAnimals),
    [farmAnimals],
  );

  const monthlyBudgetStatus = useMemo(() => {
    const effectiveFeedCap =
      typeof activeFarm.feedMonthlyBudget === 'number'
        ? activeFarm.feedMonthlyBudget
        : prefs.feedMonthlyBudget;
    const effectiveMedVetCap =
      typeof activeFarm.medVetMonthlyBudget === 'number'
        ? activeFarm.medVetMonthlyBudget
        : prefs.medVetMonthlyBudget;
    const effectiveThreshold =
      typeof activeFarm.budgetAlertThresholdPercent === 'number' &&
      activeFarm.budgetAlertThresholdPercent > 0
        ? activeFarm.budgetAlertThresholdPercent
        : prefs.budgetAlertThresholdPercent;
    return computeMonthlyBudgetStatus(
      farmEntries,
      effectiveFeedCap,
      effectiveMedVetCap,
      effectiveThreshold,
    );
  }, [
    activeFarm.feedMonthlyBudget,
    activeFarm.medVetMonthlyBudget,
    activeFarm.budgetAlertThresholdPercent,
    farmEntries,
    prefs.feedMonthlyBudget,
    prefs.medVetMonthlyBudget,
    prefs.budgetAlertThresholdPercent,
  ]);

  const createNotification = useCallback(
    async (params: {
      entry: LedgerEntry;
      type: NotificationType;
      message: string;
      recipientRole: 'USER' | 'ADMIN';
      actorRole: 'USER' | 'ADMIN';
    }): Promise<string | null> => {
      const now = Date.now();
      const mergedAllowedEmails = Array.from(
        new Set([
          ...(activeFarm.caretakerEmails ?? []),
          ...(params.entry.allowedEmails ?? []),
          ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
        ]),
      ).slice(0, 10);
      const notif: FarmNotification = {
        id: makeCleanId('notif'),
        farmId: params.entry.farmId,
        entryId: params.entry.id,
        entryTitle: params.entry.title,
        entryAmount: params.entry.amount,
        type: params.type,
        message: params.message.trim().slice(0, 400),
        recipientRole: params.recipientRole,
        actorRole: params.actorRole,
        isRead: false,
        allowedEmails: mergedAllowedEmails,
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      seenNotifIdsRef.current.add(notif.id);
      updateStore((prev) => ({
        ...prev,
        notifications: [notif, ...(prev.notifications ?? [])].slice(0, 100),
      }));
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await saveNotificationRemote(activeFarmOwnerId, notif, { isNew: true });
          return null;
        } catch (firstErr) {
          try {
            await saveNotificationRemote(activeFarmOwnerId, notif);
            return null;
          } catch (secondErr) {
            console.warn('Cloud notification save warning:', firstErr, secondErr);
            return extractReadableError(secondErr);
          }
        }
      }
      return null;
    },
    [
      activeFarm.caretakerEmails,
      activeFarmOwnerId,
      currentUserEmail,
      extractReadableError,
      firebaseUser,
      isAdmin,
      updateStore,
    ],
  );

  const clearAdminNotificationsForEntries = useCallback(
    async (entryIds: string[], roles: Array<'ADMIN' | 'USER'> = ['ADMIN']) => {
      if (entryIds.length === 0 || roles.length === 0) return;
      const targetEntrySet = new Set(entryIds);
      const roleSet = new Set(roles);
      const toDelete = (store.notifications ?? []).filter(
        (n) =>
          n.farmId === activeFarm.id &&
          roleSet.has(n.recipientRole) &&
          targetEntrySet.has(n.entryId),
      );
      if (toDelete.length > 0) {
        const deleteIds = new Set(toDelete.map((n) => n.id));
        updateStore((prev) => ({
          ...prev,
          notifications: (prev.notifications ?? []).filter(
            (n) =>
              !deleteIds.has(n.id) &&
              !(
                n.farmId === activeFarm.id &&
                roleSet.has(n.recipientRole) &&
                targetEntrySet.has(n.entryId)
              ),
          ),
        }));
        if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
          for (const n of toDelete) {
            if (n.id.startsWith('local_pending_')) continue;
            try {
              await deleteNotificationRemote(activeFarmOwnerId, activeFarm.id, n.id);
            } catch (err) {
              console.warn('Cloud notification delete warning:', err);
            }
          }
        }
      }
    },
    [activeFarm.id, activeFarmOwnerId, firebaseUser, store.notifications, updateStore],
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      const target = roleNotifications.find((n) => n.id === notificationId);
      if (!target || target.isRead) return;
      const now = Date.now();
      const updated: FarmNotification = {
        ...target,
        isRead: true,
        updatedAtMillis: now,
      };
      updateStore((prev) => {
        const list = prev.notifications ?? [];
        const exists = list.some((n) => n.id === notificationId);
        return {
          ...prev,
          notifications: exists
            ? list.map((n) => (n.id === notificationId ? updated : n))
            : [updated, ...list].slice(0, 100),
        };
      });
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await saveNotificationRemote(activeFarmOwnerId, updated, {
            isNew: notificationId.startsWith('local_pending_'),
          });
        } catch (err) {
          console.warn('Cloud notification read update warning:', err);
        }
      }
    },
    [activeFarmOwnerId, firebaseUser, roleNotifications, updateStore],
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = roleNotifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    const now = Date.now();
    const unreadIds = new Set(unread.map((u) => u.id));
    updateStore((prev) => {
      const existing = prev.notifications ?? [];
      const existingIds = new Set(existing.map((n) => n.id));
      const newFallbacks = unread
        .filter((u) => !existingIds.has(u.id))
        .map((u) => ({ ...u, isRead: true, updatedAtMillis: now }));
      return {
        ...prev,
        notifications: [
          ...newFallbacks,
          ...existing.map((n) =>
            unreadIds.has(n.id) ? { ...n, isRead: true, updatedAtMillis: now } : n,
          ),
        ].slice(0, 100),
      };
    });
    if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
      for (const n of unread) {
        try {
          await saveNotificationRemote(
            activeFarmOwnerId,
            {
              ...n,
              isRead: true,
              updatedAtMillis: now,
            },
            { isNew: n.id.startsWith('local_pending_') },
          );
        } catch (err) {
          console.warn('Cloud notification batch read warning:', err);
        }
      }
    }
  }, [activeFarmOwnerId, firebaseUser, roleNotifications, updateStore]);

  const signInWithGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setAndroidSha1Hint(null);
    setUnauthorizedDomainHint(null);
    try {
      if (isNativeAndroidApp()) {
        const nativeRes = await nativeGoogleSignIn(firebaseConfigInfo.oAuthClientId);
        if (!nativeRes.idToken) {
          throw new Error('Missing Google ID token from Android sign-in');
        }
        const cred = GoogleAuthProvider.credential(nativeRes.idToken);
        await signInWithCredential(auth, cred);
        setOfflineSessionActive(false);
        updatePrefs((p) => ({ ...p, offlineContinueEnabled: false }));
        return;
      }

      await signInWithPopup(auth, googleProvider);
      setOfflineSessionActive(false);
      updatePrefs((p) => ({ ...p, offlineContinueEnabled: false }));
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      const raw = extractReadableError(err);

      if (
        raw.includes('USER_CANCELLED') ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return;
      }

      if (
        !isNativeAndroidApp() &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          raw.includes('popup-blocked'))
      ) {
        showToast(s.googlePopupBlockedMsg);
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      if (raw.includes('SHA1_NOT_REGISTERED') || raw.includes('MISSING_ID_TOKEN')) {
        const sha1Match = raw.match(/sha1=([^|\s]+)/i);
        let sha1Value = sha1Match ? sha1Match[1] : '';
        if (!sha1Value) {
          const sigs = await getNativeAppSignatures();
          sha1Value = sigs?.sha1 ?? '';
        }
        if (sha1Value) setAndroidSha1Hint(sha1Value);
        setAuthError(s.googleSignInAndroidSha1Hint);
        return;
      }

      const isUnauthorizedDomain =
        code === 'auth/unauthorized-domain' || raw.includes('auth/unauthorized-domain');
      if (isUnauthorizedDomain) {
        const host = typeof window !== 'undefined' ? window.location.hostname.trim() : '';
        if (host) setUnauthorizedDomainHint(host);
        setAuthError(s.googleAuthUnauthorizedDomainMsg);
        return;
      }

      const msg =
        raw.includes('NETWORK_ERROR') || code === 'auth/network-request-failed'
          ? s.googleAuthNetworkErrorMsg
          : raw || 'Google Sign-In failed';
      setAuthError(msg);
      showToast(`${s.cloudSyncErrorPrefix} ${msg}`);
    } finally {
      setIsSigningIn(false);
    }
  }, [
    extractReadableError,
    s.cloudSyncErrorPrefix,
    s.googleAuthNetworkErrorMsg,
    s.googleAuthUnauthorizedDomainMsg,
    s.googlePopupBlockedMsg,
    s.googleSignInAndroidSha1Hint,
    showToast,
    updatePrefs,
  ]);

  const signInWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) return false;
      setIsSigningIn(true);
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        setOfflineSessionActive(false);
        updatePrefs((p) => ({ ...p, offlineContinueEnabled: false }));
        if (cred.user && !cred.user.emailVerified) {
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // ignore rate limit on repeated attempts
          }
          setAuthError(s.emailVerificationNeededMsg);
          showToast(s.emailVerificationNeededMsg);
          return false;
        }
        return true;
      } catch (err) {
        const raw = extractReadableError(err);
        const msg = raw.includes('auth/operation-not-allowed')
          ? s.emailAuthDisabledMsg
          : raw.includes('auth/network-request-failed')
            ? s.googleAuthNetworkErrorMsg
            : raw.includes('auth/invalid-credential') ||
                raw.includes('auth/wrong-password') ||
                raw.includes('auth/user-not-found') ||
                raw.includes('auth/invalid-email')
              ? s.invalidEmailCredentialMsg
              : raw;
        setAuthError(msg);
        showToast(`${s.cloudSyncErrorPrefix} ${msg}`);
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [
      extractReadableError,
      s.cloudSyncErrorPrefix,
      s.emailAuthDisabledMsg,
      s.emailVerificationNeededMsg,
      s.googleAuthNetworkErrorMsg,
      s.invalidEmailCredentialMsg,
      showToast,
      updatePrefs,
    ],
  );

  const signUpWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) return false;
      setIsSigningIn(true);
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        setOfflineSessionActive(false);
        updatePrefs((p) => ({ ...p, offlineContinueEnabled: false }));
        if (cred.user && !cred.user.emailVerified) {
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // ignore rate limit
          }
          showToast(s.verificationEmailSentMsg);
        }
        return true;
      } catch (err) {
        const raw = extractReadableError(err);
        const msg = raw.includes('auth/email-already-in-use')
          ? s.emailAlreadyInUseMsg
          : raw.includes('auth/weak-password')
            ? s.weakPasswordMsg
            : raw.includes('auth/operation-not-allowed')
              ? s.emailAuthDisabledMsg
              : raw.includes('auth/network-request-failed')
                ? s.googleAuthNetworkErrorMsg
                : raw.includes('auth/invalid-email')
                  ? s.invalidEmailCredentialMsg
                  : raw;
        setAuthError(msg);
        showToast(`${s.cloudSyncErrorPrefix} ${msg}`);
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [
      extractReadableError,
      s.cloudSyncErrorPrefix,
      s.emailAlreadyInUseMsg,
      s.emailAuthDisabledMsg,
      s.googleAuthNetworkErrorMsg,
      s.invalidEmailCredentialMsg,
      s.verificationEmailSentMsg,
      s.weakPasswordMsg,
      showToast,
      updatePrefs,
    ],
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<boolean> => {
      const cleanEmail = email.trim();
      if (!cleanEmail) return false;
      setAuthError(null);
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        showToast(s.passwordResetSentMsg);
        return true;
      } catch (err) {
        const raw = extractReadableError(err);
        const msg = raw.includes('auth/operation-not-allowed')
          ? s.emailAuthDisabledMsg
          : raw.includes('auth/user-not-found') || raw.includes('auth/invalid-email')
            ? s.invalidEmailCredentialMsg
            : raw;
        setAuthError(msg);
        showToast(`${s.cloudSyncErrorPrefix} ${msg}`);
        return false;
      }
    },
    [
      extractReadableError,
      s.cloudSyncErrorPrefix,
      s.emailAuthDisabledMsg,
      s.invalidEmailCredentialMsg,
      s.passwordResetSentMsg,
      showToast,
    ],
  );

  const resendVerificationEmail = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await sendEmailVerification(user);
      showToast(s.verificationEmailSentMsg);
    } catch (err) {
      showToast(`${s.cloudSyncErrorPrefix} ${extractReadableError(err)}`);
    }
  }, [extractReadableError, s.cloudSyncErrorPrefix, s.verificationEmailSentMsg, showToast]);

  const refreshAuthUser = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await user.reload();
      const reloaded = auth.currentUser;
      setFirebaseUser(reloaded ?? null);
      if (reloaded && reloaded.emailVerified) {
        setAuthError(null);
        await runCloudSyncForUser(reloaded);
      } else {
        setAuthError(s.emailVerificationNeededMsg);
        showToast(s.emailVerificationNeededMsg);
      }
    } catch (err) {
      showToast(`${s.cloudSyncErrorPrefix} ${extractReadableError(err)}`);
    }
  }, [
    extractReadableError,
    runCloudSyncForUser,
    s.cloudSyncErrorPrefix,
    s.emailVerificationNeededMsg,
    showToast,
  ]);

  const continueOffline = useCallback(() => {
    setOfflineSessionActive(true);
  }, []);

  const signOutGoogle = useCallback(async () => {
    if (
      firebaseUser &&
      firebaseUser.emailVerified &&
      activeFarmOwnerId !== 'local_admin' &&
      activeFarm.id &&
      (isInvitedUserOnly || unlockedRole === AppRole.CARETAKER)
    ) {
      await saveFarmPresenceRemote(activeFarmOwnerId, activeFarm.id, {
        caretakerActive: false,
        caretakerLastSeenMillis: Date.now(),
        caretakerActiveEmail: currentUserEmail,
      });
    }
    await nativeGoogleSignOut();
    await signOut(auth);
    setOfflineSessionActive(false);
    updatePrefs((p) => ({ ...p, offlineContinueEnabled: false }));
    setInvitedFarmOwnerId(null);
    setSyncedAuthUid(null);
    setCloudSyncError(null);
    setAndroidSha1Hint(null);
    setUnauthorizedDomainHint(null);
    setAuthenticatedAsAdmin(false);
    setUnlockedRole(null);
    setMustChangeUserPin(false);
    setAuthError(null);
    seenNotifIdsRef.current.clear();
    initializedNotifScopeRef.current = '';
  }, [
    activeFarm.id,
    activeFarmOwnerId,
    currentUserEmail,
    firebaseUser,
    isInvitedUserOnly,
    unlockedRole,
    updatePrefs,
  ]);

  const syncNow = useCallback(async () => {
    const liveUser = auth.currentUser;
    if (!firebaseUser || !liveUser || liveUser.uid !== firebaseUser.uid) {
      showToast(s.offlineCloudBadge);
      return;
    }
    if (!firebaseUser.emailVerified || !liveUser.emailVerified) {
      showToast(s.emailVerificationNeededMsg);
      return;
    }
    setIsSyncing(true);
    setCloudSyncError(null);
    let timeoutId: number | undefined;
    try {
      const currentLocal = loadLocalStore();
      const localCount = currentLocal.entries.length + (currentLocal.animals?.length ?? 0);
      if (localCount > 0) {
        const preSyncFarmId = pickPreferredFarmId(
          currentLocal.farms,
          currentLocal.entries,
          currentLocal.animals ?? [],
          prefsRef.current.selectedFarmId,
        );
        captureSafetySnapshot(
          currentLocal.farms,
          currentLocal.entries,
          currentLocal.animals ?? [],
          preSyncFarmId,
        );
      }
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(() => {
          reject(new Error('Firebase sync timed out. Check internet connection and retry.'));
        }, 40_000);
      });
      const {
        merged,
        uploadedCount,
        downloadedCount,
        invitedFarmOwnerId: foreignOwner,
        flockPhotos: syncedPhotos,
      } = await Promise.race([
        syncWithCloud(firebaseUser.uid, firebaseUser.email, currentLocal),
        timeoutPromise,
      ]);
      setStore(merged);
      setLastSyncedAtMillis(Date.now());
      if (syncedPhotos) {
        setFlockPhotosState(syncedPhotos);
      }
      setInvitedFarmOwnerId(foreignOwner);
      setSyncedAuthUid(firebaseUser.uid);
      const userEmailLower = (firebaseUser.email ?? '').trim().toLowerCase();
      const isCloudAdminUser = BOOTSTRAPPED_ADMIN_EMAILS.includes(userEmailLower);
      const preferredId = pickPreferredFarmId(
        merged.farms,
        merged.entries,
        merged.animals ?? [],
        prefsRef.current.selectedFarmId,
      );
      const mergedCount = merged.entries.length + (merged.animals?.length ?? 0);
      if (mergedCount >= localCount && mergedCount > 0) {
        captureSafetySnapshot(
          merged.farms,
          merged.entries,
          merged.animals ?? [],
          preferredId,
        );
      }
      updatePrefs((p) => {
        const selectedId = pickPreferredFarmId(
          merged.farms,
          merged.entries,
          merged.animals ?? [],
          p.selectedFarmId,
        );
        const targetFarm = merged.farms.find((f) => f.id === selectedId) ?? merged.farms[0];
        const syncedSheetUrl = isCloudAdminUser
          ? (targetFarm?.googleSheetWebhookUrl || p.googleSheetWebhookUrl || '').trim()
          : '';
        return {
          ...p,
          selectedFarmId: selectedId,
          ...(isCloudAdminUser
            ? syncedSheetUrl && syncedSheetUrl !== p.googleSheetWebhookUrl
              ? { googleSheetWebhookUrl: syncedSheetUrl }
              : {}
            : p.googleSheetWebhookUrl
              ? { googleSheetWebhookUrl: '' }
              : {}),
        };
      });
      if (!silentSyncRef.current || uploadedCount > 0) {
        showToast(
          s.cloudSyncDoneMsg
            .replace('%d', String(uploadedCount))
            .replace('%d', String(downloadedCount)),
        );
      }
    } catch (err) {
      const readable = extractReadableError(err);
      const lower = readable.toLowerCase();
      const friendlyError =
        lower.includes('timed out') ||
        lower.includes('client is offline') ||
        lower.includes('unavailable') ||
        lower.includes('network-request-failed')
          ? s.googleAuthNetworkErrorMsg
          : readable;
      setCloudSyncError(friendlyError);
      if (!silentSyncRef.current) {
        showToast(`${s.cloudSyncErrorPrefix} ${friendlyError}`);
      }
    } finally {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      silentSyncRef.current = false;
      setIsSyncing(false);
    }
  }, [
    captureSafetySnapshot,
    extractReadableError,
    firebaseUser,
    pickPreferredFarmId,
    s,
    showToast,
    updatePrefs,
  ]);

  // Auto-sync: when the device comes back online or the app becomes visible again, push any
  // entries that were saved offline and pull anything new (throttled, silent unless data moved).
  const syncNowRef = useRef(syncNow);
  syncNowRef.current = syncNow;
  const isSyncingRef = useRef(isSyncing);
  isSyncingRef.current = isSyncing;
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || syncedAuthUid !== firebaseUser.uid) return;
    const trigger = () => {
      if (isSyncingRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const nowMs = Date.now();
      if (nowMs - lastAutoSyncAtRef.current < 30000) return;
      lastAutoSyncAtRef.current = nowMs;
      silentSyncRef.current = true;
      void syncNowRef.current();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') trigger();
    };
    window.addEventListener('online', trigger);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', trigger);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [firebaseUser, syncedAuthUid]);

  // Automatic retry every 12s when local offline/failed uploads are queued while online
  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      syncedAuthUid !== firebaseUser.uid ||
      pendingUploadCount <= 0 ||
      isSyncing
    ) {
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const timer = window.setTimeout(() => {
      if (isSyncingRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      silentSyncRef.current = true;
      void syncNowRef.current();
    }, 12_000);
    return () => window.clearTimeout(timer);
  }, [firebaseUser, syncedAuthUid, pendingUploadCount, isSyncing]);

  // Auto-check every 15s (and on window focus) while a signed-in User is waiting for Admin to link their Gmail
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !isWaitingForAdminInvite
    ) {
      return;
    }
    const poll = () => {
      if (isSyncingRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      silentSyncRef.current = true;
      void syncNowRef.current();
    };
    const intervalId = window.setInterval(poll, 15_000);
    window.addEventListener('focus', poll);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', poll);
    };
  }, [authReady, firebaseUser, isWaitingForAdminInvite]);

  const toggleLanguage = useCallback(() => {
    updatePrefs((p) => ({
      ...p,
      language: p.language === AppLanguage.SINDHI ? AppLanguage.ENGLISH : AppLanguage.SINDHI,
    }));
  }, [updatePrefs]);

  const toggleTheme = useCallback(() => {
    updatePrefs((p) => ({ ...p, isDarkTheme: !p.isDarkTheme }));
  }, [updatePrefs]);

  const setupPins = useCallback(
    async (adminPin: string, caretakerPin: string): Promise<string | null> => {
      if (isInvitedUserOnly) {
        setUnlockedRole(AppRole.CARETAKER);
        return null;
      }
      const a = adminPin.trim();
      const c = caretakerPin.trim();
      if (a.length < 4 || c.length < 4) return s.pinLengthError;
      if (a === c) return s.pinDuplicateError;
      const salt = generateSalt();
      const [adminHash, caretakerHash] = await Promise.all([
        hashPin(a, salt),
        hashPin(c, salt),
      ]);
      const boundAdmin = currentUserEmail || prefs.boundAdminEmail;
      updatePrefs((p) => ({
        ...p,
        pinSalt: salt,
        adminPinHash: adminHash,
        caretakerPinHash: caretakerHash,
        userPinLoginCount: 0,
        userPinChangedByUser: false,
        boundAdminEmail: boundAdmin,
      }));
      setMustChangeUserPin(false);
      setAuthenticatedAsAdmin(true);
      setUnlockedRole(AppRole.ADMIN);
      setActiveRouteState('fundflow');
      return null;
    },
    [
      currentUserEmail,
      isInvitedUserOnly,
      prefs.boundAdminEmail,
      s.pinDuplicateError,
      s.pinLengthError,
      updatePrefs,
    ],
  );

  const unlockWithPin = useCallback(
    async (
      pin: string,
      expectedRole?: AppRole,
      enableOffline = false,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (isWaitingForAdminInvite) {
        return { ok: false, error: s.waitingInviteTitle };
      }
      const clean = pin.trim();
      if (clean.length < 4) return { ok: false, error: s.pinLengthError };

      // Invited cross-city User: verify or set self-chosen PIN on the Farm document in Firestore
      if (isInvitedUserOnly) {
        const farmPinHash = (activeFarm.userPinHash ?? '').trim();
        const farmPinSalt = (activeFarm.userPinSalt ?? '').trim();

        if (!farmPinHash) {
          const salt = generateSalt();
          const hash = await hashPin(clean, salt);
          if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
            try {
              await saveFarmUserPinRemote(activeFarmOwnerId, activeFarm.id, hash, salt);
            } catch (err) {
              console.warn('Cloud user PIN save warning:', err);
            }
          }
          updateStore((prev) => ({
            ...prev,
            farms: prev.farms.map((f) =>
              f.id === activeFarm.id
                ? { ...f, userPinHash: hash, userPinSalt: salt, updatedAtMillis: Date.now() }
                : f,
            ),
          }));
          setAuthenticatedAsAdmin(false);
          setMustChangeUserPin(false);
          setUnlockedRole(AppRole.CARETAKER);
          setActiveRouteState('fundflow');
          showToast(s.pinsUpdatedMsg);
          return { ok: true };
        }

        const matchesFarmUserPin = await verifyPin(clean, farmPinSalt, farmPinHash);
        if (!matchesFarmUserPin) {
          return { ok: false, error: s.invalidPinError };
        }
        setAuthenticatedAsAdmin(false);
        setMustChangeUserPin(false);
        setUnlockedRole(AppRole.CARETAKER);
        setActiveRouteState('fundflow');
        return { ok: true };
      }

      const matchesAdmin =
        prefs.adminPinHash && prefs.pinSalt
          ? await verifyPin(clean, prefs.pinSalt, prefs.adminPinHash)
          : false;
      const matchesCaretaker =
        prefs.caretakerPinHash && prefs.pinSalt
          ? await verifyPin(clean, prefs.pinSalt, prefs.caretakerPinHash)
          : false;

      const acceptAdmin = () => {
        if (!canUnlockAdmin) {
          return { ok: false, error: s.adminOnlyRestrictedMsg };
        }
        if (enableOffline) {
          setOfflineSessionActive(true);
        }
        setMustChangeUserPin(false);
        setAuthenticatedAsAdmin(true);
        setUnlockedRole(AppRole.ADMIN);
        setActiveRouteState('fundflow');
        return { ok: true };
      };

      const acceptUser = () => {
        const nextCount = (prefs.userPinLoginCount ?? 0) + 1;
        const needsChange = !prefs.userPinChangedByUser && nextCount >= 2;
        updatePrefs((p) => ({
          ...p,
          userPinLoginCount: nextCount,
        }));
        if (enableOffline) {
          setOfflineSessionActive(true);
        }
        setAuthenticatedAsAdmin(false);
        setMustChangeUserPin(needsChange);
        setUnlockedRole(AppRole.CARETAKER);
        setActiveRouteState('fundflow');
        return { ok: true };
      };

      if (expectedRole === AppRole.ADMIN) {
        if (matchesAdmin) return acceptAdmin();
        return { ok: false, error: s.invalidPinError };
      }

      if (expectedRole === AppRole.CARETAKER) {
        if (matchesCaretaker) return acceptUser();
        return { ok: false, error: s.invalidPinError };
      }

      if (matchesAdmin) return acceptAdmin();
      if (matchesCaretaker) return acceptUser();

      // If no User PIN is set (fresh non-admin browser or after Admin reset), accept user's chosen PIN
      if (!prefs.caretakerPinHash) {
        const salt = prefs.pinSalt || generateSalt();
        const userHash = await hashPin(clean, salt);
        updatePrefs((p) => ({
          ...p,
          pinSalt: salt,
          caretakerPinHash: userHash,
          userPinLoginCount: 1,
          userPinChangedByUser: true,
        }));
        if (enableOffline) {
          setOfflineSessionActive(true);
        }
        setAuthenticatedAsAdmin(false);
        setMustChangeUserPin(false);
        setUnlockedRole(AppRole.CARETAKER);
        setActiveRouteState('fundflow');
        showToast(s.pinsUpdatedMsg);
        return { ok: true };
      }

      return { ok: false, error: s.invalidPinError };
    },
    [
      activeFarm.id,
      activeFarm.userPinHash,
      activeFarm.userPinSalt,
      activeFarmOwnerId,
      canUnlockAdmin,
      firebaseUser,
      isInvitedUserOnly,
      isWaitingForAdminInvite,
      prefs.adminPinHash,
      prefs.caretakerPinHash,
      prefs.pinSalt,
      prefs.userPinChangedByUser,
      prefs.userPinLoginCount,
      s.adminOnlyRestrictedMsg,
      s.invalidPinError,
      s.pinLengthError,
      s.pinsUpdatedMsg,
      s.waitingInviteTitle,
      showToast,
      updatePrefs,
      updateStore,
    ],
  );

  const lockWorkspace = useCallback(() => {
    if (
      firebaseUser &&
      firebaseUser.emailVerified &&
      activeFarmOwnerId !== 'local_admin' &&
      activeFarm.id &&
      (isInvitedUserOnly || unlockedRole === AppRole.CARETAKER)
    ) {
      void saveFarmPresenceRemote(activeFarmOwnerId, activeFarm.id, {
        caretakerActive: false,
        caretakerLastSeenMillis: Date.now(),
        caretakerActiveEmail: currentUserEmail,
      });
    }
    setAuthenticatedAsAdmin(false);
    setMustChangeUserPin(false);
    setUnlockedRole(null);
    seenNotifIdsRef.current.clear();
    initializedNotifScopeRef.current = '';
  }, [
    activeFarm.id,
    activeFarmOwnerId,
    currentUserEmail,
    firebaseUser,
    isInvitedUserOnly,
    unlockedRole,
  ]);

  const switchViewSide = useCallback(
    (role: AppRole) => {
      if (!authenticatedAsAdmin || !canUnlockAdmin) return;
      if (
        role === AppRole.ADMIN &&
        unlockedRole === AppRole.CARETAKER &&
        firebaseUser &&
        firebaseUser.emailVerified &&
        activeFarmOwnerId !== 'local_admin' &&
        activeFarm.id
      ) {
        void saveFarmPresenceRemote(activeFarmOwnerId, activeFarm.id, {
          caretakerActive: false,
          caretakerLastSeenMillis: Date.now(),
          caretakerActiveEmail: currentUserEmail,
        });
      }
      setUnlockedRole(role);
      setActiveRouteState('fundflow');
    },
    [
      activeFarm.id,
      activeFarmOwnerId,
      authenticatedAsAdmin,
      canUnlockAdmin,
      currentUserEmail,
      firebaseUser,
      unlockedRole,
    ],
  );

  const changePins = useCallback(
    async (adminPin: string, caretakerPin: string): Promise<string | null> => {
      if (!isAdmin) return s.userCannotAccessAdminMsg;
      const a = adminPin.trim();
      const c = caretakerPin.trim();
      if (a.length < 4 || c.length < 4) return s.pinLengthError;
      if (a === c) return s.pinDuplicateError;
      const salt = generateSalt();
      const [adminHash, caretakerHash] = await Promise.all([
        hashPin(a, salt),
        hashPin(c, salt),
      ]);
      updatePrefs((p) => ({
        ...p,
        pinSalt: salt,
        adminPinHash: adminHash,
        caretakerPinHash: caretakerHash,
        userPinLoginCount: 0,
        userPinChangedByUser: false,
      }));
      showToast(s.pinsUpdatedMsg);
      return null;
    },
    [
      isAdmin,
      s.pinDuplicateError,
      s.pinLengthError,
      s.pinsUpdatedMsg,
      s.userCannotAccessAdminMsg,
      showToast,
      updatePrefs,
    ],
  );

  const changeOwnUserPin = useCallback(
    async (newPin: string, confirmPin: string): Promise<string | null> => {
      if (isAdmin) return null;
      const p1 = newPin.trim();
      const p2 = confirmPin.trim();
      if (p1.length < 4) return s.pinLengthError;
      if (p1 !== p2) return s.pinMismatchError;
      if (!prefs.pinSalt) return s.invalidPinError;
      const sameAsAdmin = await verifyPin(p1, prefs.pinSalt, prefs.adminPinHash);
      if (sameAsAdmin) return s.pinDuplicateError;

      const newHash = await hashPin(p1, prefs.pinSalt);
      updatePrefs((p) => ({
        ...p,
        caretakerPinHash: newHash,
        userPinChangedByUser: true,
      }));
      setMustChangeUserPin(false);
      showToast(s.pinsUpdatedMsg);
      return null;
    },
    [
      isAdmin,
      prefs.adminPinHash,
      prefs.pinSalt,
      s.invalidPinError,
      s.pinDuplicateError,
      s.pinLengthError,
      s.pinMismatchError,
      s.pinsUpdatedMsg,
      showToast,
      updatePrefs,
    ],
  );

  const resetUserPin = useCallback(async () => {
    if (!isAdmin) return;
    let resetAt = Date.now();
    if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
      try {
        resetAt = await resetFarmUserPinRemote(activeFarmOwnerId, activeFarm.id);
      } catch (err) {
        console.warn('Cloud user PIN reset warning:', err);
      }
    }
    updateStore((prev) => ({
      ...prev,
      farms: prev.farms.map((f) =>
        f.id === activeFarm.id
          ? {
              ...f,
              userPinHash: '',
              userPinSalt: '',
              userPinResetAtMillis: resetAt,
              updatedAtMillis: resetAt,
            }
          : f,
      ),
    }));
    updatePrefs((p) => ({
      ...p,
      caretakerPinHash: '',
      userPinLoginCount: 0,
      userPinChangedByUser: false,
    }));
    showToast(s.userPinResetMsg);
  }, [
    activeFarm.id,
    activeFarmOwnerId,
    firebaseUser,
    isAdmin,
    s.userPinResetMsg,
    showToast,
    updatePrefs,
    updateStore,
  ]);

  const selectFarm = useCallback(
    (farmId: string) => {
      updatePrefs((p) => ({ ...p, selectedFarmId: farmId }));
    },
    [updatePrefs],
  );

  const updateFarm = useCallback(
    async (
      farmId: string,
      name: string,
      initialFlockCount: number,
      caretakerEmails?: string[],
    ): Promise<boolean> => {
      if (!isAdmin) return false;
      const targetFarm = store.farms.find((f) => f.id === farmId);
      if (!targetFarm) return false;

      const now = Date.now();
      const normalizedEmails = caretakerEmails
        ? Array.from(
            new Set(
              caretakerEmails
                .map((e) => e.trim().toLowerCase())
                .filter((e) => e.includes('@')),
            ),
          ).slice(0, 10)
        : undefined;

      const updatedFarm: Farm = {
        ...targetFarm,
        name: name.trim() || targetFarm.name,
        initialFlockCount: Math.max(0, Math.round(initialFlockCount)),
        adminEmail: targetFarm.adminEmail || currentUserEmail,
        caretakerEmails: normalizedEmails ?? targetFarm.caretakerEmails ?? [],
        updatedAtMillis: now,
      };
      const nextAllowed = updatedFarm.caretakerEmails ?? [];

      const farmEntriesToSync = normalizedEmails
        ? store.entries
            .filter((e) => e.farmId === farmId)
            .map((e) => ({ ...e, allowedEmails: nextAllowed, updatedAtMillis: now }))
        : [];
      const farmCommentsToSync = normalizedEmails
        ? store.comments
            .filter((c) => c.farmId === farmId)
            .map((c) => ({ ...c, allowedEmails: nextAllowed, updatedAtMillis: now }))
        : [];
      const farmNotifsToSync = normalizedEmails
        ? (store.notifications ?? [])
            .filter((n) => n.farmId === farmId)
            .map((n) => ({ ...n, allowedEmails: nextAllowed, updatedAtMillis: now }))
        : [];
      const farmAnimalsToSync = normalizedEmails
        ? (store.animals ?? [])
            .filter((a) => a.farmId === farmId)
            .map((a) => ({ ...a, allowedEmails: nextAllowed, updatedAtMillis: now }))
        : [];
      const farmShepherdsToSync = normalizedEmails
        ? (store.shepherds ?? [])
            .filter((sh) => sh.farmId === farmId)
            .map((sh) => ({ ...sh, allowedEmails: nextAllowed, updatedAtMillis: now }))
        : [];

      const nextFarms = store.farms.map((f) => (f.id === farmId ? updatedFarm : f));
      const nextEntries = normalizedEmails
        ? store.entries.map((e) =>
            e.farmId === farmId ? { ...e, allowedEmails: nextAllowed, updatedAtMillis: now } : e,
          )
        : store.entries;
      const nextAnimals = normalizedEmails
        ? (store.animals ?? []).map((a) =>
            a.farmId === farmId ? { ...a, allowedEmails: nextAllowed, updatedAtMillis: now } : a,
          )
        : store.animals ?? [];

      updateStore((prev) => ({
        ...prev,
        farms: prev.farms.map((f) => (f.id === farmId ? updatedFarm : f)),
        entries: normalizedEmails
          ? prev.entries.map((e) =>
              e.farmId === farmId ? { ...e, allowedEmails: nextAllowed, updatedAtMillis: now } : e,
            )
          : prev.entries,
        comments: normalizedEmails
          ? prev.comments.map((c) =>
              c.farmId === farmId ? { ...c, allowedEmails: nextAllowed, updatedAtMillis: now } : c,
            )
          : prev.comments,
        notifications: normalizedEmails
          ? (prev.notifications ?? []).map((n) =>
              n.farmId === farmId ? { ...n, allowedEmails: nextAllowed, updatedAtMillis: now } : n,
            )
          : prev.notifications ?? [],
        animals: normalizedEmails
          ? (prev.animals ?? []).map((a) =>
              a.farmId === farmId ? { ...a, allowedEmails: nextAllowed, updatedAtMillis: now } : a,
            )
          : prev.animals ?? [],
        shepherds: normalizedEmails
          ? (prev.shepherds ?? []).map((sh) =>
              sh.farmId === farmId ? { ...sh, allowedEmails: nextAllowed, updatedAtMillis: now } : sh,
            )
          : prev.shepherds ?? [],
      }));
      captureSafetySnapshot(nextFarms, nextEntries, nextAnimals, farmId);

      const targetOwnerId =
        activeFarmOwnerId !== 'local_admin' ? activeFarmOwnerId : firebaseUser?.uid ?? '';

      let firstBatchErr: unknown = null;
      const runInBatches = async <T,>(items: T[], worker: (item: T) => Promise<void>) => {
        const CHUNK_SIZE = 15;
        for (let i = 0; i < items.length; i += CHUNK_SIZE) {
          await Promise.all(
            items.slice(i, i + CHUNK_SIZE).map((item) =>
              worker(item).catch((err) => {
                if (!firstBatchErr) firstBatchErr = err;
                console.warn('Cloud batch allowedEmails sync warning:', err);
              }),
            ),
          );
        }
      };

      let cloudSaved = false;
      let cloudErrMsg: string | null = null;
      const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
      const hasVerifiedSession = Boolean(
        firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified &&
          targetOwnerId,
      );

      if (hasVerifiedSession) {
        if (!isOnline) {
          cloudErrMsg = s.googleAuthNetworkErrorMsg;
        } else {
          try {
            await saveFarmRemote(targetOwnerId, updatedFarm);
            if (normalizedEmails) {
              await Promise.all([
                runInBatches(farmEntriesToSync, (e) => saveEntryRemote(targetOwnerId, e)),
                runInBatches(farmCommentsToSync, (c) => saveCommentRemote(targetOwnerId, c)),
                runInBatches(farmNotifsToSync, (n) =>
                  saveNotificationRemote(targetOwnerId, n, { updateAllowedEmails: true }),
                ),
                runInBatches(farmAnimalsToSync, (a) => saveAnimalRemote(targetOwnerId, a)),
                runInBatches(farmShepherdsToSync, (sh) => saveShepherdRemote(targetOwnerId, sh)),
              ]);
              const farmPhotosToSync = flockPhotosState
                .filter((p) => p.farmId === farmId)
                .map((p) => ({ ...p, allowedEmails: nextAllowed, updatedAtMillis: now }));
              if (farmPhotosToSync.length > 0) {
                setFlockPhotosState((prev) => {
                  const next = prev.map((p) =>
                    p.farmId === farmId ? { ...p, allowedEmails: nextAllowed, updatedAtMillis: now } : p,
                  );
                  saveFlockPhotos(next);
                  return next;
                });
                await runInBatches(farmPhotosToSync, (p) => saveFlockPhotoRemote(targetOwnerId, p));
              }
            }
            if (firstBatchErr) {
              cloudErrMsg = extractReadableError(firstBatchErr);
            } else {
              cloudSaved = true;
              setCloudSyncError(null);
            }
          } catch (err) {
            cloudErrMsg = extractReadableError(err);
            console.warn('Cloud farm update warning:', err);
          }
        }
      } else if (normalizedEmails) {
        cloudErrMsg = s.offlineCloudBadge;
      }

      if (cloudErrMsg) {
        setCloudSyncError(cloudErrMsg);
        showToast(`${s.cloudSyncErrorPrefix} ${cloudErrMsg}`);
        return false;
      }

      if (normalizedEmails && cloudSaved) {
        showToast(s.clientEmailSavedSyncMsg);
      }
      return cloudSaved || !hasVerifiedSession;
    },
    [
      activeFarmOwnerId,
      captureSafetySnapshot,
      currentUserEmail,
      extractReadableError,
      firebaseUser,
      flockPhotosState,
      isAdmin,
      s.clientEmailSavedSyncMsg,
      s.cloudSyncErrorPrefix,
      s.googleAuthNetworkErrorMsg,
      s.offlineCloudBadge,
      showToast,
      store.animals,
      store.comments,
      store.entries,
      store.farms,
      store.notifications,
      store.shepherds,
      updateStore,
    ],
  );

  const updateOpeningFlockCount = useCallback(
    async (nextCount: number) => {
      if (!isAdmin) return;
      const clean = Math.max(0, Math.round(Number.isFinite(nextCount) ? nextCount : 0));
      await updateFarm(activeFarm.id, activeFarm.name, clean);
      showToast(s.openingFlockUpdatedMsg);
    },
    [activeFarm.id, activeFarm.name, isAdmin, s.openingFlockUpdatedMsg, showToast, updateFarm],
  );

  const createFarm = useCallback(
    async (name: string, initialFlockCount: number) => {
      if (!isAdmin) return;
      const now = Date.now();
      const targetOwnerId = firebaseUser?.uid ?? 'local_admin';
      const newFarm: Farm = {
        id: makeCleanId('farm'),
        ownerId: targetOwnerId,
        name: name.trim() || 'Sheep Farm',
        shepherds: [],
        initialFlockCount: Math.max(0, Math.round(initialFlockCount)),
        adminEmail: currentUserEmail,
        caretakerEmails: activeFarm.caretakerEmails ?? [],
        userPinHash: '',
        userPinSalt: '',
        userPinResetAtMillis: 0,
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      updateStore((prev) => ({ ...prev, farms: [...prev.farms, newFarm] }));
      updatePrefs((p) => ({ ...p, selectedFarmId: newFarm.id }));
      if (
        firebaseUser &&
        firebaseUser.emailVerified &&
        auth.currentUser?.uid === firebaseUser.uid &&
        auth.currentUser?.emailVerified
      ) {
        try {
          await saveFarmRemote(firebaseUser.uid, newFarm);
        } catch (err) {
          console.warn('Cloud create farm warning:', err);
        }
      }
    },
    [activeFarm.caretakerEmails, currentUserEmail, firebaseUser, isAdmin, updatePrefs, updateStore],
  );

  const keepSingleFarmAndDeleteOthers = useCallback(
    async (keepFarmId: string): Promise<number> => {
      if (!isAdmin) return 0;
      const keepFarm = store.farms.find((f) => f.id === keepFarmId);
      if (!keepFarm) return 0;
      const extraFarms = store.farms.filter((f) => f.id !== keepFarmId);
      if (extraFarms.length === 0) return 0;

      captureSafetySnapshot(store.farms, store.entries, store.animals ?? [], keepFarmId);
      downloadFullSafetyBackup(
        store.farms,
        store.entries,
        store.animals ?? [],
        `flockledger-1_PreCleanup_AllFarms_${getLocalDateKey(Date.now())}.json`,
        store.shepherds ?? [],
      );

      const isCloudOnline = Boolean(
        firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified,
      );
      if (isCloudOnline && firebaseUser) {
        for (const extra of extraFarms) {
          const ownerToDeleteFrom =
            extra.ownerId && extra.ownerId !== 'local_admin'
              ? extra.ownerId
              : activeFarmOwnerId !== 'local_admin'
                ? activeFarmOwnerId
                : firebaseUser.uid;
          try {
            await deleteFarmRemote(ownerToDeleteFrom, extra.id);
          } catch (err) {
            console.warn('Cloud delete extra farm warning:', extra.id, err);
          }
        }
      }

      const removedIds = new Set(extraFarms.map((f) => f.id));
      updateStore((prev) => ({
        ...prev,
        farms: prev.farms.filter((f) => f.id === keepFarmId),
        entries: prev.entries.filter((e) => !removedIds.has(e.farmId)),
        comments: prev.comments.filter((c) => !removedIds.has(c.farmId)),
        notifications: (prev.notifications ?? []).filter((n) => !removedIds.has(n.farmId)),
        animals: (prev.animals ?? []).filter((a) => !removedIds.has(a.farmId)),
        shepherds: (prev.shepherds ?? []).filter((sh) => !removedIds.has(sh.farmId)),
        deletedEntryIds: (prev.deletedEntryIds ?? []).filter((d) => !removedIds.has(d.farmId)),
        deletedAnimalIds: (prev.deletedAnimalIds ?? []).filter((d) => !removedIds.has(d.farmId)),
        deletedShepherdIds: (prev.deletedShepherdIds ?? []).filter((d) => !removedIds.has(d.farmId)),
      }));
      setFlockPhotosState((prev) => {
        const next = prev.filter((p) => !removedIds.has(p.farmId));
        saveFlockPhotos(next);
        return next;
      });
      updatePrefs((p) => ({ ...p, selectedFarmId: keepFarmId }));
      showToast(s.singleFarmKeptMsg.replace('%s', keepFarm.name));
      return extraFarms.length;
    },
    [
      activeFarmOwnerId,
      captureSafetySnapshot,
      firebaseUser,
      isAdmin,
      s.singleFarmKeptMsg,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      store.shepherds,
      updatePrefs,
      updateStore,
    ],
  );

  const registerShepherd = useCallback(
    async (draft: {
      name: string;
      cnic?: string;
      phoneNumber?: string;
      fatherName?: string;
      fixedSalary?: number;
      photoBase64?: string | null;
    }): Promise<boolean> => {
      if (!isAdmin) return false;
      const cleanName = draft.name.trim().slice(0, 80);
      const cleanCnic = (draft.cnic ?? '').trim().slice(0, 30);
      const cleanPhone = (draft.phoneNumber ?? '').trim().slice(0, 30);
      const cleanFather = (draft.fatherName ?? '').trim().slice(0, 80);
      const cleanFixedSalary = Math.min(100000000, Math.max(0, Number(draft.fixedSalary) || 0));
      if (!cleanName) return false;

      const nameLower = cleanName.toLowerCase();
      const alreadyExists =
        farmShepherds.some((sh) => sh.name.trim().toLowerCase() === nameLower) ||
        activeFarm.shepherds.some((sName) => sName.trim().toLowerCase() === nameLower);
      if (alreadyExists) {
        showToast(s.shepherdAlreadyExistsMsg);
        return false;
      }

      const now = Date.now();
      const profile: ShepherdProfile = {
        id: makeCleanId('shp'),
        farmId: activeFarm.id,
        name: cleanName,
        cnic: cleanCnic,
        phoneNumber: cleanPhone,
        fatherName: cleanFather,
        fixedSalary: cleanFixedSalary,
        photoBase64: draft.photoBase64 ?? null,
        createdByUid: firebaseUser?.uid ?? '',
        allowedEmails: (activeFarm.caretakerEmails ?? []).slice(0, 10),
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      const updatedFarm: Farm = {
        ...activeFarm,
        shepherds: Array.from(new Set([...activeFarm.shepherds, cleanName])).slice(0, 30),
        updatedAtMillis: now,
      };
      const isCloudOnline = Boolean(
        firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified &&
          activeFarmOwnerId !== 'local_admin',
      );
      dirtyShepherdIdsRef.current.add(profile.id);
      updateStore((prev) => ({
        ...prev,
        farms: prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f)),
        shepherds: [...(prev.shepherds ?? []), profile],
        deletedShepherdIds: (prev.deletedShepherdIds ?? []).filter((d) => d.id !== profile.id),
        pendingUploadShepherdIds: isCloudOnline
          ? prev.pendingUploadShepherdIds ?? []
          : Array.from(new Set([...(prev.pendingUploadShepherdIds ?? []), profile.id])),
      }));

      if (isCloudOnline) {
        try {
          await Promise.all([
            saveFarmRemote(activeFarmOwnerId, updatedFarm),
            saveShepherdRemote(activeFarmOwnerId, profile, { isNew: true }),
          ]);
          dirtyShepherdIdsRef.current.delete(profile.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadShepherdIds: (prev.pendingUploadShepherdIds ?? []).filter(
              (id) => id !== profile.id,
            ),
          }));
        } catch (err) {
          console.warn('Cloud register shepherd warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadShepherdIds: Array.from(
              new Set([...(prev.pendingUploadShepherdIds ?? []), profile.id]),
            ),
          }));
          showToast(`${s.cloudSyncErrorPrefix} ${extractReadableError(err)}`);
        }
      }
      showToast(s.shepherdRegisteredMsg);
      return true;
    },
    [
      activeFarm,
      activeFarmOwnerId,
      extractReadableError,
      farmShepherds,
      firebaseUser,
      isAdmin,
      s.cloudSyncErrorPrefix,
      s.shepherdAlreadyExistsMsg,
      s.shepherdRegisteredMsg,
      showToast,
      updateStore,
    ],
  );

  const addShepherd = useCallback(
    async (name: string) => {
      await registerShepherd({ name });
    },
    [registerShepherd],
  );

  const updateShepherd = useCallback(
    async (draft: ShepherdDraft): Promise<boolean> => {
      if (!isAdmin) return false;
      const cleanName = draft.name.trim().slice(0, 80);
      const cleanCnic = (draft.cnic ?? '').trim().slice(0, 30);
      const cleanPhone = (draft.phoneNumber ?? '').trim().slice(0, 30);
      const cleanFather = (draft.fatherName ?? '').trim().slice(0, 80);
      const cleanFixedSalary = Math.min(100000000, Math.max(0, Number(draft.fixedSalary) || 0));
      if (!cleanName) return false;

      const realShepherdId =
        draft.shepherdId && !draft.shepherdId.startsWith('legacy:')
          ? draft.shepherdId
          : undefined;
      const existingProfile =
        (realShepherdId
          ? farmShepherds.find((sh) => sh.id === realShepherdId)
          : undefined) ??
        (draft.previousName
          ? farmShepherds.find(
              (sh) =>
                sh.name.trim().toLowerCase() === draft.previousName!.trim().toLowerCase(),
            )
          : undefined);

      const oldName = (draft.previousName ?? existingProfile?.name ?? '').trim();
      const oldNameLower = oldName.toLowerCase();
      const newNameLower = cleanName.toLowerCase();

      const duplicateProfile = farmShepherds.some(
        (sh) =>
          sh.id !== existingProfile?.id && sh.name.trim().toLowerCase() === newNameLower,
      );
      const duplicateLegacy =
        newNameLower !== oldNameLower &&
        activeFarm.shepherds.some((sName) => sName.trim().toLowerCase() === newNameLower);
      if (duplicateProfile || duplicateLegacy) {
        showToast(s.shepherdAlreadyExistsMsg);
        return false;
      }

      const now = Date.now();
      const nextProfile: ShepherdProfile = existingProfile
        ? {
            ...existingProfile,
            name: cleanName,
            cnic: cleanCnic,
            phoneNumber: cleanPhone,
            fatherName: cleanFather,
            fixedSalary: cleanFixedSalary,
            photoBase64: draft.photoBase64 !== undefined ? draft.photoBase64 : existingProfile.photoBase64,
            allowedEmails: (activeFarm.caretakerEmails ?? existingProfile.allowedEmails ?? []).slice(
              0,
              10,
            ),
            updatedAtMillis: now,
          }
        : {
            id: makeCleanId('shp'),
            farmId: activeFarm.id,
            name: cleanName,
            cnic: cleanCnic,
            phoneNumber: cleanPhone,
            fatherName: cleanFather,
            fixedSalary: cleanFixedSalary,
            photoBase64: draft.photoBase64 ?? null,
            createdByUid: firebaseUser?.uid ?? '',
            allowedEmails: (activeFarm.caretakerEmails ?? []).slice(0, 10),
            createdAtMillis: now,
            updatedAtMillis: now,
          };

      const replacedShepherds: string[] = [];
      let replacedAny = false;
      for (const sName of activeFarm.shepherds) {
        const trimmed = sName.trim();
        if (!trimmed) continue;
        if (oldNameLower && trimmed.toLowerCase() === oldNameLower) {
          if (!replacedShepherds.some((x) => x.toLowerCase() === newNameLower)) {
            replacedShepherds.push(cleanName);
          }
          replacedAny = true;
        } else if (!replacedShepherds.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
          replacedShepherds.push(trimmed);
        }
      }
      if (!replacedAny && !replacedShepherds.some((x) => x.toLowerCase() === newNameLower)) {
        replacedShepherds.push(cleanName);
      }

      const farmShepherdsChanged =
        replacedShepherds.length !== activeFarm.shepherds.length ||
        replacedShepherds.some((val, idx) => val !== activeFarm.shepherds[idx]);
      const updatedFarm: Farm = farmShepherdsChanged
        ? {
            ...activeFarm,
            shepherds: replacedShepherds.slice(0, 30),
            updatedAtMillis: now,
          }
        : activeFarm;

      const renameLedgerEntries = Boolean(oldName && oldName !== cleanName);
      const renamedEntries = renameLedgerEntries
        ? store.entries
            .filter(
              (e) =>
                e.farmId === activeFarm.id &&
                e.shepherdName.trim().toLowerCase() === oldNameLower &&
                e.shepherdName !== cleanName,
            )
            .map((e) => ({
              ...e,
              shepherdName: cleanName,
              updatedAtMillis: now,
            }))
        : [];
      const renamedEntryById = new Map(renamedEntries.map((e) => [e.id, e]));

      const isCloudOnline = Boolean(
        firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified &&
          activeFarmOwnerId !== 'local_admin',
      );
      dirtyShepherdIdsRef.current.add(nextProfile.id);
      for (const re of renamedEntries) {
        dirtyEntryIdsRef.current.add(re.id);
      }

      updateStore((prev) => {
        const existingProfiles = prev.shepherds ?? [];
        const hasProfile = existingProfiles.some((sh) => sh.id === nextProfile.id);
        return {
          ...prev,
          farms: farmShepherdsChanged
            ? prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f))
            : prev.farms,
          shepherds: hasProfile
            ? existingProfiles.map((sh) => (sh.id === nextProfile.id ? nextProfile : sh))
            : [...existingProfiles, nextProfile],
          entries:
            renamedEntryById.size > 0
              ? prev.entries.map((e) => renamedEntryById.get(e.id) ?? e)
              : prev.entries,
          pendingUploadShepherdIds: isCloudOnline
            ? prev.pendingUploadShepherdIds ?? []
            : Array.from(new Set([...(prev.pendingUploadShepherdIds ?? []), nextProfile.id])),
          pendingUploadEntryIds:
            renamedEntries.length > 0 && !isCloudOnline
              ? Array.from(
                  new Set([
                    ...(prev.pendingUploadEntryIds ?? []),
                    ...renamedEntries.map((e) => e.id),
                  ]),
                )
              : prev.pendingUploadEntryIds ?? [],
        };
      });

      if (isCloudOnline) {
        try {
          if (farmShepherdsChanged) {
            await saveFarmRemote(activeFarmOwnerId, updatedFarm);
          }
          await saveShepherdRemote(activeFarmOwnerId, nextProfile, {
            isNew: !existingProfile,
          });
          dirtyShepherdIdsRef.current.delete(nextProfile.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadShepherdIds: (prev.pendingUploadShepherdIds ?? []).filter(
              (id) => id !== nextProfile.id,
            ),
          }));
        } catch (err) {
          console.warn('Cloud update shepherd warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadShepherdIds: Array.from(
              new Set([...(prev.pendingUploadShepherdIds ?? []), nextProfile.id]),
            ),
          }));
          showToast(`${s.cloudSyncErrorPrefix} ${extractReadableError(err)}`);
        }

        if (renamedEntries.length > 0) {
          const syncedIds: string[] = [];
          const failedIds: string[] = [];
          for (const re of renamedEntries) {
            try {
              await saveEntryRemote(activeFarmOwnerId, re);
              dirtyEntryIdsRef.current.delete(re.id);
              syncedIds.push(re.id);
            } catch (entryErr) {
              console.warn('Cloud rename entry shepherd warning:', entryErr);
              failedIds.push(re.id);
            }
          }
          if (syncedIds.length > 0 || failedIds.length > 0) {
            const syncedSet = new Set(syncedIds);
            updateStore((prev) => ({
              ...prev,
              pendingUploadEntryIds: Array.from(
                new Set([
                  ...(prev.pendingUploadEntryIds ?? []).filter((id) => !syncedSet.has(id)),
                  ...failedIds,
                ]),
              ),
            }));
          }
        }
      }

      showToast(s.shepherdUpdatedMsg);
      return true;
    },
    [
      activeFarm,
      activeFarmOwnerId,
      extractReadableError,
      farmShepherds,
      firebaseUser,
      isAdmin,
      s.cloudSyncErrorPrefix,
      s.shepherdAlreadyExistsMsg,
      s.shepherdUpdatedMsg,
      showToast,
      store.entries,
      updateStore,
    ],
  );

  const deleteShepherd = useCallback(
    async (params: { shepherdId?: string; shepherdName: string }): Promise<boolean> => {
      if (!isAdmin) return false;
      const targetName = params.shepherdName.trim();
      const targetNameLower = targetName.toLowerCase();
      const realId =
        params.shepherdId && !params.shepherdId.startsWith('legacy:')
          ? params.shepherdId
          : undefined;

      const matchingProfiles = farmShepherds.filter(
        (sh) =>
          (realId && sh.id === realId) ||
          (targetNameLower && sh.name.trim().toLowerCase() === targetNameLower),
      );
      const removedNamesLower = new Set<string>([
        ...(targetNameLower ? [targetNameLower] : []),
        ...matchingProfiles.map((sh) => sh.name.trim().toLowerCase()),
      ]);
      const removedProfileIds = new Set(matchingProfiles.map((sh) => sh.id));
      for (const id of removedProfileIds) {
        dirtyShepherdIdsRef.current.delete(id);
      }

      const nextFarmShepherds = activeFarm.shepherds.filter(
        (sName) => !removedNamesLower.has(sName.trim().toLowerCase()),
      );
      const farmShepherdsChanged = nextFarmShepherds.length !== activeFarm.shepherds.length;
      const updatedFarm: Farm = farmShepherdsChanged
        ? {
            ...activeFarm,
            shepherds: nextFarmShepherds,
            updatedAtMillis: Date.now(),
          }
        : activeFarm;

      const isCloudOnline = Boolean(
        firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified &&
          activeFarmOwnerId !== 'local_admin',
      );
      const failedDeleteIds: string[] = [];

      if (isCloudOnline) {
        if (farmShepherdsChanged) {
          try {
            await saveFarmRemote(activeFarmOwnerId, updatedFarm);
          } catch (err) {
            console.warn('Cloud delete shepherd farm update warning:', err);
          }
        }
        for (const id of removedProfileIds) {
          try {
            await deleteShepherdRemote(activeFarmOwnerId, activeFarm.id, id);
          } catch (err) {
            console.warn('Cloud delete shepherd warning:', err);
            failedDeleteIds.push(id);
          }
        }
      } else {
        failedDeleteIds.push(...removedProfileIds);
      }

      updateStore((prev) => {
        const existingDeleted = (prev.deletedShepherdIds ?? []).filter(
          (d) => !removedProfileIds.has(d.id),
        );
        const queuedDeleted = failedDeleteIds.map((id) => ({
          id,
          farmId: activeFarm.id,
        }));
        return {
          ...prev,
          farms: farmShepherdsChanged
            ? prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f))
            : prev.farms,
          shepherds: (prev.shepherds ?? []).filter((sh) => !removedProfileIds.has(sh.id)),
          pendingUploadShepherdIds: (prev.pendingUploadShepherdIds ?? []).filter(
            (id) => !removedProfileIds.has(id),
          ),
          deletedShepherdIds: [...existingDeleted, ...queuedDeleted],
        };
      });

      showToast(s.shepherdDeletedMsg);
      return true;
    },
    [
      activeFarm,
      activeFarmOwnerId,
      farmShepherds,
      firebaseUser,
      isAdmin,
      s.shepherdDeletedMsg,
      showToast,
      updateStore,
    ],
  );

  const effectiveSheetUrl = useMemo(
    () => (isAdmin ? (activeFarm.googleSheetWebhookUrl || prefs.googleSheetWebhookUrl || '').trim() : ''),
    [isAdmin, activeFarm.googleSheetWebhookUrl, prefs.googleSheetWebhookUrl],
  );

  const runBackupAndRecord = useCallback(
    async (
      nextEntriesForFarm: LedgerEntry[],
      syncMeta?: BackupSyncMeta,
      farmOverride?: Farm,
    ): Promise<BackupExecutionResult | null> => {
      if (!isAdmin) return null;
      const targetFarm = farmOverride ?? activeFarm;
      const targetUrl = (
        targetFarm.googleSheetWebhookUrl ||
        prefsRef.current.googleSheetWebhookUrl ||
        effectiveSheetUrl
      ).trim();
      const approvedEntries = nextEntriesForFarm.filter(
        (e) => e.approvalStatus === ApprovalStatus.APPROVED,
      );
      const execute = async (): Promise<BackupExecutionResult | null> => {
        try {
          const nextSummary = computeFarmSummary(targetFarm, approvedEntries);
          const effectivePrefs = {
            ...prefsRef.current,
            googleSheetWebhookUrl: targetUrl,
          };
          const res = await performBackup(
            targetFarm,
            approvedEntries,
            nextSummary,
            effectivePrefs,
            { ...syncMeta, sourceRole: 'ADMIN' },
          );
          updatePrefs((p) => ({
            ...p,
            approvedEntriesSinceBackup: 0,
            lastBackupStatus: res.overallSummary,
          }));
          return res;
        } catch (err) {
          console.warn('Online backup warning:', err);
          return null;
        }
      };

      const queued = sheetSyncPromiseRef.current.then(execute, execute);
      sheetSyncPromiseRef.current = queued.then(
        () => undefined,
        () => undefined,
      );
      return queued;
    },
    [activeFarm, effectiveSheetUrl, isAdmin, updatePrefs],
  );

  const syncWebhookOnChange = useCallback(
    async (
      nextEntriesForFarm: LedgerEntry[],
      syncMeta: BackupSyncMeta,
      farmOverride?: Farm,
    ): Promise<BackupExecutionResult | null> => {
      if (!isAdmin) return null;
      const targetFarm = farmOverride ?? activeFarm;
      const targetUrl = (
        targetFarm.googleSheetWebhookUrl ||
        prefsRef.current.googleSheetWebhookUrl ||
        effectiveSheetUrl
      ).trim();
      if (!targetUrl) return null;

      const approvedEntries = nextEntriesForFarm.filter(
        (e) => e.approvalStatus === ApprovalStatus.APPROVED,
      );
      if ((syncMeta.action ?? 'SYNC') === 'UPSERT' && approvedEntries.length === 0) {
        return null;
      }

      const run = async (): Promise<BackupExecutionResult | null> => {
        try {
          const nextSummary = computeFarmSummary(targetFarm, approvedEntries);
          const effectivePrefs = {
            ...prefsRef.current,
            googleSheetWebhookUrl: targetUrl,
          };
          const res = await performBackup(
            targetFarm,
            approvedEntries,
            nextSummary,
            effectivePrefs,
            { ...syncMeta, sourceRole: 'ADMIN' },
          );
          updatePrefs((p) => ({
            ...p,
            lastBackupStatus: res.overallSummary,
          }));
          if (
            res.googleSheetStatus.startsWith('Warning:') ||
            res.googleSheetStatus.startsWith('Error:')
          ) {
            showToast(res.googleSheetStatus);
          }
          return res;
        } catch (err) {
          console.warn('External sheet sync on change warning:', err);
          return null;
        }
      };

      const queued = sheetSyncPromiseRef.current.then(run, run);
      sheetSyncPromiseRef.current = queued.then(
        () => undefined,
        () => undefined,
      );
      return queued;
    },
    [activeFarm, effectiveSheetUrl, isAdmin, showToast, updatePrefs],
  );

  const saveEntry = useCallback(
    async (draft: EntryDraft): Promise<boolean> => {
      const isEdit = Boolean(draft.id);
      if (isEdit && !isAdmin) return false;

      if (!isAdmin && !getCaretakerAllowedCategories().includes(draft.category)) {
        return false;
      }

      const now = Date.now();
      const existing = isEdit ? store.entries.find((e) => e.id === draft.id) : undefined;
      const approvalStatus = isEdit
        ? existing?.approvalStatus ?? ApprovalStatus.APPROVED
        : isAdmin
          ? ApprovalStatus.APPROVED
          : ApprovalStatus.PENDING;

      const userLabel =
        firebaseUser?.displayName?.trim() ||
        (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
        'User';

      const mergedAllowedEmails = Array.from(
        new Set([
          ...(activeFarm.caretakerEmails ?? []),
          ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
        ]),
      ).slice(0, 10);

      const entry: LedgerEntry = {
        id: draft.id ?? makeCleanId('e'),
        farmId: activeFarm.id,
        createdByName: existing?.createdByName ?? (isAdmin ? 'Admin' : userLabel),
        createdByUid: existing?.createdByUid ?? (firebaseUser?.uid ?? ''),
        category: draft.category,
        subCategory:
          draft.category === EntryCategory.EXPENSE ||
          draft.category === EntryCategory.LAND_EXPENSE
            ? draft.subCategory
            : '',
        amount: draft.category === EntryCategory.LIVESTOCK_DEATH ? 0 : draft.amount,
        livestockCount: draft.livestockCount,
        shepherdName: draft.shepherdName.trim(),
        title: draft.title.trim(),
        note: draft.note.trim(),
        receiptBase64: draft.receiptBase64,
        entryDateMillis: draft.entryDateMillis,
        createdAtMillis: existing?.createdAtMillis ?? now,
        updatedAtMillis: now,
        approvalStatus,
        adminNote: existing?.adminNote ?? '',
        userReply: existing?.userReply ?? '',
        paymentMethod: draft.paymentMethod,
        biometricMethod: draft.biometricMethod ?? existing?.biometricMethod ?? 'NONE',
        biometricVerifiedAtMillis:
          draft.biometricVerifiedAtMillis ?? existing?.biometricVerifiedAtMillis ?? 0,
        biometricProofNote: (draft.biometricProofNote ?? existing?.biometricProofNote ?? '').trim(),
        biometricPhotoBase64:
          draft.biometricPhotoBase64 !== undefined
            ? draft.biometricPhotoBase64
            : existing?.biometricPhotoBase64 ?? null,
        allowedEmails: mergedAllowedEmails,
      };

      const nextAllEntries = isEdit
        ? store.entries.map((e) => (e.id === entry.id ? entry : e))
        : [entry, ...store.entries];

      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      dirtyEntryIdsRef.current.add(entry.id);
      updateStore((prev) => ({
        ...prev,
        entries: isEdit
          ? prev.entries.map((e) => (e.id === entry.id ? entry : e))
          : [entry, ...prev.entries],
        deletedEntryIds: (prev.deletedEntryIds ?? []).filter((d) => d.id !== entry.id),
        pendingUploadEntryIds: isCloudOnline
          ? prev.pendingUploadEntryIds ?? []
          : Array.from(new Set([...(prev.pendingUploadEntryIds ?? []), entry.id])),
      }));

      // Auto-add shepherd to farm roster if Admin adds a new shepherd category
      const isShepherdEntry =
        entry.category === EntryCategory.SHEPHERD_ADVANCE ||
        entry.category === EntryCategory.SHEPHERD_ADVANCE_RECOVERY ||
        entry.category === EntryCategory.SHEPHERD_SALARY;

      if (
        isAdmin &&
        isShepherdEntry &&
        entry.shepherdName &&
        !activeFarm.shepherds.some(
          (sh) => sh.toLowerCase() === entry.shepherdName.toLowerCase(),
        )
      ) {
        const updatedFarm: Farm = {
          ...activeFarm,
          shepherds: [...activeFarm.shepherds, entry.shepherdName].slice(0, 30),
          updatedAtMillis: now,
        };
        updateStore((prev) => ({
          ...prev,
          farms: prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f)),
        }));
        if (
          firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified &&
          activeFarmOwnerId !== 'local_admin'
        ) {
          try {
            await saveFarmRemote(activeFarmOwnerId, updatedFarm);
          } catch (err) {
            console.warn('Cloud auto-add shepherd warning:', err);
          }
        }
      }

      let cloudSaveFailedMsg: string | null = null;
      if (isCloudOnline) {
        try {
          await saveEntryRemote(activeFarmOwnerId, entry, {
            isCaretakerAction: !isAdmin,
            isNew: !isEdit,
          });
          dirtyEntryIdsRef.current.delete(entry.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadEntryIds: (prev.pendingUploadEntryIds ?? []).filter((id) => id !== entry.id),
          }));
        } catch (err) {
          console.warn('Cloud entry save warning:', err);
          dirtyEntryIdsRef.current.add(entry.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadEntryIds: Array.from(new Set([...(prev.pendingUploadEntryIds ?? []), entry.id])),
          }));
          cloudSaveFailedMsg = extractReadableError(err);
        }
      }

      if (!isEdit && !isAdmin) {
        const notifErr = await createNotification({
          entry,
          type: NotificationType.NEW_ENTRY,
          message:
            entry.amount > 0
              ? `${formatPKR(entry.amount, s.currencyPrefix)}${entry.note ? ` · ${entry.note}` : ''}`
              : entry.note,
          recipientRole: 'ADMIN',
          actorRole: 'USER',
        });
        if (!cloudSaveFailedMsg && notifErr) {
          cloudSaveFailedMsg = notifErr;
        }
      }

      if (isAdmin && entry.approvalStatus === ApprovalStatus.APPROVED) {
        void syncWebhookOnChange([entry], {
          action: 'UPSERT',
          updatedEntryId: entry.id,
          sourceRole: 'ADMIN',
        });
      }

      // Live Webhook dispatch for additions and edits by ANY user (admin or caretaker)
      const activeWebhookUrl = (
        activeFarm.googleSheetWebhookUrl ||
        prefsRef.current.googleSheetWebhookUrl ||
        ''
      ).trim();
      if (activeWebhookUrl) {
        void triggerEntryWebhook({
          webhookUrl: activeWebhookUrl,
          action: isEdit ? 'edit' : 'add',
          entry,
          farmName: activeFarm.name,
          enteredBy: entry.createdByName || (isAdmin ? 'Admin' : userLabel),
        }).catch((err) => console.warn('Entry webhook dispatch warning:', err));
      }

      captureSafetySnapshot(store.farms, nextAllEntries, store.animals ?? [], activeFarm.id);
      showToast(
        cloudSaveFailedMsg
          ? `${s.cloudSyncErrorPrefix} ${cloudSaveFailedMsg}`
          : isAdmin
            ? s.entrySavedMessage
            : s.entryPendingMsg,
      );

      return true;
    },
    [
      activeFarm,
      activeFarmOwnerId,
      captureSafetySnapshot,
      createNotification,
      currentUserEmail,
      extractReadableError,
      firebaseUser,
      isAdmin,
      s.cloudSyncErrorPrefix,
      s.currencyPrefix,
      s.entryPendingMsg,
      s.entrySavedMessage,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      syncWebhookOnChange,
      updateStore,
    ],
  );

  const deleteEntry = useCallback(
    async (entryId: string) => {
      if (!isAdmin) return;
      const target = store.entries.find((e) => e.id === entryId);
      const targetFarmId = target?.farmId ?? activeFarm.id;
      captureSafetySnapshot(store.farms, store.entries, store.animals ?? [], targetFarmId);
      const isOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      let cloudDeletedOk = !isOnline;
      dirtyEntryIdsRef.current.delete(entryId);

      if (isOnline) {
        try {
          await deleteEntryRemote(activeFarmOwnerId, targetFarmId, entryId);
          cloudDeletedOk = true;
        } catch (err) {
          console.warn('Cloud entry delete warning:', err);
          cloudDeletedOk = false;
        }
      }

      updateStore((prev) => {
        const existingDeleted = prev.deletedEntryIds ?? [];
        const nextDeleted = cloudDeletedOk
          ? existingDeleted.filter((d) => d.id !== entryId)
          : existingDeleted.some((d) => d.id === entryId)
            ? existingDeleted
            : [...existingDeleted, { id: entryId, farmId: targetFarmId }];
        return {
          ...prev,
          entries: prev.entries.filter((e) => e.id !== entryId),
          pendingUploadEntryIds: (prev.pendingUploadEntryIds ?? []).filter((id) => id !== entryId),
          deletedEntryIds: nextDeleted,
        };
      });

      await clearAdminNotificationsForEntries([entryId], ['ADMIN', 'USER']);

      if (target) {
        const activeWebhookUrl = (
          activeFarm.googleSheetWebhookUrl ||
          prefsRef.current.googleSheetWebhookUrl ||
          ''
        ).trim();
        if (activeWebhookUrl) {
          void triggerEntryWebhook({
            webhookUrl: activeWebhookUrl,
            action: 'delete',
            entry: target,
            farmName: activeFarm.name,
            enteredBy: isAdmin ? 'Admin' : (firebaseUser?.displayName || 'User'),
          }).catch((err) => console.warn('Delete entry webhook dispatch warning:', err));
        }
      }

      showToast(s.entryDeletedMessage);
    },
    [
      activeFarm.googleSheetWebhookUrl,
      activeFarm.id,
      activeFarm.name,
      activeFarmOwnerId,
      captureSafetySnapshot,
      clearAdminNotificationsForEntries,
      firebaseUser,
      isAdmin,
      s.entryDeletedMessage,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      updateStore,
    ],
  );

  const approveEntry = useCallback(
    async (entryId: string, adminNote = '') => {
      if (!isAdmin) return;
      const target = store.entries.find((e) => e.id === entryId);
      if (!target) return;
      const cleanNote = adminNote.trim().slice(0, 400);
      const mergedAllowed = Array.from(
        new Set([...(activeFarm.caretakerEmails ?? []), ...(target.allowedEmails ?? [])]),
      ).slice(0, 10);
      const updated: LedgerEntry = {
        ...target,
        approvalStatus: ApprovalStatus.APPROVED,
        adminNote: cleanNote || target.adminNote,
        allowedEmails: mergedAllowed,
        updatedAtMillis: Date.now(),
      };
      const nextAll = store.entries.map((e) => (e.id === entryId ? updated : e));
      updateStore((prev) => ({ ...prev, entries: nextAll }));
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await saveEntryRemote(activeFarmOwnerId, updated);
        } catch (err) {
          console.warn('Cloud approve entry warning:', err);
        }
      }
      await clearAdminNotificationsForEntries([entryId], ['ADMIN', 'USER']);
      const nextFarmEntries = nextAll.filter((e) => e.farmId === activeFarm.id);
      void syncWebhookOnChange([updated], {
        action: 'UPSERT',
        updatedEntryId: entryId,
        sourceRole: 'ADMIN',
      });

      const activeWebhookUrl = (
        activeFarm.googleSheetWebhookUrl ||
        prefsRef.current.googleSheetWebhookUrl ||
        ''
      ).trim();
      if (activeWebhookUrl) {
        void triggerEntryWebhook({
          webhookUrl: activeWebhookUrl,
          action: 'edit',
          entry: updated,
          farmName: activeFarm.name,
          enteredBy: 'Admin',
        }).catch((err) => console.warn('Approve entry webhook dispatch warning:', err));
      }

      saveDailySnapshot(store.farms, nextFarmEntries, farmAnimals);
      setSavedSnapshots(listSavedSnapshots());
      showToast(s.entryApprovedMsg);
    },
    [
      activeFarm.caretakerEmails,
      activeFarm.googleSheetWebhookUrl,
      activeFarm.id,
      activeFarm.name,
      activeFarmOwnerId,
      clearAdminNotificationsForEntries,
      farmAnimals,
      firebaseUser,
      isAdmin,
      s.entryApprovedMsg,
      showToast,
      store.entries,
      store.farms,
      syncWebhookOnChange,
      updateStore,
    ],
  );

  const approveAllPending = useCallback(async (): Promise<number> => {
    if (!isAdmin) return 0;
    const pending = store.entries.filter(
      (e) => e.farmId === activeFarm.id && e.approvalStatus === ApprovalStatus.PENDING,
    );
    if (pending.length === 0) return 0;
    const now = Date.now();
    const farmAllowed = activeFarm.caretakerEmails ?? [];
    const approvedMap = new Map<string, LedgerEntry>(
      pending.map((e) => {
        const merged = Array.from(new Set([...farmAllowed, ...(e.allowedEmails ?? [])])).slice(0, 10);
        return [
          e.id,
          {
            ...e,
            approvalStatus: ApprovalStatus.APPROVED,
            allowedEmails: merged,
            updatedAtMillis: now,
          },
        ];
      }),
    );
    const nextAllEntries = store.entries.map((e) => approvedMap.get(e.id) ?? e);
    updateStore((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => approvedMap.get(e.id) ?? e),
    }));
    if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
      for (const updated of approvedMap.values()) {
        try {
          await saveEntryRemote(activeFarmOwnerId, updated);
        } catch (err) {
          console.warn('Cloud bulk approve warning:', err);
        }
      }
    }
    await clearAdminNotificationsForEntries(
      pending.map((e) => e.id),
      ['ADMIN', 'USER'],
    );
    const newlyApproved = Array.from(approvedMap.values());
    void syncWebhookOnChange(newlyApproved, { action: 'UPSERT', sourceRole: 'ADMIN' });
    saveDailySnapshot(
      store.farms,
      nextAllEntries.filter((e) => e.farmId === activeFarm.id),
      farmAnimals,
    );
    setSavedSnapshots(listSavedSnapshots());
    showToast(s.entriesApprovedBulkMsg.replace('%d', String(pending.length)));
    return pending.length;
  }, [
    activeFarm.caretakerEmails,
    activeFarm.id,
    activeFarmOwnerId,
    clearAdminNotificationsForEntries,
    farmAnimals,
    firebaseUser,
    isAdmin,
    s.entriesApprovedBulkMsg,
    showToast,
    store.entries,
    store.farms,
    syncWebhookOnChange,
    updateStore,
  ]);

  const rejectEntry = useCallback(
    async (entryId: string, reason = '') => {
      if (!isAdmin) return;
      const target = store.entries.find((e) => e.id === entryId);
      if (!target) return;
      const cleanReason = reason.trim().slice(0, 400);
      const mergedAllowed = Array.from(
        new Set([...(activeFarm.caretakerEmails ?? []), ...(target.allowedEmails ?? [])]),
      ).slice(0, 10);
      const updated: LedgerEntry = {
        ...target,
        approvalStatus: ApprovalStatus.REJECTED,
        adminNote: cleanReason,
        allowedEmails: mergedAllowed,
        updatedAtMillis: Date.now(),
      };
      const nextAll = store.entries.map((e) => (e.id === entryId ? updated : e));
      updateStore((prev) => ({
        ...prev,
        entries: nextAll,
      }));
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await saveEntryRemote(activeFarmOwnerId, updated);
        } catch (err) {
          console.warn('Cloud reject entry warning:', err);
        }
      }
      await clearAdminNotificationsForEntries([entryId]);
      await createNotification({
        entry: updated,
        type: NotificationType.REJECTED,
        message: cleanReason,
        recipientRole: 'USER',
        actorRole: 'ADMIN',
      });
      showToast(s.entryRejectedMsg);
    },
    [
      activeFarm.caretakerEmails,
      activeFarmOwnerId,
      clearAdminNotificationsForEntries,
      createNotification,
      firebaseUser,
      isAdmin,
      s.entryRejectedMsg,
      showToast,
      store.entries,
      updateStore,
    ],
  );

  const askQuestionOnEntry = useCallback(
    async (entryId: string, questionText: string): Promise<boolean> => {
      if (!isAdmin) return false;
      const cleanQuestion = questionText.trim().slice(0, 400);
      if (!cleanQuestion) return false;
      const target = store.entries.find((e) => e.id === entryId);
      if (!target) return false;
      const mergedAllowed = Array.from(
        new Set([...(activeFarm.caretakerEmails ?? []), ...(target.allowedEmails ?? [])]),
      ).slice(0, 10);
      const updated: LedgerEntry = {
        ...target,
        approvalStatus: ApprovalStatus.QUESTION,
        adminNote: cleanQuestion,
        allowedEmails: mergedAllowed,
        updatedAtMillis: Date.now(),
      };
      const nextAll = store.entries.map((e) => (e.id === entryId ? updated : e));
      updateStore((prev) => ({
        ...prev,
        entries: nextAll,
      }));
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await saveEntryRemote(activeFarmOwnerId, updated);
        } catch (err) {
          console.warn('Cloud ask question warning:', err);
        }
      }
      await clearAdminNotificationsForEntries([entryId]);
      await createNotification({
        entry: updated,
        type: NotificationType.QUESTION,
        message: cleanQuestion,
        recipientRole: 'USER',
        actorRole: 'ADMIN',
      });
      showToast(s.entryQuestionSentMsg);
      return true;
    },
    [
      activeFarm.caretakerEmails,
      activeFarmOwnerId,
      clearAdminNotificationsForEntries,
      createNotification,
      firebaseUser,
      isAdmin,
      s.entryQuestionSentMsg,
      showToast,
      store.entries,
      updateStore,
    ],
  );

  const replyToQuestionEntry = useCallback(
    async (
      entryId: string,
      replyText: string,
      updatedDraft?: Partial<EntryDraft>,
    ): Promise<boolean> => {
      const cleanReply = replyText.trim().slice(0, 400);
      if (!cleanReply) return false;
      const target = store.entries.find((e) => e.id === entryId);
      if (!target) return false;
      if (target.approvalStatus !== ApprovalStatus.QUESTION && !isAdmin) {
        return false;
      }

      const mergedAllowedEmails = Array.from(
        new Set([
          ...(activeFarm.caretakerEmails ?? []),
          ...(target.allowedEmails ?? []),
          ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
        ]),
      ).slice(0, 10);

      const updated: LedgerEntry = {
        ...target,
        ...(isAdmin
          ? {
              title: updatedDraft?.title?.trim() || target.title,
              amount:
                updatedDraft?.amount !== undefined && Number.isFinite(updatedDraft.amount)
                  ? updatedDraft.amount
                  : target.amount,
              note: updatedDraft?.note !== undefined ? updatedDraft.note.trim() : target.note,
              receiptBase64:
                updatedDraft?.receiptBase64 !== undefined
                  ? updatedDraft.receiptBase64
                  : target.receiptBase64,
            }
          : {}),
        userReply: cleanReply,
        approvalStatus: ApprovalStatus.PENDING,
        allowedEmails: mergedAllowedEmails,
        updatedAtMillis: Date.now(),
      };
      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      dirtyEntryIdsRef.current.add(updated.id);
      updateStore((prev) => ({
        ...prev,
        entries: prev.entries.map((e) => (e.id === entryId ? updated : e)),
        pendingUploadEntryIds: isCloudOnline
          ? prev.pendingUploadEntryIds ?? []
          : Array.from(new Set([...(prev.pendingUploadEntryIds ?? []), updated.id])),
      }));
      let cloudErrMsg: string | null = null;
      if (isCloudOnline) {
        try {
          await saveEntryRemote(activeFarmOwnerId, updated, {
            isCaretakerAction: !isAdmin,
          });
          dirtyEntryIdsRef.current.delete(updated.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadEntryIds: (prev.pendingUploadEntryIds ?? []).filter((id) => id !== updated.id),
          }));
        } catch (err) {
          console.warn('Cloud reply question warning:', err);
          dirtyEntryIdsRef.current.add(updated.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadEntryIds: Array.from(new Set([...(prev.pendingUploadEntryIds ?? []), updated.id])),
          }));
          cloudErrMsg = extractReadableError(err);
        }
      }
      const notifErr = await createNotification({
        entry: updated,
        type: NotificationType.USER_REPLY,
        message: cleanReply,
        recipientRole: 'ADMIN',
        actorRole: 'USER',
      });
      if (!cloudErrMsg && notifErr) {
        cloudErrMsg = notifErr;
      }
      showToast(
        cloudErrMsg ? `${s.cloudSyncErrorPrefix} ${cloudErrMsg}` : s.entryResubmittedMsg,
      );
      return true;
    },
    [
      activeFarm.caretakerEmails,
      activeFarmOwnerId,
      createNotification,
      currentUserEmail,
      extractReadableError,
      firebaseUser,
      isAdmin,
      s.cloudSyncErrorPrefix,
      s.entryResubmittedMsg,
      showToast,
      store.entries,
      updateStore,
    ],
  );

  const submitComment = useCallback(
    async (entryId: string | null, commentText: string) => {
      const clean = commentText.trim();
      if (!clean) return;
      const linked = entryId ? store.entries.find((e) => e.id === entryId) : null;
      const now = Date.now();
      const mergedAllowedEmails = Array.from(
        new Set([
          ...(activeFarm.caretakerEmails ?? []),
          ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
        ]),
      ).slice(0, 10);
      const comment: ReportComment = {
        id: makeCleanId('c'),
        farmId: activeFarm.id,
        entryId: linked?.id ?? null,
        entryTitleSnapshot: linked?.title ?? '',
        authorRole: isAdmin ? 'Admin' : 'Caretaker',
        commentText: clean,
        status: CommentStatus.OPEN,
        adminResponse: '',
        allowedEmails: mergedAllowedEmails,
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      dirtyCommentIdsRef.current.add(comment.id);
      updateStore((prev) => ({
        ...prev,
        comments: [comment, ...prev.comments],
        pendingUploadCommentIds: isCloudOnline
          ? prev.pendingUploadCommentIds ?? []
          : Array.from(new Set([...(prev.pendingUploadCommentIds ?? []), comment.id])),
      }));
      if (isCloudOnline) {
        try {
          await saveCommentRemote(activeFarmOwnerId, comment, { isNew: true });
          dirtyCommentIdsRef.current.delete(comment.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadCommentIds: (prev.pendingUploadCommentIds ?? []).filter(
              (id) => id !== comment.id,
            ),
          }));
        } catch (err) {
          console.warn('Cloud submit comment warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadCommentIds: Array.from(
              new Set([...(prev.pendingUploadCommentIds ?? []), comment.id]),
            ),
          }));
        }
      }
      showToast(s.commentSubmittedMsg);
    },
    [
      activeFarm.caretakerEmails,
      activeFarm.id,
      activeFarmOwnerId,
      currentUserEmail,
      firebaseUser,
      isAdmin,
      s.commentSubmittedMsg,
      showToast,
      store.entries,
      updateStore,
    ],
  );

  const resolveComment = useCallback(
    async (commentId: string, adminResponse: string) => {
      if (!isAdmin) return;
      const target = store.comments.find((c) => c.id === commentId);
      if (!target) return;
      const updated: ReportComment = {
        ...target,
        status: CommentStatus.RESOLVED,
        adminResponse: adminResponse.trim(),
        allowedEmails: activeFarm.caretakerEmails ?? target.allowedEmails ?? [],
        updatedAtMillis: Date.now(),
      };
      updateStore((prev) => ({
        ...prev,
        comments: prev.comments.map((c) => (c.id === commentId ? updated : c)),
      }));
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await saveCommentRemote(activeFarmOwnerId, updated);
        } catch (err) {
          console.warn('Cloud resolve comment warning:', err);
        }
      }
      showToast(s.commentResolvedMsg);
    },
    [
      activeFarm.caretakerEmails,
      activeFarmOwnerId,
      firebaseUser,
      isAdmin,
      s.commentResolvedMsg,
      showToast,
      store.comments,
      updateStore,
    ],
  );

  const deleteComment = useCallback(
    async (commentId: string) => {
      if (!isAdmin) return;
      dirtyCommentIdsRef.current.delete(commentId);
      updateStore((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
        pendingUploadCommentIds: (prev.pendingUploadCommentIds ?? []).filter(
          (id) => id !== commentId,
        ),
      }));
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await deleteCommentRemote(activeFarmOwnerId, activeFarm.id, commentId);
        } catch (err) {
          console.warn('Cloud delete comment warning:', err);
        }
      }
    },
    [activeFarm.id, activeFarmOwnerId, firebaseUser, isAdmin, updateStore],
  );

  const saveBudgetCaps = useCallback(
    (feedCap: number, medVetCap: number, thresholdPercent: number) => {
      if (!isAdmin) return;
      const cleanFeed = Math.max(0, Math.min(100000000, Number(feedCap) || 0));
      const cleanMedVet = Math.max(0, Math.min(100000000, Number(medVetCap) || 0));
      const cleanThreshold = Math.max(1, Math.min(100, Math.round(thresholdPercent || 80)));
      updatePrefs((p) => ({
        ...p,
        feedMonthlyBudget: cleanFeed,
        medVetMonthlyBudget: cleanMedVet,
        budgetAlertThresholdPercent: cleanThreshold,
      }));
      const updatedFarm: Farm = {
        ...activeFarm,
        feedMonthlyBudget: cleanFeed,
        medVetMonthlyBudget: cleanMedVet,
        budgetAlertThresholdPercent: cleanThreshold,
        updatedAtMillis: Date.now(),
      };
      updateStore((prev) => ({
        ...prev,
        farms: prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f)),
      }));
      if (
        firebaseUser &&
        firebaseUser.emailVerified &&
        auth.currentUser?.uid === firebaseUser.uid &&
        auth.currentUser?.emailVerified &&
        activeFarmOwnerId !== 'local_admin'
      ) {
        void saveFarmRemote(activeFarmOwnerId, updatedFarm).catch((err) => {
          console.warn('Cloud budget save warning:', err);
        });
      }
      showToast(s.budgetSavedMsg);
    },
    [
      activeFarm,
      activeFarmOwnerId,
      firebaseUser,
      isAdmin,
      s.budgetSavedMsg,
      showToast,
      updatePrefs,
      updateStore,
    ],
  );

  const saveBackupConfig = useCallback(
    async (
      googleSheetWebhookUrl: string,
      siaEndpointUrl: string,
      siaBucket: string,
      siaAuthToken: string,
      updateSourceUrl: string,
    ): Promise<void> => {
      if (!isAdmin) return;
      const cleanSheetUrl = googleSheetWebhookUrl.trim().slice(0, 500);
      const urlChanged = cleanSheetUrl !== effectiveSheetUrl;
      updatePrefs((p) => ({
        ...p,
        googleSheetWebhookUrl: cleanSheetUrl,
        siaEndpointUrl: siaEndpointUrl.trim(),
        siaBucket: siaBucket.trim() || 'flockledger',
        siaAuthToken: siaAuthToken.trim(),
        updateSourceUrl: updateSourceUrl.trim(),
      }));
      const updatedFarm: Farm = {
        ...activeFarm,
        googleSheetWebhookUrl: cleanSheetUrl,
        updatedAtMillis: Date.now(),
      };
      updateStore((prev) => ({
        ...prev,
        farms: prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f)),
      }));
      if (urlChanged || cleanSheetUrl) {
        try {
          localStorage.removeItem(`flockledger_sheet_sig_${activeFarm.id}`);
        } catch {
          // ignore
        }
      }
      if (
        firebaseUser &&
        firebaseUser.emailVerified &&
        auth.currentUser?.uid === firebaseUser.uid &&
        auth.currentUser?.emailVerified &&
        activeFarmOwnerId !== 'local_admin'
      ) {
        try {
          await saveFarmRemote(activeFarmOwnerId, updatedFarm);
        } catch (err) {
          console.warn('Cloud backup URL save warning:', err);
        }
      }
      if (cleanSheetUrl) {
        const approvedFarmEntries = farmEntries.filter(
          (e) => e.approvalStatus === ApprovalStatus.APPROVED,
        );
        const res = await syncWebhookOnChange(
          approvedFarmEntries,
          { action: 'SYNC', sourceRole: 'ADMIN' },
          updatedFarm,
        );
        if (res) {
          showToast(`${s.backupCompletedToast} ${res.googleSheetStatus}`);
          return;
        }
      }
      showToast(s.saveBackupConfig);
    },
    [
      activeFarm,
      activeFarmOwnerId,
      effectiveSheetUrl,
      farmEntries,
      firebaseUser,
      isAdmin,
      s.backupCompletedToast,
      s.saveBackupConfig,
      showToast,
      syncWebhookOnChange,
      updatePrefs,
      updateStore,
    ],
  );

  const saveWebhookUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      if (!isAdmin) return false;
      const cleanUrl = rawUrl.trim().slice(0, 500);
      updatePrefs((p) => ({
        ...p,
        googleSheetWebhookUrl: cleanUrl,
      }));
      const updatedFarm: Farm = {
        ...activeFarm,
        googleSheetWebhookUrl: cleanUrl,
        updatedAtMillis: Date.now(),
      };
      updateStore((prev) => ({
        ...prev,
        farms: prev.farms.map((f) => (f.id === activeFarm.id ? updatedFarm : f)),
      }));

      if (
        firebaseUser &&
        firebaseUser.emailVerified &&
        auth.currentUser?.uid === firebaseUser.uid &&
        auth.currentUser?.emailVerified &&
        activeFarmOwnerId !== 'local_admin'
      ) {
        try {
          await saveFarmRemote(activeFarmOwnerId, updatedFarm);
        } catch (err) {
          console.warn('Cloud webhook URL save warning:', err);
        }
      }

      showToast(s.webhookSavedMsg);
      return true;
    },
    [
      activeFarm,
      activeFarmOwnerId,
      firebaseUser,
      isAdmin,
      s.webhookSavedMsg,
      showToast,
      updatePrefs,
      updateStore,
    ],
  );

  const sendAllDataWebhookAction = useCallback(
    async (): Promise<WebhookSendResult> => {
      const webhookUrl = (
        activeFarm.googleSheetWebhookUrl ||
        prefsRef.current.googleSheetWebhookUrl ||
        ''
      ).trim();

      if (!webhookUrl) {
        const errMsg = s.webhookUrlMissingError;
        showToast(errMsg);
        return { ok: false, error: errMsg };
      }

      const currentEntries = store.entries.filter((e) => e.farmId === activeFarm.id);
      const currentSummary = computeFarmSummary(activeFarm, currentEntries);
      const enteredBy =
        firebaseUser?.displayName?.trim() ||
        (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
        (isAdmin ? 'Admin' : 'User');

      const res = await triggerAllDataWebhook({
        webhookUrl,
        farmName: activeFarm.name,
        farmId: activeFarm.id,
        enteredBy,
        entries: currentEntries,
        summary: currentSummary,
      });

      if (res.ok) {
        showToast(s.webhookSendSuccess);
      } else {
        showToast(`${s.webhookSendError}: ${res.error || 'Failed'}`);
      }
      return res;
    },
    [
      activeFarm,
      firebaseUser,
      isAdmin,
      s.webhookSendError,
      s.webhookSendSuccess,
      s.webhookUrlMissingError,
      showToast,
      store.entries,
    ],
  );

  const refreshSavedSnapshots = useCallback(() => {
    setSavedSnapshots(listSavedSnapshots());
  }, []);

  const triggerManualBackup = useCallback(async () => {
    if (!isAdmin) return;
    saveDailySnapshot(store.farms, farmEntries, farmAnimals);
    setSavedSnapshots(listSavedSnapshots());
    const approvedFarmEntries = farmEntries.filter(
      (e) => e.approvalStatus === ApprovalStatus.APPROVED,
    );
    if (effectiveSheetUrl || prefs.siaEndpointUrl.trim()) {
      const res = await runBackupAndRecord(approvedFarmEntries, {
        action: 'SYNC',
        sourceRole: 'ADMIN',
      });
      if (res) {
        showToast(`${s.backupCompletedToast} ${res.overallSummary}`);
        return;
      }
    }
    updatePrefs((p) => ({
      ...p,
      lastBackupStatus: `Daily Backup (${getLocalDateKey(Date.now())})`,
    }));
    showToast(s.autoSafetyBackupSavedMsg);
  }, [
    effectiveSheetUrl,
    farmAnimals,
    farmEntries,
    isAdmin,
    prefs.siaEndpointUrl,
    runBackupAndRecord,
    s.autoSafetyBackupSavedMsg,
    s.backupCompletedToast,
    showToast,
    store.farms,
    updatePrefs,
  ]);

  const exportCsv = useCallback(
    (entriesToExport?: LedgerEntry[], filenameOverride?: string) => {
      const list = Array.isArray(entriesToExport) ? entriesToExport : farmEntries;
      exportCsvFile(activeFarm, list, filenameOverride);
    },
    [activeFarm, farmEntries],
  );

  const exportFilteredJson = useCallback(
    (entriesToExport: LedgerEntry[], dateLabel?: string) => {
      const list = Array.isArray(entriesToExport) ? entriesToExport : farmEntries;
      const cleanLabel = (dateLabel || '').trim();
      const matchingAnimals = /^\d{4}-\d{2}-\d{2}$/.test(cleanLabel)
        ? farmAnimals.filter((a) => getLocalDateKey(a.eventDateMillis) === cleanLabel)
        : [];
      const json = buildFullSafetyBackupJson([activeFarm], list, matchingAnimals);
      const safeTag = cleanLabel ? cleanLabel.replace(/[^a-zA-Z0-9_-]+/g, '_') : getLocalDateKey(Date.now());
      triggerDownload(
        `flockledger-1_${safeTag}_Data.json`,
        json,
        'application/json;charset=utf-8;',
      );
      showToast(s.autoSafetyBackupSavedMsg);
    },
    [activeFarm, farmAnimals, farmEntries, s.autoSafetyBackupSavedMsg, showToast],
  );

  const exportSafetyJson = useCallback(() => {
    saveDailySnapshot(
      store.farms,
      farmEntries,
      farmAnimals,
      Date.now(),
      farmShepherds,
    );
    setSavedSnapshots(listSavedSnapshots());
    downloadFullSafetyBackup(
      store.farms,
      store.entries,
      store.animals ?? [],
      undefined,
      store.shepherds ?? [],
    );
    showToast(s.autoSafetyBackupSavedMsg);
  }, [
    farmAnimals,
    farmEntries,
    farmShepherds,
    s.autoSafetyBackupSavedMsg,
    showToast,
    store.animals,
    store.entries,
    store.farms,
    store.shepherds,
  ]);

  const exportCutoffData = useCallback(
    (cutoffMillis: number, onlyDateKey?: string): number => {
      if (onlyDateKey) {
        const matchedEntries = farmEntries.filter(
          (e) => getLocalDateKey(e.entryDateMillis) === onlyDateKey,
        );
        const matchedAnimals = farmAnimals.filter(
          (a) => getLocalDateKey(a.eventDateMillis) === onlyDateKey,
        );
        const json = buildFullSafetyBackupJson([activeFarm], matchedEntries, matchedAnimals);
        triggerDownload(
          `flockledger-1_${onlyDateKey}_Backup.json`,
          json,
          'application/json;charset=utf-8;',
        );
        showToast(s.autoSafetyBackupSavedMsg);
        return matchedEntries.length + matchedAnimals.length;
      }

      const matchedEntries = farmEntries.filter((e) => e.entryDateMillis <= cutoffMillis);
      const matchedAnimals = farmAnimals.filter((a) => a.eventDateMillis <= cutoffMillis);
      const json = buildFullSafetyBackupJson([activeFarm], matchedEntries, matchedAnimals);
      triggerDownload(
        `flockledger-1_Until_${getLocalDateKey(cutoffMillis)}.json`,
        json,
        'application/json;charset=utf-8;',
      );
      showToast(s.autoSafetyBackupSavedMsg);
      return matchedEntries.length + matchedAnimals.length;
    },
    [activeFarm, farmAnimals, farmEntries, s.autoSafetyBackupSavedMsg, showToast],
  );

  const cleanupAfterCutoff = useCallback(
    async (
      cutoffMillis: number,
    ): Promise<{ removedEntries: number; removedAnimals: number }> => {
      if (!isAdmin) return { removedEntries: 0, removedAnimals: 0 };
      const targetEntries = farmEntries.filter((e) => e.entryDateMillis > cutoffMillis);
      const targetAnimals = farmAnimals.filter((a) => a.eventDateMillis > cutoffMillis);
      if (targetEntries.length === 0 && targetAnimals.length === 0) {
        return { removedEntries: 0, removedAnimals: 0 };
      }

      // Always save & download a pre-cleanup safety copy before deleting
      downloadFullSafetyBackup(
        store.farms,
        store.entries,
        store.animals ?? [],
        `flockledger-1_PreCleanup_${getLocalDateKey(Date.now())}.json`,
        store.shepherds ?? [],
      );

      const removeEntryIds = new Set(targetEntries.map((e) => e.id));
      const removeAnimalIds = new Set(targetAnimals.map((a) => a.id));
      for (const id of removeEntryIds) dirtyEntryIdsRef.current.delete(id);
      for (const id of removeAnimalIds) dirtyAnimalIdsRef.current.delete(id);

      const isOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      const failedEntryIds = new Set<string>();
      const failedAnimalIds = new Set<string>();

      if (isOnline) {
        for (const entry of targetEntries) {
          try {
            await deleteEntryRemote(activeFarmOwnerId, entry.farmId, entry.id);
          } catch (err) {
            console.warn('Cutoff cleanup entry delete warning:', err);
            failedEntryIds.add(entry.id);
          }
        }
        for (const animal of targetAnimals) {
          try {
            await deleteAnimalRemote(activeFarmOwnerId, animal.farmId, animal.id);
          } catch (err) {
            console.warn('Cutoff cleanup animal delete warning:', err);
            failedAnimalIds.add(animal.id);
          }
        }
      }

      const nextEntries = store.entries.filter((e) => !removeEntryIds.has(e.id));
      const nextAnimals = (store.animals ?? []).filter((a) => !removeAnimalIds.has(a.id));

      updateStore((prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => !removeEntryIds.has(e.id)),
        animals: (prev.animals ?? []).filter((a) => !removeAnimalIds.has(a.id)),
        pendingUploadEntryIds: (prev.pendingUploadEntryIds ?? []).filter(
          (id) => !removeEntryIds.has(id),
        ),
        pendingUploadAnimalIds: (prev.pendingUploadAnimalIds ?? []).filter(
          (id) => !removeAnimalIds.has(id),
        ),
        deletedEntryIds: [
          ...(prev.deletedEntryIds ?? []).filter((d) => !removeEntryIds.has(d.id)),
          ...Array.from(failedEntryIds).map((id) => ({ id, farmId: activeFarm.id })),
        ],
        deletedAnimalIds: [
          ...(prev.deletedAnimalIds ?? []).filter((d) => !removeAnimalIds.has(d.id)),
          ...Array.from(failedAnimalIds).map((id) => ({ id, farmId: activeFarm.id })),
        ],
      }));

      await clearAdminNotificationsForEntries(Array.from(removeEntryIds), ['ADMIN', 'USER']);
      saveDailySnapshot(
        store.farms,
        nextEntries.filter((e) => e.farmId === activeFarm.id),
        nextAnimals.filter((a) => a.farmId === activeFarm.id),
        Date.now(),
        store.shepherds ?? [],
      );
      setSavedSnapshots(listSavedSnapshots());

      const removedEntries = targetEntries.length - failedEntryIds.size;
      const removedAnimals = targetAnimals.length - failedAnimalIds.size;
      showToast(
        s.cutoffCleanupDoneMsg
          .replace('%d', String(removedEntries))
          .replace('%d', String(removedAnimals)),
      );
      return { removedEntries, removedAnimals };
    },
    [
      activeFarm.id,
      activeFarmOwnerId,
      clearAdminNotificationsForEntries,
      farmAnimals,
      farmEntries,
      firebaseUser,
      isAdmin,
      s.cutoffCleanupDoneMsg,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      store.shepherds,
      updateStore,
    ],
  );

  const restoreSafetyJson = useCallback(
    async (rawJson: string, mode: 'replace' | 'merge' = 'replace'): Promise<boolean> => {
      if (!isAdmin) return false;
      try {
        const {
          farms: restoredFarms,
          entries: restoredEntries,
          animals: restoredAnimals,
          shepherds: restoredShepherds,
        } = parseFullSafetyBackupJson(rawJson);
        if (restoredFarms.length === 0 && restoredEntries.length === 0 && restoredAnimals.length === 0) {
          throw new Error('Empty backup payload');
        }
        const parsedRawRoot = JSON.parse(rawJson) as Record<string, unknown>;
        const hasAnimalsField = Array.isArray(parsedRawRoot?.animals);
        const hasShepherdsField = Array.isArray(parsedRawRoot?.shepherds);

        const targetOwnerId =
          activeFarmOwnerId !== 'local_admin'
            ? activeFarmOwnerId
            : (firebaseUser?.uid ?? 'local_admin');
        const restoredFarmIds = new Set(restoredFarms.map((f) => f.id));
        const restoreNowMillis = Date.now();

        const farmMap = new Map(store.farms.map((f) => [f.id, f]));
        for (const rf of restoredFarms) {
          const existing = farmMap.get(rf.id);
          if (mode === 'replace' || !existing || rf.updatedAtMillis >= existing.updatedAtMillis) {
            farmMap.set(rf.id, {
              ...rf,
              ownerId: targetOwnerId,
              adminEmail: rf.adminEmail || existing?.adminEmail || currentUserEmail,
              caretakerEmails:
                rf.caretakerEmails.length > 0
                  ? rf.caretakerEmails
                  : (existing?.caretakerEmails ?? []),
              googleSheetWebhookUrl:
                rf.googleSheetWebhookUrl ?? existing?.googleSheetWebhookUrl ?? '',
              updatedAtMillis:
                mode === 'replace'
                  ? Math.max(rf.updatedAtMillis, restoreNowMillis)
                  : rf.updatedAtMillis,
            });
          }
        }
        const nextFarms = Array.from(farmMap.values());

        let nextEntries: LedgerEntry[];
        let staleEntryRefs: { id: string; farmId: string }[] = [];
        if (mode === 'replace') {
          const restoredEntryIdSet = new Set(restoredEntries.map((e) => e.id));
          staleEntryRefs = store.entries
            .filter((e) => restoredFarmIds.has(e.farmId) && !restoredEntryIdSet.has(e.id))
            .map((e) => ({ id: e.id, farmId: e.farmId }));
          const unrelatedEntries = store.entries.filter((e) => !restoredFarmIds.has(e.farmId));
          nextEntries = [
            ...unrelatedEntries,
            ...restoredEntries.map((re) => ({
              ...re,
              createdByUid: re.createdByUid ?? '',
              adminNote: re.adminNote ?? '',
              userReply: re.userReply ?? '',
              allowedEmails: re.allowedEmails ?? [],
            })),
          ].sort((a, b) => b.entryDateMillis - a.entryDateMillis);
        } else {
          const entryMap = new Map(store.entries.map((e) => [e.id, e]));
          for (const re of restoredEntries) {
            const existing = entryMap.get(re.id);
            if (!existing || re.updatedAtMillis >= existing.updatedAtMillis) {
              entryMap.set(re.id, {
                ...re,
                createdByUid: re.createdByUid ?? '',
                adminNote: re.adminNote ?? '',
                userReply: re.userReply ?? '',
                allowedEmails: re.allowedEmails ?? [],
              });
            }
          }
          nextEntries = Array.from(entryMap.values()).sort(
            (a, b) => b.entryDateMillis - a.entryDateMillis,
          );
        }

        const existingAnimals = store.animals ?? [];
        let nextAnimals: AnimalRecord[] = existingAnimals;
        let staleAnimalRefs: { id: string; farmId: string }[] = [];
        const shouldReplaceAnimals = restoredAnimals.length > 0 || (mode === 'replace' && hasAnimalsField);
        if (shouldReplaceAnimals) {
          if (mode === 'replace') {
            const restoredAnimalIdSet = new Set(restoredAnimals.map((a) => a.id));
            staleAnimalRefs = existingAnimals
              .filter((a) => restoredFarmIds.has(a.farmId) && !restoredAnimalIdSet.has(a.id))
              .map((a) => ({ id: a.id, farmId: a.farmId }));
            const unrelatedAnimals = existingAnimals.filter((a) => !restoredFarmIds.has(a.farmId));
            nextAnimals = [...unrelatedAnimals, ...restoredAnimals].sort(
              (a, b) =>
                b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
            );
          } else {
            const animalMap = new Map(existingAnimals.map((a) => [a.id, a]));
            for (const ra of restoredAnimals) {
              const existing = animalMap.get(ra.id);
              if (!existing || ra.updatedAtMillis >= existing.updatedAtMillis) {
                animalMap.set(ra.id, ra);
              }
            }
            nextAnimals = Array.from(animalMap.values()).sort(
              (a, b) =>
                b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
            );
          }
        }

        const existingShepherds = store.shepherds ?? [];
        let nextShepherds: ShepherdProfile[] = existingShepherds;
        let staleShepherdRefs: { id: string; farmId: string }[] = [];
        const shouldReplaceShepherds =
          restoredShepherds.length > 0 || (mode === 'replace' && hasShepherdsField);
        if (shouldReplaceShepherds) {
          if (mode === 'replace') {
            const restoredShepherdIdSet = new Set(restoredShepherds.map((sh) => sh.id));
            staleShepherdRefs = existingShepherds
              .filter((sh) => restoredFarmIds.has(sh.farmId) && !restoredShepherdIdSet.has(sh.id))
              .map((sh) => ({ id: sh.id, farmId: sh.farmId }));
            const unrelatedShepherds = existingShepherds.filter(
              (sh) => !restoredFarmIds.has(sh.farmId),
            );
            nextShepherds = [...unrelatedShepherds, ...restoredShepherds].sort(
              (a, b) => a.createdAtMillis - b.createdAtMillis,
            );
          } else {
            const shepherdMap = new Map(existingShepherds.map((sh) => [sh.id, sh]));
            for (const rs of restoredShepherds) {
              const existing = shepherdMap.get(rs.id);
              if (!existing || rs.updatedAtMillis >= existing.updatedAtMillis) {
                shepherdMap.set(rs.id, rs);
              }
            }
            nextShepherds = Array.from(shepherdMap.values()).sort(
              (a, b) => a.createdAtMillis - b.createdAtMillis,
            );
          }
        }

        dirtyEntryIdsRef.current.clear();
        dirtyAnimalIdsRef.current.clear();
        dirtyShepherdIdsRef.current.clear();

        updateStore((prev) => ({
          ...prev,
          farms: nextFarms,
          entries: nextEntries,
          animals: nextAnimals,
          shepherds: nextShepherds,
          pendingUploadEntryIds: [],
          pendingUploadAnimalIds: [],
          pendingUploadShepherdIds: [],
          deletedEntryIds: [],
          deletedAnimalIds: [],
          deletedShepherdIds: [],
        }));

        if (restoredFarms[0]) {
          updatePrefs((p) => ({ ...p, selectedFarmId: restoredFarms[0].id }));
        }

        if (
          firebaseUser &&
          firebaseUser.emailVerified &&
          auth.currentUser?.uid === firebaseUser.uid &&
          auth.currentUser?.emailVerified &&
          targetOwnerId !== 'local_admin'
        ) {
          const allPurgedEntryIds = new Set<string>(staleEntryRefs.map((sItem) => sItem.id));
          if (mode === 'replace') {
            for (const farmIdToPurge of restoredFarmIds) {
              const keepEntryIds = new Set(
                restoredEntries.filter((e) => e.farmId === farmIdToPurge).map((e) => e.id),
              );
              const keepAnimalIds = shouldReplaceAnimals
                ? new Set(
                    restoredAnimals.filter((a) => a.farmId === farmIdToPurge).map((a) => a.id),
                  )
                : undefined;
              const keepShepherdIds = shouldReplaceShepherds
                ? new Set(
                    restoredShepherds.filter((sh) => sh.farmId === farmIdToPurge).map((sh) => sh.id),
                  )
                : undefined;
              const serverPurgedIds = await purgeStaleFarmDocsRemote(
                targetOwnerId,
                farmIdToPurge,
                keepEntryIds,
                keepAnimalIds,
                keepShepherdIds,
              );
              for (const purgedId of serverPurgedIds) {
                allPurgedEntryIds.add(purgedId);
              }
            }
          }
          for (const stale of staleEntryRefs) {
            if (mode === 'replace') continue;
            try {
              await deleteEntryRemote(targetOwnerId, stale.farmId, stale.id);
            } catch (err) {
              console.warn('Cloud clean replace entry delete warning:', err);
            }
          }
          for (const stale of staleAnimalRefs) {
            if (mode === 'replace') continue;
            try {
              await deleteAnimalRemote(targetOwnerId, stale.farmId, stale.id);
            } catch (err) {
              console.warn('Cloud clean replace animal delete warning:', err);
            }
          }
          for (const stale of staleShepherdRefs) {
            if (mode === 'replace') continue;
            try {
              await deleteShepherdRemote(targetOwnerId, stale.farmId, stale.id);
            } catch (err) {
              console.warn('Cloud clean replace shepherd delete warning:', err);
            }
          }
          if (allPurgedEntryIds.size > 0) {
            await clearAdminNotificationsForEntries(Array.from(allPurgedEntryIds), ['ADMIN', 'USER']);
          }
          for (const f of restoredFarms) {
            const farmObj = farmMap.get(f.id) ?? f;
            try {
              await saveFarmRemote(targetOwnerId, farmObj);
            } catch (err) {
              console.warn('Cloud restore farm warning:', err);
            }
          }
          for (const e of restoredEntries) {
            const targetFarm = nextFarms.find((f) => f.id === e.farmId);
            const mergedAllowed = Array.from(
              new Set([...(e.allowedEmails ?? []), ...(targetFarm?.caretakerEmails ?? [])]),
            ).slice(0, 10);
            try {
              await saveEntryRemote(targetOwnerId, {
                ...e,
                createdByUid: e.createdByUid || firebaseUser.uid,
                adminNote: e.adminNote ?? '',
                userReply: e.userReply ?? '',
                allowedEmails: mergedAllowed,
              });
            } catch (err) {
              console.warn('Cloud restore entry warning:', err);
            }
          }
          for (const a of restoredAnimals) {
            const targetFarm = nextFarms.find((f) => f.id === a.farmId);
            const mergedAllowed = Array.from(
              new Set([...(a.allowedEmails ?? []), ...(targetFarm?.caretakerEmails ?? [])]),
            ).slice(0, 10);
            try {
              await saveAnimalRemote(targetOwnerId, {
                ...a,
                createdByUid: a.createdByUid || firebaseUser.uid,
                allowedEmails: mergedAllowed,
              });
            } catch (err) {
              console.warn('Cloud restore animal warning:', err);
            }
          }
          for (const sh of restoredShepherds) {
            const targetFarm = nextFarms.find((f) => f.id === sh.farmId);
            const mergedAllowed = Array.from(
              new Set([...(sh.allowedEmails ?? []), ...(targetFarm?.caretakerEmails ?? [])]),
            ).slice(0, 10);
            try {
              await saveShepherdRemote(targetOwnerId, {
                ...sh,
                createdByUid: sh.createdByUid || firebaseUser.uid,
                allowedEmails: mergedAllowed,
              });
            } catch (err) {
              console.warn('Cloud restore shepherd warning:', err);
            }
          }
        }

        const primaryRestoredFarmId = restoredFarms[0]?.id ?? activeFarm.id;
        saveDailySnapshot(
          nextFarms,
          nextEntries.filter((e) => e.farmId === primaryRestoredFarmId),
          nextAnimals.filter((a) => a.farmId === primaryRestoredFarmId),
          Date.now(),
          nextShepherds.filter((sh) => sh.farmId === primaryRestoredFarmId),
        );
        setSavedSnapshots(listSavedSnapshots());

        showToast(
          s.restoreSuccessMsg
            .replace('%d', String(restoredFarms.length))
            .replace('%d', String(restoredEntries.length)),
        );
        return true;
      } catch {
        showToast(s.restoreFailedMsg);
        return false;
      }
    },
    [
      activeFarm.id,
      activeFarmOwnerId,
      clearAdminNotificationsForEntries,
      currentUserEmail,
      firebaseUser,
      isAdmin,
      s.restoreFailedMsg,
      s.restoreSuccessMsg,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      store.shepherds,
      updatePrefs,
      updateStore,
    ],
  );

  const runUpdateCheck = useCallback(async () => {
    const upd = await checkAppUpdate(prefs.updateSourceUrl);
    if (upd) {
      setAvailableUpdate(upd);
    } else {
      showToast(s.noUpdateAvailableMsg);
    }
  }, [prefs.updateSourceUrl, s.noUpdateAvailableMsg, showToast]);

  const dismissUpdate = useCallback(() => {
    setAvailableUpdate(null);
  }, []);

  const buildSheepCountReportText = useCallback((rec: SheepCountRecord): string => {
    const diff = rec.variance > 0 ? `+${rec.variance}` : String(rec.variance);
    return [
      'FlockLedger - Sheep Count Record',
      '================================',
      `Farm: ${rec.farmName}`,
      `Date & Time: ${new Date(rec.timestampMillis).toLocaleString()}`,
      `Counted Sheep: ${rec.countedSheep}`,
      `Book Flock Count: ${rec.expectedFlock}`,
      `Difference (Counted - Book): ${diff}`,
      `Photo Markers Dropped: ${rec.markers.length}`,
      `Photo Attached: ${rec.photoDataUrl ? 'YES' : 'NO'}`,
      `Note: ${rec.note || '-'}`,
    ].join('\n');
  }, []);

  const downloadSheepCountText = useCallback(
    (record: SheepCountRecord) => {
      const content = buildSheepCountReportText(record);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = record.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    [buildSheepCountReportText],
  );

  const saveSheepCountRecord = useCallback(
    (params: {
      countedSheep: number;
      note: string;
      photoDataUrl: string | null;
      markers: SheepMarker[];
    }): SheepCountRecord => {
      const now = Date.now();
      const d = new Date(now);
      const pad = (n: number) => String(n).padStart(2, '0');
      const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}`;
      const record: SheepCountRecord = {
        id: makeCleanId('cnt'),
        farmId: activeFarm.id,
        farmName: activeFarm.name,
        countedSheep: params.countedSheep,
        expectedFlock: summary.currentFlockCount,
        variance: params.countedSheep - summary.currentFlockCount,
        note: params.note.trim(),
        photoDataUrl: params.photoDataUrl,
        markers: params.markers,
        timestampMillis: now,
        fileName: `flockledger-1_SheepCount_${stamp}.txt`,
      };
      const next = [record, ...sheepCounts].slice(0, 30);
      setSheepCounts(next);
      saveSheepCounts(next);
      downloadSheepCountText(record);
      showToast(s.counterSavedToast);
      return record;
    },
    [
      activeFarm.id,
      activeFarm.name,
      downloadSheepCountText,
      s.counterSavedToast,
      sheepCounts,
      showToast,
      summary.currentFlockCount,
    ],
  );

  const addFlockPhoto = useCallback(
    async (imageBase64: string, caption = '') => {
      const cleanBase64 = imageBase64.trim();
      if (!cleanBase64) return;
      const now = Date.now();
      const mergedAllowedEmails = Array.from(
        new Set([
          ...(activeFarm.caretakerEmails ?? []),
          ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
        ]),
      ).slice(0, 10);
      const userLabel =
        firebaseUser?.displayName?.trim() ||
        firebaseUser?.email?.split('@')[0] ||
        'Caretaker';
      const photo: FlockPhoto = {
        id: makeCleanId('fp'),
        farmId: activeFarm.id,
        imageBase64: cleanBase64.slice(0, 400000),
        caption: caption.trim().slice(0, 120),
        createdByName: isAdmin ? 'Admin' : userLabel.slice(0, 40),
        createdByUid: firebaseUser?.uid ?? '',
        allowedEmails: mergedAllowedEmails,
        createdAtMillis: now,
        updatedAtMillis: now,
      };
      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      setFlockPhotosState((prev) => {
        const next = [photo, ...prev];
        saveFlockPhotos(next);
        return next;
      });
      if (!isCloudOnline) {
        updateStore((prev) => ({
          ...prev,
          pendingUploadPhotoIds: Array.from(new Set([...(prev.pendingUploadPhotoIds ?? []), photo.id])),
        }));
      } else {
        try {
          await saveFlockPhotoRemote(activeFarmOwnerId, photo, { isNew: true });
          updateStore((prev) => ({
            ...prev,
            pendingUploadPhotoIds: (prev.pendingUploadPhotoIds ?? []).filter((id) => id !== photo.id),
          }));
        } catch (err) {
          console.warn('Cloud flock photo save warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadPhotoIds: Array.from(new Set([...(prev.pendingUploadPhotoIds ?? []), photo.id])),
          }));
        }
      }
      showToast(s.photoSavedMsg);
    },
    [
      activeFarm.caretakerEmails,
      activeFarm.id,
      activeFarmOwnerId,
      currentUserEmail,
      firebaseUser,
      isAdmin,
      s.photoSavedMsg,
      showToast,
      updateStore,
    ],
  );

  const deleteFlockPhoto = useCallback(
    async (photoId: string) => {
      if (!isAdmin) return;
      const target = flockPhotosState.find((p) => p.id === photoId);
      if (!target) return;
      setFlockPhotosState((prev) => {
        const next = prev.filter((p) => p.id !== photoId);
        saveFlockPhotos(next);
        return next;
      });
      if (firebaseUser && activeFarmOwnerId !== 'local_admin') {
        try {
          await deleteFlockPhotoRemote(activeFarmOwnerId, target.farmId, photoId);
        } catch (err) {
          console.warn('Cloud flock photo delete warning:', err);
        }
      }
      showToast(s.photoDeletedMsg);
    },
    [
      activeFarmOwnerId,
      firebaseUser,
      flockPhotosState,
      isAdmin,
      s.photoDeletedMsg,
      showToast,
    ],
  );

  const setDashboardHeroImage = useCallback(
    (imageBase64OrDataUrl: string | null) => {
      updatePrefs((p) => ({
        ...p,
        dashboardHeroImage: imageBase64OrDataUrl,
      }));
      showToast(imageBase64OrDataUrl ? s.dashboardBgSavedMsg : s.dashboardBgResetMsg);
    },
    [s.dashboardBgResetMsg, s.dashboardBgSavedMsg, showToast, updatePrefs],
  );

  const saveAnimal = useCallback(
    async (draft: AnimalDraft): Promise<boolean> => {
      const now = Date.now();
      const isEdit = Boolean(draft.id);
      if (isEdit && !isAdmin) return false;
      const existing = isEdit
        ? (store.animals ?? []).find((a) => a.id === draft.id)
        : undefined;
      const count = Math.max(1, Math.min(10000, Math.round(draft.count || 1)));
      const soldCount = Math.min(count, Math.max(0, existing?.soldCount ?? 0));
      const deadCount = Math.min(count - soldCount, Math.max(0, existing?.deadCount ?? 0));
      const remainingActive = Math.max(0, count - soldCount - deadCount);
      const nextStatus =
        remainingActive === 0
          ? soldCount >= deadCount && soldCount > 0
            ? 'SOLD'
            : 'DEAD'
          : 'ACTIVE';

      const userLabel =
        firebaseUser?.displayName?.trim() ||
        (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
        'User';
      const mergedAllowedEmails = Array.from(
        new Set([
          ...(activeFarm.caretakerEmails ?? []),
          ...(existing?.allowedEmails ?? []),
          ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
        ]),
      ).slice(0, 10);

      const defaultName =
        draft.stage === 'LAMB'
          ? draft.sex === 'MALE'
            ? s.maleLambsLabel
            : s.femaleLambsLabel
          : draft.sex === 'MALE'
            ? s.adultRamsLabel
            : s.adultEwesLabel;

      const animal: AnimalRecord = {
        id: draft.id ?? makeCleanId('ani'),
        farmId: existing?.farmId ?? activeFarm.id,
        tagNumber: draft.tagNumber.trim().slice(0, 40),
        name: (draft.name.trim() || defaultName).slice(0, 80),
        sex: draft.sex,
        stage: draft.stage,
        origin: draft.origin,
        status: nextStatus,
        count,
        soldCount,
        deadCount,
        motherTag: draft.motherTag.trim().slice(0, 60),
        breedOrColor: draft.breedOrColor.trim().slice(0, 60),
        purchasePrice: Math.max(0, draft.purchasePrice || 0),
        salePrice: Math.max(0, existing?.salePrice ?? 0),
        eventDateMillis: draft.eventDateMillis || now,
        statusDateMillis: existing?.statusDateMillis ?? 0,
        promotedToAdultMillis:
          draft.stage === 'ADULT' && existing?.stage === 'LAMB'
            ? now
            : existing?.promotedToAdultMillis ?? 0,
        photoBase64: draft.photoBase64 ? draft.photoBase64.slice(0, 400000) : null,
        note: draft.note.trim().slice(0, 400),
        createdByName: existing?.createdByName ?? (isAdmin ? 'Admin' : userLabel.slice(0, 40)),
        createdByUid: existing?.createdByUid ?? (firebaseUser?.uid ?? ''),
        allowedEmails: mergedAllowedEmails,
        createdAtMillis: existing?.createdAtMillis ?? now,
        updatedAtMillis: now,
      };

      const nextAllAnimals = (
        isEdit
          ? (store.animals ?? []).map((a) => (a.id === animal.id ? animal : a))
          : [animal, ...(store.animals ?? [])]
      ).sort((a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis);

      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      dirtyAnimalIdsRef.current.add(animal.id);
      updateStore((prev) => {
        const list = prev.animals ?? [];
        const nextAnimals = isEdit
          ? list.map((a) => (a.id === animal.id ? animal : a))
          : [animal, ...list];
        return {
          ...prev,
          animals: nextAnimals.sort(
            (a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
          ),
          pendingUploadAnimalIds: isCloudOnline
            ? prev.pendingUploadAnimalIds ?? []
            : Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), animal.id])),
        };
      });
      captureSafetySnapshot(store.farms, store.entries, nextAllAnimals, animal.farmId);

      if (isCloudOnline) {
        try {
          await saveAnimalRemote(activeFarmOwnerId, animal, {
            isNew: !isEdit,
            isCaretakerAction: isEdit && !isAdmin,
          });
          dirtyAnimalIdsRef.current.delete(animal.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: (prev.pendingUploadAnimalIds ?? []).filter((id) => id !== animal.id),
          }));
        } catch (err) {
          console.warn('Cloud animal save warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), animal.id])),
          }));
          showToast(`${s.cloudSyncErrorPrefix} ${extractReadableError(err)}`);
        }
      }
      showToast(s.animalSavedMsg);
      return true;
    },
    [
      activeFarm.caretakerEmails,
      activeFarm.id,
      activeFarmOwnerId,
      captureSafetySnapshot,
      currentUserEmail,
      extractReadableError,
      firebaseUser,
      isAdmin,
      s.adultEwesLabel,
      s.adultRamsLabel,
      s.animalSavedMsg,
      s.cloudSyncErrorPrefix,
      s.femaleLambsLabel,
      s.maleLambsLabel,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      updateStore,
    ],
  );

  const promoteAnimalToAdult = useCallback(
    async (animalId: string) => {
      if (!isAdmin) return;
      const target = (store.animals ?? []).find((a) => a.id === animalId);
      if (!target || target.stage === 'ADULT') return;
      const now = Date.now();
      const updated: AnimalRecord = {
        ...target,
        stage: 'ADULT',
        promotedToAdultMillis: now,
        updatedAtMillis: now,
      };
      const nextAllAnimals = (store.animals ?? []).map((a) => (a.id === updated.id ? updated : a));
      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      dirtyAnimalIdsRef.current.add(updated.id);
      updateStore((prev) => ({
        ...prev,
        animals: (prev.animals ?? []).map((a) => (a.id === updated.id ? updated : a)),
        pendingUploadAnimalIds: isCloudOnline
          ? prev.pendingUploadAnimalIds ?? []
          : Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), updated.id])),
      }));
      captureSafetySnapshot(store.farms, store.entries, nextAllAnimals, updated.farmId);
      if (isCloudOnline) {
        try {
          await saveAnimalRemote(activeFarmOwnerId, updated, {
            isCaretakerAction: !isAdmin,
          });
          dirtyAnimalIdsRef.current.delete(updated.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: (prev.pendingUploadAnimalIds ?? []).filter((id) => id !== updated.id),
          }));
        } catch (err) {
          console.warn('Cloud animal promote warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), updated.id])),
          }));
        }
      }
      showToast(s.animalPromotedMsg);
    },
    [
      activeFarmOwnerId,
      captureSafetySnapshot,
      firebaseUser,
      isAdmin,
      s.animalPromotedMsg,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      updateStore,
    ],
  );

  const recordAnimalOutcome = useCallback(
    async (
      animalId: string,
      outcome: 'SOLD' | 'DEAD',
      qty: number,
      salePrice = 0,
      dateMillis = Date.now(),
    ) => {
      if (!isAdmin) return;
      const target = (store.animals ?? []).find((a) => a.id === animalId);
      if (!target) return;
      const active = Math.max(0, target.count - target.soldCount - target.deadCount);
      if (active <= 0) return;
      const appliedQty = Math.min(active, Math.max(1, Math.round(qty || 1)));
      const now = Date.now();
      const nextSold = outcome === 'SOLD' ? target.soldCount + appliedQty : target.soldCount;
      const nextDead = outcome === 'DEAD' ? target.deadCount + appliedQty : target.deadCount;
      const remaining = Math.max(0, target.count - nextSold - nextDead);
      const nextStatus =
        remaining > 0 ? 'ACTIVE' : outcome === 'SOLD' ? 'SOLD' : 'DEAD';

      const updated: AnimalRecord = {
        ...target,
        soldCount: nextSold,
        deadCount: nextDead,
        status: nextStatus,
        salePrice:
          outcome === 'SOLD'
            ? Math.max(0, (target.salePrice || 0) + Math.max(0, salePrice || 0))
            : target.salePrice,
        statusDateMillis: dateMillis || now,
        updatedAtMillis: now,
      };

      const nextAllAnimals = (store.animals ?? []).map((a) => (a.id === updated.id ? updated : a));
      const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      dirtyAnimalIdsRef.current.add(updated.id);
      updateStore((prev) => ({
        ...prev,
        animals: (prev.animals ?? []).map((a) => (a.id === updated.id ? updated : a)),
        pendingUploadAnimalIds: isCloudOnline
          ? prev.pendingUploadAnimalIds ?? []
          : Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), updated.id])),
      }));
      captureSafetySnapshot(store.farms, store.entries, nextAllAnimals, updated.farmId);
      if (isCloudOnline) {
        try {
          await saveAnimalRemote(activeFarmOwnerId, updated, {
            isCaretakerAction: !isAdmin,
          });
          dirtyAnimalIdsRef.current.delete(updated.id);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: (prev.pendingUploadAnimalIds ?? []).filter((id) => id !== updated.id),
          }));
        } catch (err) {
          console.warn('Cloud animal outcome warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), updated.id])),
          }));
        }
      }
      showToast(s.animalOutcomeSavedMsg);
    },
    [
      activeFarmOwnerId,
      captureSafetySnapshot,
      firebaseUser,
      isAdmin,
      s.animalOutcomeSavedMsg,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      updateStore,
    ],
  );

  const deleteAnimal = useCallback(
    async (animalId: string) => {
      if (!isAdmin) return;
      const target = (store.animals ?? []).find((a) => a.id === animalId);
      const targetFarmId = target?.farmId ?? activeFarm.id;
      captureSafetySnapshot(store.farms, store.entries, store.animals ?? [], targetFarmId);
      const isOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
      let cloudDeletedOk = !isOnline;
      dirtyAnimalIdsRef.current.delete(animalId);

      if (isOnline) {
        try {
          await deleteAnimalRemote(activeFarmOwnerId, targetFarmId, animalId);
          cloudDeletedOk = true;
        } catch (err) {
          console.warn('Cloud animal delete warning:', err);
          cloudDeletedOk = false;
        }
      }

      updateStore((prev) => {
        const existingDeleted = prev.deletedAnimalIds ?? [];
        const nextDeleted = cloudDeletedOk
          ? existingDeleted.filter((d) => d.id !== animalId)
          : existingDeleted.some((d) => d.id === animalId)
            ? existingDeleted
            : [...existingDeleted, { id: animalId, farmId: targetFarmId }];
        return {
          ...prev,
          animals: (prev.animals ?? []).filter((a) => a.id !== animalId),
          pendingUploadAnimalIds: (prev.pendingUploadAnimalIds ?? []).filter(
            (id) => id !== animalId,
          ),
          deletedAnimalIds: nextDeleted,
        };
      });
      showToast(s.animalDeletedMsg);
    },
    [
      activeFarm.id,
      activeFarmOwnerId,
      captureSafetySnapshot,
      firebaseUser,
      isAdmin,
      s.animalDeletedMsg,
      showToast,
      store.animals,
      store.entries,
      store.farms,
      updateStore,
    ],
  );

  const importLedgerTradeToAnimals = useCallback(async (): Promise<number> => {
    if (!isAdmin) return 0;
    const now = Date.now();
    const existingIds = new Set((store.animals ?? []).map((a) => a.id));
    const mergedAllowedEmails = Array.from(
      new Set([
        ...(activeFarm.caretakerEmails ?? []),
        ...(!isAdmin && currentUserEmail ? [currentUserEmail] : []),
      ]),
    ).slice(0, 10);
    const toAdd: AnimalRecord[] = [];

    if (activeFarm.initialFlockCount > 0) {
      const openingId = `imp_open_${activeFarm.id}`;
      if (!existingIds.has(openingId)) {
        toAdd.push({
          id: openingId,
          farmId: activeFarm.id,
          tagNumber: '',
          name: s.originOpeningLabel,
          sex: 'FEMALE',
          stage: 'ADULT',
          origin: 'OPENING',
          status: 'ACTIVE',
          count: Math.max(1, Math.round(activeFarm.initialFlockCount)),
          soldCount: 0,
          deadCount: 0,
          motherTag: '',
          breedOrColor: '',
          purchasePrice: 0,
          salePrice: 0,
          eventDateMillis: activeFarm.createdAtMillis || now,
          statusDateMillis: 0,
          promotedToAdultMillis: 0,
          photoBase64: null,
          note: activeFarm.name,
          createdByName: 'Admin',
          createdByUid: firebaseUser?.uid ?? '',
          allowedEmails: mergedAllowedEmails,
          createdAtMillis: now,
          updatedAtMillis: now,
        });
      }
    }

    for (const entry of farmEntries) {
      if (
        entry.approvalStatus !== ApprovalStatus.APPROVED ||
        entry.category !== EntryCategory.LIVESTOCK_BUY ||
        entry.livestockCount <= 0
      ) {
        continue;
      }
      const impId = `imp_${entry.id}`;
      if (existingIds.has(impId)) continue;
      toAdd.push({
        id: impId,
        farmId: activeFarm.id,
        tagNumber: '',
        name: entry.title || s.originBoughtLabel,
        sex: 'FEMALE',
        stage: 'ADULT',
        origin: 'BOUGHT',
        status: 'ACTIVE',
        count: Math.max(1, Math.round(entry.livestockCount)),
        soldCount: 0,
        deadCount: 0,
        motherTag: '',
        breedOrColor: '',
        purchasePrice: Math.max(0, entry.amount || 0),
        salePrice: 0,
        eventDateMillis: entry.entryDateMillis || now,
        statusDateMillis: 0,
        promotedToAdultMillis: 0,
        photoBase64: entry.receiptBase64 ?? null,
        note: entry.note ?? '',
        createdByName: entry.createdByName || 'Admin',
        createdByUid: entry.createdByUid || (firebaseUser?.uid ?? ''),
        allowedEmails: mergedAllowedEmails,
        createdAtMillis: now,
        updatedAtMillis: now,
      });
    }

    if (toAdd.length === 0) return 0;

    const isCloudOnline = Boolean(firebaseUser && activeFarmOwnerId !== 'local_admin');
    for (const item of toAdd) {
      dirtyAnimalIdsRef.current.add(item.id);
    }

    const nextAllAnimals = [...toAdd, ...(store.animals ?? [])].sort(
      (a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
    );

    updateStore((prev) => ({
      ...prev,
      animals: [...toAdd, ...(prev.animals ?? [])].sort(
        (a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis,
      ),
      pendingUploadAnimalIds: isCloudOnline
        ? prev.pendingUploadAnimalIds ?? []
        : Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), ...toAdd.map((i) => i.id)])),
    }));
    captureSafetySnapshot(store.farms, store.entries, nextAllAnimals, activeFarm.id);

    if (isCloudOnline) {
      for (const item of toAdd) {
        try {
          await saveAnimalRemote(activeFarmOwnerId, item, { isNew: true });
          dirtyAnimalIdsRef.current.delete(item.id);
        } catch (err) {
          console.warn('Cloud imported animal save warning:', err);
          updateStore((prev) => ({
            ...prev,
            pendingUploadAnimalIds: Array.from(new Set([...(prev.pendingUploadAnimalIds ?? []), item.id])),
          }));
        }
      }
    }

    showToast(s.importedAnimalsMsg.replace('%d', String(toAdd.length)));
    return toAdd.length;
  }, [
    activeFarm.caretakerEmails,
    activeFarm.createdAtMillis,
    activeFarm.id,
    activeFarm.initialFlockCount,
    activeFarm.name,
    activeFarmOwnerId,
    captureSafetySnapshot,
    currentUserEmail,
    farmEntries,
    firebaseUser,
    isAdmin,
    s.importedAnimalsMsg,
    s.originBoughtLabel,
    s.originOpeningLabel,
    showToast,
    store.animals,
    store.entries,
    store.farms,
    updateStore,
  ]);

  const farmStockItems = useMemo(
    () => (store.stockItems ?? []).filter((item) => item.farmId === activeFarm.id),
    [activeFarm.id, store.stockItems],
  );

  const saveStockItem = useCallback(
    async (draft: Partial<FarmStockItem> & {
      itemName: string;
      category: StockCategory;
      totalQuantity: number;
      unit?: string;
      unitCost?: number;
      note?: string;
    }): Promise<boolean> => {
      const now = Date.now();
      const isEdit = Boolean(draft.id);
      const existing = isEdit ? (store.stockItems ?? []).find((s) => s.id === draft.id) : undefined;
      const totalQty = Math.max(0, draft.totalQuantity);
      const usedQty = Math.min(totalQty, Math.max(0, draft.usedQuantity ?? existing?.usedQuantity ?? 0));
      const soldQty = Math.min(totalQty - usedQty, Math.max(0, draft.soldQuantity ?? existing?.soldQuantity ?? 0));
      const unitCost = Math.max(0, draft.unitCost ?? existing?.unitCost ?? 0);
      const unitSalePrice = Math.max(0, draft.unitSalePrice ?? existing?.unitSalePrice ?? 0);

      const userLabel =
        firebaseUser?.displayName?.trim() ||
        (firebaseUser?.email ? firebaseUser.email.split('@')[0] : '') ||
        'User';

      const stockItem: FarmStockItem = {
        id: draft.id ?? makeCleanId('stk'),
        farmId: existing?.farmId ?? activeFarm.id,
        itemName: draft.itemName.trim().slice(0, 80),
        category: draft.category,
        unit: (draft.unit || existing?.unit || 'ٻوري').trim().slice(0, 30),
        totalQuantity: totalQty,
        usedQuantity: usedQty,
        soldQuantity: soldQty,
        unitCost,
        totalCost: totalQty * unitCost,
        unitSalePrice,
        totalSaleRevenue: existing?.totalSaleRevenue ?? (soldQty * unitSalePrice),
        note: (draft.note ?? existing?.note ?? '').trim().slice(0, 400),
        createdByName: existing?.createdByName ?? (isAdmin ? 'Admin' : userLabel.slice(0, 40)),
        createdByUid: existing?.createdByUid ?? (firebaseUser?.uid ?? ''),
        createdAtMillis: existing?.createdAtMillis ?? now,
        updatedAtMillis: now,
      };

      updateStore((prev) => {
        const list = prev.stockItems ?? [];
        const nextList = isEdit
          ? list.map((item) => (item.id === stockItem.id ? stockItem : item))
          : [stockItem, ...list];
        return {
          ...prev,
          stockItems: nextList,
        };
      });

      showToast(isEdit ? 'اسٽاڪ رڪارڊ اپڊيٽ ٿي ويو' : 'نئون اسٽاڪ محفوظ ٿي ويو');
      return true;
    },
    [activeFarm.id, firebaseUser, isAdmin, showToast, store.stockItems, updateStore],
  );

  const recordStockSale = useCallback(
    async (draft: StockSaleDraft): Promise<boolean> => {
      const target = (store.stockItems ?? []).find((item) => item.id === draft.stockItemId);
      if (!target) {
        showToast('اسٽاڪ ائيٽم نه مليو');
        return false;
      }
      const leftover = Math.max(0, target.totalQuantity - target.usedQuantity - target.soldQuantity);
      if (draft.quantityToSell <= 0 || draft.quantityToSell > leftover) {
        showToast('وڪرو جو مقدار بچيل اسٽاڪ کان وڌيڪ نٿو ٿي سگھي');
        return false;
      }

      const saleRevenue = draft.quantityToSell * draft.unitSalePrice;
      const nextSoldQty = target.soldQuantity + draft.quantityToSell;
      const nextRevenue = target.totalSaleRevenue + saleRevenue;

      const updatedStock: FarmStockItem = {
        ...target,
        soldQuantity: nextSoldQty,
        unitSalePrice: draft.unitSalePrice,
        totalSaleRevenue: nextRevenue,
        updatedAtMillis: Date.now(),
      };

      updateStore((prev) => ({
        ...prev,
        stockItems: (prev.stockItems ?? []).map((item) => (item.id === updatedStock.id ? updatedStock : item)),
      }));

      const isLivestock = target.category === 'LIVESTOCK';
      await saveEntry({
        category: isLivestock ? EntryCategory.LIVESTOCK_SELL : EntryCategory.OTHER_INCOME,
        subCategory: isLivestock ? '' : 'STOCK_SALE',
        amount: saleRevenue,
        livestockCount: isLivestock ? draft.quantityToSell : 0,
        shepherdName: '',
        title: `${s.stockSaleAction}: ${target.itemName} (${draft.quantityToSell} ${target.unit})`,
        note: `${draft.buyerName ? `خريدار: ${draft.buyerName} · ` : ''}${draft.note || ''}`.trim(),
        receiptBase64: null,
        paymentMethod: draft.paymentMethod,
        entryDateMillis: draft.dateMillis || Date.now(),
      });

      showToast(`اسٽاڪ وڪرو ڪاميابي سان محفوظ ٿيو ۽ روڪ رقم (+${formatPKR(saleRevenue, s.currencyPrefix)}) کاتي ۾ داخل ٿي وئي`);
      return true;
    },
    [s.currencyPrefix, s.stockSaleAction, saveEntry, showToast, store.stockItems, updateStore],
  );

  const recordStockUsage = useCallback(
    async (stockItemId: string, usedQty: number, note?: string): Promise<boolean> => {
      const target = (store.stockItems ?? []).find((item) => item.id === stockItemId);
      if (!target) return false;
      const leftover = Math.max(0, target.totalQuantity - target.usedQuantity - target.soldQuantity);
      if (usedQty <= 0 || usedQty > leftover) {
        showToast('استعمال ٿيل مقدار بچيل اسٽاڪ کان وڌيڪ نٿو ٿي سگھي');
        return false;
      }
      const updatedStock: FarmStockItem = {
        ...target,
        usedQuantity: target.usedQuantity + usedQty,
        note: note ? `${target.note ? `${target.note} | ` : ''}${note}` : target.note,
        updatedAtMillis: Date.now(),
      };
      updateStore((prev) => ({
        ...prev,
        stockItems: (prev.stockItems ?? []).map((item) => (item.id === updatedStock.id ? updatedStock : item)),
      }));
      showToast('اسٽاڪ جو استعمال ڪاميابي سان درج ٿيو');
      return true;
    },
    [showToast, store.stockItems, updateStore],
  );

  const recordStockExchange = useCallback(
    async (draft: StockExchangeDraft): Promise<boolean> => {
      const now = Date.now();
      const saleRevenue = draft.sellQuantity * draft.sellUnitSalePrice;
      const buyCost = draft.buyTotalCost;
      const netSurplus = saleRevenue - buyCost;

      // 1. If selling from an existing stock item, update it
      if (draft.stockItemId) {
        const existing = (store.stockItems ?? []).find((i) => i.id === draft.stockItemId);
        if (existing) {
          const updatedStock: FarmStockItem = {
            ...existing,
            soldQuantity: existing.soldQuantity + draft.sellQuantity,
            unitSalePrice: draft.sellUnitSalePrice,
            totalSaleRevenue: existing.totalSaleRevenue + saleRevenue,
            updatedAtMillis: now,
          };
          updateStore((prev) => ({
            ...prev,
            stockItems: (prev.stockItems ?? []).map((i) => (i.id === updatedStock.id ? updatedStock : i)),
          }));
        }
      }

      // 2. Log sale in ledger
      const isLivestockSale = draft.sellCategory === 'LIVESTOCK';
      await saveEntry({
        category: isLivestockSale ? EntryCategory.LIVESTOCK_SELL : EntryCategory.OTHER_INCOME,
        subCategory: isLivestockSale ? '' : 'STOCK_SALE',
        amount: saleRevenue,
        livestockCount: isLivestockSale ? draft.sellQuantity : 0,
        shepherdName: '',
        title: `${s.stockSaleAction}: ${draft.sellItemName} (${draft.sellQuantity})`,
        note: `اسٽاڪ مان وڪرو ڪري ٻيو ائيٽم (${draft.buyItemName}) ورتو. ${draft.note || ''}`.trim(),
        receiptBase64: null,
        paymentMethod: draft.buyPaymentMethod,
        entryDateMillis: draft.dateMillis || now,
      });

      // 3. Log buy in ledger
      const isLivestockBuy = draft.buyCategory === 'LIVESTOCK';
      let expenseSub: ExpenseSubCategory = ExpenseSubCategory.OTHER;
      if (draft.buyCategory === 'FEED') expenseSub = ExpenseSubCategory.FEED;
      else if (draft.buyCategory === 'MEDICINE') expenseSub = ExpenseSubCategory.TREATMENT;

      await saveEntry({
        category: isLivestockBuy ? EntryCategory.LIVESTOCK_BUY : EntryCategory.EXPENSE,
        subCategory: isLivestockBuy ? '' : expenseSub,
        amount: buyCost,
        livestockCount: isLivestockBuy ? draft.buyQuantity : 0,
        shepherdName: '',
        title: `${s.stockExchangeAction}: ${draft.buyItemName} (${draft.buyQuantity})`,
        note: `اسٽاڪ وڪرو (${draft.sellItemName}) جي رقم مان نئون ائيٽم خريد ڪيو. ${draft.note || ''}`.trim(),
        receiptBase64: null,
        paymentMethod: draft.buyPaymentMethod,
        entryDateMillis: draft.dateMillis || now,
      });

      // 4. Create new stock item for the purchased replacement item
      const unitCost = draft.buyQuantity > 0 ? Math.round(buyCost / draft.buyQuantity) : 0;
      const newStockItem: FarmStockItem = {
        id: makeCleanId('stk'),
        farmId: activeFarm.id,
        itemName: draft.buyItemName.trim(),
        category: draft.buyCategory,
        unit: 'ٻوري',
        totalQuantity: draft.buyQuantity,
        usedQuantity: 0,
        soldQuantity: 0,
        unitCost,
        totalCost: buyCost,
        unitSalePrice: 0,
        totalSaleRevenue: 0,
        note: `بدلي/نئون اسٽاڪ: ${draft.sellItemName} جي رقم مان خريد ڪيل. ${draft.note || ''}`.trim(),
        createdAtMillis: now,
        updatedAtMillis: now,
      };

      updateStore((prev) => ({
        ...prev,
        stockItems: [newStockItem, ...(prev.stockItems ?? [])],
      }));

      const msg =
        netSurplus >= 0
          ? `اسٽاڪ بدلي ڪامياب! وڪري مان بچيل واڌو رقم (+${formatPKR(netSurplus, s.currencyPrefix)}) کاتي ۾ جمع ۽ نئون ائيٽم (${draft.buyItemName}) شامل ٿي ويو.`
          : `اسٽاڪ بدلي ڪامياب! نئين ائيٽم تي اضافي رقم (-${formatPKR(Math.abs(netSurplus), s.currencyPrefix)}) خرچ ٿي ۽ اسٽاڪ ۾ داخل ٿي ويو.`;
      showToast(msg);
      return true;
    },
    [activeFarm.id, s.currencyPrefix, s.stockExchangeAction, s.stockSaleAction, saveEntry, showToast, store.stockItems, updateStore],
  );

  const deleteStockItem = useCallback(
    async (stockItemId: string): Promise<boolean> => {
      updateStore((prev) => ({
        ...prev,
        stockItems: (prev.stockItems ?? []).filter((item) => item.id !== stockItemId),
      }));
      showToast('اسٽاڪ ڪاميابي سان ختم ڪيو ويو');
      return true;
    },
    [showToast, updateStore],
  );

  const value: FlockContextValue = {
    authReady,
    firebaseUser,
    offlineSessionActive,
    isSigningIn,
    isSyncing,
    authError,
    cloudSyncError,
    androidSha1Hint,
    unauthorizedDomainHint,
    prefs,
    s,
    isRtl,
    hasPinsConfigured,
    unlockedRole,
    mustChangeUserPin,
    needsUserPinCreation,
    isConfirmedAdminAccount,
    isAdmin,
    canSwitchBothSides,
    isInvitedUserOnly,
    isWaitingForAdminInvite,
    canUnlockAdmin,
    isUserActive,
    pendingUploadCount,
    lastSyncedAtMillis,
    activeFarmOwnerId,
    activeRoute,
    setActiveRoute,
    farms: store.farms,
    activeFarm,
    entries: farmEntries,
    allEntries: store.entries,
    comments: farmComments,
    notifications: roleNotifications,
    unreadNotificationCount,
    flockPhotos: farmFlockPhotos,
    sheepCounts: farmSheepCounts,
    summary,
    monthlyBudgetStatus,
    toastMessage,
    clearToast,
    showToast,
    availableUpdate,
    dismissUpdate,
    signInWithGoogle,
    signInWithEmailPassword,
    signUpWithEmailPassword,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
    continueOffline,
    signOutGoogle,
    syncNow,
    toggleLanguage,
    toggleTheme,
    setupPins,
    unlockWithPin,
    lockWorkspace,
    switchViewSide,
    changePins,
    changeOwnUserPin,
    resetUserPin,
    selectFarm,
    updateFarm,
    createFarm,
    keepSingleFarmAndDeleteOthers,
    updateOpeningFlockCount,
    shepherds: farmShepherds,
    addShepherd,
    registerShepherd,
    updateShepherd,
    deleteShepherd,
    saveEntry,
    deleteEntry,
    approveEntry,
    approveAllPending,
    rejectEntry,
    askQuestionOnEntry,
    replyToQuestionEntry,
    markNotificationRead,
    markAllNotificationsRead,
    submitComment,
    resolveComment,
    deleteComment,
    saveBudgetCaps,
    saveBackupConfig,
    saveWebhookUrl,
    sendAllDataWebhookAction,
    triggerManualBackup,
    exportCsv,
    exportFilteredJson,
    exportSafetyJson,
    restoreSafetyJson,
    savedSnapshots,
    refreshSavedSnapshots,
    exportCutoffData,
    cleanupAfterCutoff,
    runUpdateCheck,
    saveSheepCountRecord,
    downloadSheepCountText,
    addFlockPhoto,
    deleteFlockPhoto,
    setDashboardHeroImage,
    animals: farmAnimals,
    animalSummary,
    saveAnimal,
    promoteAnimalToAdult,
    recordAnimalOutcome,
    deleteAnimal,
    importLedgerTradeToAnimals,
    stockItems: farmStockItems,
    saveStockItem,
    recordStockSale,
    recordStockUsage,
    recordStockExchange,
    deleteStockItem,
  };

  return <FlockContext.Provider value={value}>{children}</FlockContext.Provider>;
};

export function useFlock(): FlockContextValue {
  const ctx = useContext(FlockContext);
  if (!ctx) throw new Error('useFlock must be used inside FlockProvider');
  return ctx;
}
