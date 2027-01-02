import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  Query,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  Unsubscribe,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase/config';
import {
  AnimalOrigin,
  AnimalRecord,
  AnimalSex,
  AnimalStage,
  AnimalStatus,
  ApprovalStatus,
  BiometricVerificationMethod,
  CommentStatus,
  EntryCategory,
  Farm,
  FarmAccessLink,
  FarmNotification,
  FlockPhoto,
  LedgerEntry,
  NotificationRecipientRole,
  NotificationType,
  PaymentMethod,
  ReportComment,
  SheepCountRecord,
  ShepherdProfile,
  FarmStockItem,
} from '../types/farm';
import {
  parseApprovalStatus,
  parseEntryCategory,
  parsePaymentMethod,
} from '../utils/farmCalculations';

const LOCAL_DATA_KEY = 'flockledger_data_v1';
const LOCAL_COUNTS_KEY = 'flockledger_sheep_counts_v1';
const LOCAL_FLOCK_PHOTOS_KEY = 'flockledger_flock_photos_v1';

export const PRIMARY_ADMIN_EMAIL = 'alamnizamani@gmail.com';
export const DEFAULT_CARETAKER_EMAIL = 'abdullahnizamanitalhar@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = ['alamnizamani@gmail.com', 'flockledger1@gmail.com'];

export interface DeletedEntryRef {
  id: string;
  farmId: string;
}

export interface LocalStoreData {
  farms: Farm[];
  entries: LedgerEntry[];
  comments: ReportComment[];
  notifications: FarmNotification[];
  animals?: AnimalRecord[];
  shepherds?: ShepherdProfile[];
  stockItems?: FarmStockItem[];
  deletedEntryIds?: DeletedEntryRef[];
  deletedAnimalIds?: DeletedEntryRef[];
  deletedShepherdIds?: DeletedEntryRef[];
  deletedStockItemIds?: DeletedEntryRef[];
  pendingUploadEntryIds?: string[];
  pendingUploadCommentIds?: string[];
  pendingUploadAnimalIds?: string[];
  pendingUploadPhotoIds?: string[];
  pendingUploadShepherdIds?: string[];
  pendingUploadStockItemIds?: string[];
}

export function createDefaultFarm(ownerId = 'local_admin', adminEmail = ''): Farm {
  const now = Date.now();
  return {
    id: 'farm_default',
    ownerId,
    name: 'My Sheep Farm',
    shepherds: [],
    initialFlockCount: 0,
    adminEmail: adminEmail.trim().toLowerCase(),
    caretakerEmails: [DEFAULT_CARETAKER_EMAIL],
    userPinHash: '',
    userPinSalt: '',
    userPinResetAtMillis: 0,
    googleSheetWebhookUrl: '',
    caretakerActive: false,
    caretakerLastSeenMillis: 0,
    caretakerActiveEmail: '',
    createdAtMillis: now,
    updatedAtMillis: now,
  };
}

export function loadLocalStore(): LocalStoreData {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) {
      return {
        farms: [createDefaultFarm()],
        entries: [],
        comments: [],
        notifications: [],
        animals: [],
        shepherds: [],
        stockItems: [],
        deletedEntryIds: [],
        deletedAnimalIds: [],
        deletedShepherdIds: [],
        deletedStockItemIds: [],
        pendingUploadEntryIds: [],
        pendingUploadCommentIds: [],
        pendingUploadAnimalIds: [],
        pendingUploadPhotoIds: [],
        pendingUploadShepherdIds: [],
        pendingUploadStockItemIds: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const farms =
      Array.isArray(parsed.farms) && parsed.farms.length > 0
        ? parsed.farms.map((f) => ({
            ...createDefaultFarm(f.ownerId ?? 'local_admin', f.adminEmail ?? ''),
            ...f,
            caretakerEmails: Array.isArray(f.caretakerEmails) ? f.caretakerEmails : [],
          }))
        : [createDefaultFarm()];
    const entries = Array.isArray(parsed.entries)
      ? parsed.entries.map((e) => ({
          ...e,
          createdByUid: e.createdByUid ?? '',
          adminNote: e.adminNote ?? '',
          userReply: e.userReply ?? '',
          allowedEmails: Array.isArray(e.allowedEmails) ? e.allowedEmails : [],
        }))
      : [];
    const comments = Array.isArray(parsed.comments)
      ? parsed.comments.map((c) => ({
          ...c,
          allowedEmails: Array.isArray(c.allowedEmails) ? c.allowedEmails : [],
        }))
      : [];
    const notifications = Array.isArray(parsed.notifications) ? parsed.notifications : [];
    const animals = Array.isArray(parsed.animals)
      ? parsed.animals.map((a) => sanitizeAnimalRecord(a))
      : [];
    const shepherds = Array.isArray(parsed.shepherds)
      ? parsed.shepherds.map((sh) => sanitizeShepherdProfile(sh)).filter((sh) => Boolean(sh.name))
      : [];
    const deletedEntryIds = Array.isArray(parsed.deletedEntryIds)
      ? parsed.deletedEntryIds.filter(
          (x): x is DeletedEntryRef =>
            Boolean(x && typeof x.id === 'string' && typeof x.farmId === 'string'),
        )
      : [];
    const deletedAnimalIds = Array.isArray(parsed.deletedAnimalIds)
      ? parsed.deletedAnimalIds.filter(
          (x): x is DeletedEntryRef =>
            Boolean(x && typeof x.id === 'string' && typeof x.farmId === 'string'),
        )
      : [];
    const deletedShepherdIds = Array.isArray(parsed.deletedShepherdIds)
      ? parsed.deletedShepherdIds.filter(
          (x): x is DeletedEntryRef =>
            Boolean(x && typeof x.id === 'string' && typeof x.farmId === 'string'),
        )
      : [];
    const pendingUploadEntryIds = Array.isArray(parsed.pendingUploadEntryIds)
      ? parsed.pendingUploadEntryIds.filter((x): x is string => typeof x === 'string' && Boolean(x))
      : [];
    const pendingUploadCommentIds = Array.isArray(parsed.pendingUploadCommentIds)
      ? parsed.pendingUploadCommentIds.filter((x): x is string => typeof x === 'string' && Boolean(x))
      : [];
    const pendingUploadAnimalIds = Array.isArray(parsed.pendingUploadAnimalIds)
      ? parsed.pendingUploadAnimalIds.filter((x): x is string => typeof x === 'string' && Boolean(x))
      : [];
    const pendingUploadPhotoIds = Array.isArray(parsed.pendingUploadPhotoIds)
      ? parsed.pendingUploadPhotoIds.filter((x): x is string => typeof x === 'string' && Boolean(x))
      : [];
    const pendingUploadShepherdIds = Array.isArray(parsed.pendingUploadShepherdIds)
      ? parsed.pendingUploadShepherdIds.filter((x): x is string => typeof x === 'string' && Boolean(x))
      : [];
    const stockItems = Array.isArray(parsed.stockItems)
      ? parsed.stockItems.map((s) => sanitizeStockItem(s))
      : [];
    return {
      farms,
      entries,
      comments,
      notifications,
      animals,
      shepherds,
      stockItems,
      deletedEntryIds,
      deletedAnimalIds,
      deletedShepherdIds,
      pendingUploadEntryIds,
      pendingUploadCommentIds,
      pendingUploadAnimalIds,
      pendingUploadPhotoIds,
      pendingUploadShepherdIds,
    };
  } catch {
    return {
      farms: [createDefaultFarm()],
      entries: [],
      comments: [],
      notifications: [],
      animals: [],
      shepherds: [],
      stockItems: [],
      deletedEntryIds: [],
      deletedAnimalIds: [],
      deletedShepherdIds: [],
      pendingUploadEntryIds: [],
      pendingUploadCommentIds: [],
      pendingUploadAnimalIds: [],
      pendingUploadPhotoIds: [],
      pendingUploadShepherdIds: [],
    };
  }
}

export function sanitizeStockItem(raw: unknown): FarmStockItem {
  const r = (raw ?? {}) as Partial<FarmStockItem>;
  const now = Date.now();
  const totalQuantity = Math.max(0, Number(r.totalQuantity) || 0);
  const usedQuantity = Math.max(0, Number(r.usedQuantity) || 0);
  const soldQuantity = Math.max(0, Number(r.soldQuantity) || 0);
  const unitCost = Math.max(0, Number(r.unitCost) || 0);
  const totalCost = Number(r.totalCost) || (totalQuantity * unitCost);
  const unitSalePrice = Math.max(0, Number(r.unitSalePrice) || 0);
  const totalSaleRevenue = Number(r.totalSaleRevenue) || (soldQuantity * unitSalePrice);

  return {
    id: String(r.id || `stk_${now}_${Math.random().toString(36).slice(2, 7)}`),
    farmId: String(r.farmId || ''),
    itemName: String(r.itemName || '').trim().slice(0, 100),
    category: (r.category || 'FEED'),
    unit: String(r.unit || 'ٻوريون (Bags)').trim().slice(0, 40),
    totalQuantity,
    usedQuantity,
    soldQuantity,
    unitCost,
    totalCost,
    unitSalePrice,
    totalSaleRevenue,
    note: String(r.note || '').trim().slice(0, 400),
    createdAtMillis: Number(r.createdAtMillis) || now,
    updatedAtMillis: Number(r.updatedAtMillis) || now,
  };
}

export function saveLocalStore(data: LocalStoreData): void {
  const isOfflineOnly =
    data.farms.length > 0 && data.farms.every((f) => !f.ownerId || f.ownerId === 'local_admin');
  const pendingEntrySet = new Set(data.pendingUploadEntryIds ?? []);
  const pendingAnimalSet = new Set(data.pendingUploadAnimalIds ?? []);

  const compactData: LocalStoreData = {
    ...data,
    entries: data.entries.map((e) => {
      const keepReceipt = isOfflineOnly || pendingEntrySet.has(e.id);
      if (keepReceipt || (!e.receiptBase64 && !e.biometricPhotoBase64)) return e;
      return { ...e, receiptBase64: null, biometricPhotoBase64: null };
    }),
    animals: (data.animals ?? []).map((a) => {
      const keepPhoto = isOfflineOnly || pendingAnimalSet.has(a.id);
      if (keepPhoto || !a.photoBase64) return a;
      return { ...a, photoBase64: null };
    }),
  };

  try {
    localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(compactData));
  } catch (err) {
    // Fallback if offline receipts overflow browser 5MB quota: strip base64 blobs so records stay intact
    try {
      const emergencyCompact: LocalStoreData = {
        ...compactData,
        entries: compactData.entries.map((e) =>
          e.receiptBase64 || e.biometricPhotoBase64
            ? { ...e, receiptBase64: null, biometricPhotoBase64: null }
            : e,
        ),
        animals: (compactData.animals ?? []).map((a) =>
          a.photoBase64 ? { ...a, photoBase64: null } : a,
        ),
      };
      localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(emergencyCompact));
    } catch {
      console.error('Failed to save local store:', err);
    }
  }
}

export function loadSheepCounts(): SheepCountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_COUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSheepCounts(records: SheepCountRecord[]): void {
  try {
    localStorage.setItem(LOCAL_COUNTS_KEY, JSON.stringify(records));
  } catch (err) {
    console.error('Failed to save sheep count history:', err);
  }
}

export function loadFlockPhotos(): FlockPhoto[] {
  try {
    const raw = localStorage.getItem(LOCAL_FLOCK_PHOTOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FlockPhoto[]) : [];
  } catch {
    return [];
  }
}

export function saveFlockPhotos(photos: FlockPhoto[]): void {
  let list = [...photos].sort((a, b) => b.createdAtMillis - a.createdAtMillis).slice(0, 24);
  while (list.length >= 0) {
    try {
      localStorage.setItem(LOCAL_FLOCK_PHOTOS_KEY, JSON.stringify(list));
      return;
    } catch (err) {
      if (list.length === 0) {
        console.error('Failed to save flock photos:', err);
        return;
      }
      list = list.slice(0, list.length - 1);
    }
  }
}

function sanitizeEmails(emails: string[] | undefined, max = 10): string[] {
  if (!Array.isArray(emails)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of emails) {
    const clean = String(raw ?? '').trim().toLowerCase().slice(0, 200);
    if (clean && clean.includes('@') && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= max) break;
    }
  }
  return out;
}

function sanitizeFarm(farm: Farm): Farm {
  const cleanFeedCap =
    typeof farm.feedMonthlyBudget === 'number' && Number.isFinite(farm.feedMonthlyBudget)
      ? Math.min(100000000, Math.max(0, farm.feedMonthlyBudget))
      : undefined;
  const cleanMedCap =
    typeof farm.medVetMonthlyBudget === 'number' && Number.isFinite(farm.medVetMonthlyBudget)
      ? Math.min(100000000, Math.max(0, farm.medVetMonthlyBudget))
      : undefined;
  const cleanThreshold =
    typeof farm.budgetAlertThresholdPercent === 'number' &&
    Number.isFinite(farm.budgetAlertThresholdPercent) &&
    farm.budgetAlertThresholdPercent > 0
      ? Math.min(100, Math.max(1, Math.round(farm.budgetAlertThresholdPercent)))
      : undefined;
  return {
    ...farm,
    name: (farm.name.trim() || 'My Sheep Farm').slice(0, 80),
    shepherds: (farm.shepherds ?? [])
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 30),
    initialFlockCount: Math.min(100000, Math.max(0, Math.round(farm.initialFlockCount))),
    adminEmail: (farm.adminEmail ?? '').trim().toLowerCase().slice(0, 200),
    caretakerEmails: sanitizeEmails(farm.caretakerEmails, 10),
    userPinHash: (farm.userPinHash ?? '').trim().slice(0, 128),
    userPinSalt: (farm.userPinSalt ?? '').trim().slice(0, 128),
    userPinResetAtMillis: Math.max(0, Math.round(farm.userPinResetAtMillis ?? 0)),
    googleSheetWebhookUrl: (farm.googleSheetWebhookUrl ?? '').trim().slice(0, 500),
    caretakerActive: Boolean(farm.caretakerActive),
    caretakerLastSeenMillis: Math.max(0, Math.round(farm.caretakerLastSeenMillis ?? 0)),
    caretakerActiveEmail: (farm.caretakerActiveEmail ?? '').trim().toLowerCase().slice(0, 200),
    ...(cleanFeedCap !== undefined ? { feedMonthlyBudget: cleanFeedCap } : {}),
    ...(cleanMedCap !== undefined ? { medVetMonthlyBudget: cleanMedCap } : {}),
    ...(cleanThreshold !== undefined ? { budgetAlertThresholdPercent: cleanThreshold } : {}),
    createdAtMillis: Math.max(0, Math.round(farm.createdAtMillis)),
    updatedAtMillis: Math.max(0, Math.round(farm.updatedAtMillis)),
  };
}

function parseBiometricMethod(raw?: unknown): BiometricVerificationMethod {
  if (
    raw === 'ANDROID_BIOMETRIC' ||
    raw === 'WEBAUTHN_BIOMETRIC' ||
    raw === 'CAMERA_FACE' ||
    raw === 'THUMB_PHOTO'
  ) {
    return raw;
  }
  return 'NONE';
}

function sanitizeEntry(entry: LedgerEntry): LedgerEntry {
  return {
    ...entry,
    createdByName: (entry.createdByName ?? '').trim().slice(0, 40),
    createdByUid: (entry.createdByUid ?? '').trim().slice(0, 128),
    category: parseEntryCategory(entry.category),
    subCategory: (entry.subCategory ?? '').trim().slice(0, 40),
    amount: Math.min(100000000, Math.max(0, Number.isFinite(entry.amount) ? entry.amount : 0)),
    livestockCount: Math.min(100000, Math.max(0, Math.round(entry.livestockCount))),
    shepherdName: (entry.shepherdName ?? '').trim().slice(0, 80),
    title: (entry.title.trim() || 'Entry').slice(0, 120),
    note: (entry.note ?? '').trim().slice(0, 500),
    receiptBase64:
      entry.receiptBase64 && entry.receiptBase64.length <= 400000
        ? entry.receiptBase64
        : null,
    entryDateMillis: Math.max(0, Math.round(entry.entryDateMillis)),
    createdAtMillis: Math.max(0, Math.round(entry.createdAtMillis)),
    updatedAtMillis: Math.max(0, Math.round(entry.updatedAtMillis)),
    approvalStatus: parseApprovalStatus(entry.approvalStatus),
    adminNote: (entry.adminNote ?? '').trim().slice(0, 400),
    userReply: (entry.userReply ?? '').trim().slice(0, 400),
    paymentMethod: parsePaymentMethod(entry.paymentMethod),
    biometricMethod: parseBiometricMethod(entry.biometricMethod),
    biometricVerifiedAtMillis: Math.max(0, Math.round(entry.biometricVerifiedAtMillis ?? 0)),
    biometricProofNote: (entry.biometricProofNote ?? '').trim().slice(0, 200),
    biometricPhotoBase64:
      entry.biometricPhotoBase64 && entry.biometricPhotoBase64.length <= 180000
        ? entry.biometricPhotoBase64
        : null,
    allowedEmails: sanitizeEmails(entry.allowedEmails, 10),
  };
}

function sanitizeComment(comment: ReportComment): ReportComment {
  return {
    ...comment,
    entryId: comment.entryId ? comment.entryId.slice(0, 128) : null,
    entryTitleSnapshot: (comment.entryTitleSnapshot ?? '').trim().slice(0, 120),
    authorRole: (comment.authorRole.trim() || 'Caretaker').slice(0, 40),
    commentText: (comment.commentText.trim() || 'Note').slice(0, 600),
    status:
      comment.status === CommentStatus.RESOLVED ? CommentStatus.RESOLVED : CommentStatus.OPEN,
    adminResponse: (comment.adminResponse ?? '').trim().slice(0, 400),
    allowedEmails: sanitizeEmails(comment.allowedEmails, 10),
    createdAtMillis: Math.max(0, Math.round(comment.createdAtMillis)),
    updatedAtMillis: Math.max(0, Math.round(comment.updatedAtMillis)),
  };
}

function parseNotificationType(raw?: unknown): NotificationType {
  if (typeof raw === 'string' && Object.values(NotificationType).includes(raw as NotificationType)) {
    return raw as NotificationType;
  }
  return NotificationType.APPROVED;
}

function parseNotificationRole(raw?: unknown): NotificationRecipientRole {
  return raw === 'ADMIN' ? 'ADMIN' : 'USER';
}

function sanitizeNotification(n: FarmNotification): FarmNotification {
  return {
    ...n,
    entryId: (n.entryId ?? '').trim().slice(0, 128),
    entryTitle: (n.entryTitle ?? '').trim().slice(0, 120),
    entryAmount: Math.min(100000000, Math.max(0, Number.isFinite(n.entryAmount) ? n.entryAmount : 0)),
    type: parseNotificationType(n.type),
    message: (n.message ?? '').trim().slice(0, 400),
    recipientRole: parseNotificationRole(n.recipientRole),
    actorRole: parseNotificationRole(n.actorRole),
    isRead: Boolean(n.isRead),
    allowedEmails: sanitizeEmails(n.allowedEmails, 10),
    createdAtMillis: Math.max(0, Math.round(n.createdAtMillis)),
    updatedAtMillis: Math.max(0, Math.round(n.updatedAtMillis)),
  };
}

function sanitizeFlockPhoto(p: FlockPhoto): FlockPhoto {
  return {
    ...p,
    imageBase64: p.imageBase64.slice(0, 400000),
    caption: (p.caption ?? '').trim().slice(0, 120),
    createdByName: (p.createdByName ?? '').trim().slice(0, 40),
    createdByUid: (p.createdByUid ?? '').trim().slice(0, 128),
    allowedEmails: sanitizeEmails(p.allowedEmails, 10),
    createdAtMillis: Math.max(0, Math.round(p.createdAtMillis)),
    updatedAtMillis: Math.max(0, Math.round(p.updatedAtMillis)),
  };
}

function parseAnimalSex(raw?: unknown): AnimalSex {
  return raw === 'MALE' ? 'MALE' : 'FEMALE';
}

function parseAnimalStage(raw?: unknown): AnimalStage {
  return raw === 'LAMB' ? 'LAMB' : 'ADULT';
}

function parseAnimalOrigin(raw?: unknown): AnimalOrigin {
  if (raw === 'BOUGHT' || raw === 'BORN' || raw === 'OPENING') return raw;
  return 'BORN';
}

function parseAnimalStatus(raw?: unknown): AnimalStatus {
  if (raw === 'ACTIVE' || raw === 'SOLD' || raw === 'DEAD') return raw;
  return 'ACTIVE';
}

export function sanitizeAnimalRecord(a: AnimalRecord): AnimalRecord {
  const count = Math.min(100000, Math.max(1, Math.round(Number.isFinite(a.count) ? a.count : 1)));
  const soldCount = Math.min(count, Math.max(0, Math.round(Number.isFinite(a.soldCount) ? a.soldCount : 0)));
  const deadCount = Math.min(count - soldCount, Math.max(0, Math.round(Number.isFinite(a.deadCount) ? a.deadCount : 0)));
  const remaining = count - soldCount - deadCount;
  const computedStatus: AnimalStatus =
    remaining > 0 ? 'ACTIVE' : deadCount > soldCount ? 'DEAD' : 'SOLD';
  const rawStatus = parseAnimalStatus(a.status);
  const status = remaining === 0 ? computedStatus : rawStatus === 'ACTIVE' ? 'ACTIVE' : computedStatus;

  return {
    ...a,
    tagNumber: (a.tagNumber ?? '').trim().slice(0, 40),
    name: ((a.name ?? '').trim() || 'Animal').slice(0, 120),
    sex: parseAnimalSex(a.sex),
    stage: parseAnimalStage(a.stage),
    origin: parseAnimalOrigin(a.origin),
    status,
    count,
    soldCount,
    deadCount,
    motherTag: (a.motherTag ?? '').trim().slice(0, 80),
    breedOrColor: (a.breedOrColor ?? '').trim().slice(0, 80),
    purchasePrice: Math.min(100000000, Math.max(0, Number.isFinite(a.purchasePrice) ? a.purchasePrice : 0)),
    salePrice: Math.min(100000000, Math.max(0, Number.isFinite(a.salePrice) ? a.salePrice : 0)),
    eventDateMillis: Math.max(0, Math.round(a.eventDateMillis || Date.now())),
    statusDateMillis: Math.max(0, Math.round(a.statusDateMillis || 0)),
    promotedToAdultMillis: Math.max(0, Math.round(a.promotedToAdultMillis || 0)),
    photoBase64:
      a.photoBase64 && a.photoBase64.length <= 400000
        ? a.photoBase64
        : null,
    note: (a.note ?? '').trim().slice(0, 500),
    createdByName: (a.createdByName ?? '').trim().slice(0, 40),
    createdByUid: (a.createdByUid ?? '').trim().slice(0, 128),
    allowedEmails: sanitizeEmails(a.allowedEmails, 10),
    createdAtMillis: Math.max(0, Math.round(a.createdAtMillis || Date.now())),
    updatedAtMillis: Math.max(0, Math.round(a.updatedAtMillis || Date.now())),
  };
}

export function sanitizeShepherdProfile(s: ShepherdProfile): ShepherdProfile {
  return {
    ...s,
    name: (s.name ?? '').trim().slice(0, 80),
    cnic: (s.cnic ?? '').trim().slice(0, 30),
    phoneNumber: (s.phoneNumber ?? '').trim().slice(0, 30),
    fatherName: (s.fatherName ?? '').trim().slice(0, 80),
    fixedSalary: Math.min(100000000, Math.max(0, Number(s.fixedSalary) || 0)),
    createdByUid: (s.createdByUid ?? '').trim().slice(0, 128),
    allowedEmails: sanitizeEmails(s.allowedEmails, 10),
    createdAtMillis: Math.max(0, Math.round(s.createdAtMillis || Date.now())),
    updatedAtMillis: Math.max(0, Math.round(s.updatedAtMillis || Date.now())),
  };
}

function getVerifiedCaller(): { uid: string; email: string } | null {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  return {
    uid: user.uid,
    email: (user.email ?? '').trim().toLowerCase(),
  };
}

function isOfflineFirestoreError(err: unknown): boolean {
  const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
  const msg = String((err as { message?: unknown })?.message ?? err ?? '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('network-request-failed') ||
    msg.includes('offline')
  );
}

async function getDocsPreferServer<T = DocumentData>(q: Query<T>) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getDocs(q);
  }
  try {
    return await getDocsFromServer(q);
  } catch (err) {
    if (isOfflineFirestoreError(err)) {
      return getDocs(q);
    }
    throw err;
  }
}

function accessDocId(ownerId: string, farmId: string, email: string): string {
  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24);
  const safeFarm = farmId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 36);
  const safeEmail = email.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 64);
  return `${safeOwner}_${safeFarm}_${safeEmail}`.slice(0, 128);
}

export async function ensureUserProfile(): Promise<void> {
  const caller = getVerifiedCaller();
  const user = auth.currentUser;
  if (!caller || !user) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const cleanName = (user.displayName ?? '').slice(0, 120);
  const cleanEmail = (user.email ?? '').toLowerCase().slice(0, 200);
  try {
    const snap = await getDoc(ref);
    if (!getVerifiedCaller()) return;
    if (!snap.exists()) {
      await setDoc(ref, {
        userId: user.uid,
        displayName: cleanName,
        email: cleanEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data() ?? {};
      const needsCreatedAt = !('createdAt' in existingData);
      const needsProfilePatch =
        existingData.displayName !== cleanName || existingData.email !== cleanEmail;
      if (!needsCreatedAt && !needsProfilePatch) {
        return;
      }
      await updateDoc(ref, {
        displayName: cleanName,
        email: cleanEmail,
        ...(needsCreatedAt ? { createdAt: serverTimestamp() } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncFarmAccessLinks(ownerId: string, rawFarm: Farm): Promise<void> {
  const caller = getVerifiedCaller();
  if (!caller || !ownerId || ownerId === 'local_admin') return;
  const canManage = caller.uid === ownerId || BOOTSTRAPPED_ADMIN_EMAILS.includes(caller.email);
  if (!canManage) return;

  const farm = sanitizeFarm(rawFarm);
  const existingPath = 'farmAccess';
  const autoCoAdminEmails =
    (farm.adminEmail === PRIMARY_ADMIN_EMAIL || caller.email === PRIMARY_ADMIN_EMAIL) &&
    (caller.uid === ownerId || caller.email === PRIMARY_ADMIN_EMAIL)
      ? BOOTSTRAPPED_ADMIN_EMAILS.filter((e) => e !== PRIMARY_ADMIN_EMAIL)
      : [];
  const desiredEmails = new Set([...farm.caretakerEmails, ...autoCoAdminEmails]);

  try {
    const existingSnap = await getDocsPreferServer(
      query(collection(db, 'farmAccess'), where('ownerId', '==', ownerId)),
    );
    if (!getVerifiedCaller()) return;
    const existingForFarm = existingSnap.docs.filter((d) => d.data().farmId === farm.id);
    const keptByEmail = new Map<string, (typeof existingForFarm)[number]>();

    for (const d of existingForFarm) {
      const email = String(d.data().userEmail ?? '').trim().toLowerCase();
      if (!desiredEmails.has(email) || keptByEmail.has(email)) {
        if (!getVerifiedCaller()) return;
        await deleteDoc(d.ref);
      } else {
        keptByEmail.set(email, d);
      }
    }

    for (const email of desiredEmails) {
      if (!getVerifiedCaller()) return;
      const existingDoc = keptByEmail.get(email);
      if (!existingDoc) {
        const id = accessDocId(ownerId, farm.id, email);
        await setDoc(doc(db, 'farmAccess', id), {
          ownerId,
          farmId: farm.id,
          farmName: farm.name,
          adminEmail: farm.adminEmail,
          userEmail: email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = existingDoc.data();
        const needsUpdate =
          existingData.farmName !== farm.name ||
          existingData.adminEmail !== farm.adminEmail ||
          String(existingData.userEmail ?? '').trim().toLowerCase() !== email;
        if (needsUpdate) {
          await updateDoc(existingDoc.ref, {
            farmName: farm.name,
            adminEmail: farm.adminEmail,
            userEmail: email,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, existingPath);
  }
}

export async function fetchInvitedFarmLinks(userEmail: string): Promise<FarmAccessLink[]> {
  const caller = getVerifiedCaller();
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!caller || !cleanEmail) return [];
  const path = 'farmAccess';
  try {
    const snap = await getDocsPreferServer(
      query(collection(db, 'farmAccess'), where('userEmail', '==', cleanEmail)),
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          farmId: String(data.farmId ?? ''),
          farmName: String(data.farmName ?? 'Farm'),
          adminEmail: String(data.adminEmail ?? ''),
          userEmail: String(data.userEmail ?? cleanEmail),
        };
      })
      .sort((a, b) => {
        const aPrimary = a.adminEmail.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL ? 1 : 0;
        const bPrimary = b.adminEmail.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL ? 1 : 0;
        return bPrimary - aPrimary;
      });
  } catch (err) {
    if (!getVerifiedCaller()) return [];
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPrimaryAdminFarmLinks(): Promise<FarmAccessLink[]> {
  const caller = getVerifiedCaller();
  if (!caller) return [];
  try {
    const snap = await getDocsPreferServer(
      query(collection(db, 'farmAccess'), where('adminEmail', '==', PRIMARY_ADMIN_EMAIL)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? ''),
        farmId: String(data.farmId ?? ''),
        farmName: String(data.farmName ?? 'Farm'),
        adminEmail: String(data.adminEmail ?? ''),
        userEmail: String(data.userEmail ?? ''),
      };
    });
  } catch {
    return [];
  }
}

async function fetchCollectionGroupInvitedFarms(
  cleanEmail: string,
): Promise<Array<{ ownerId: string; farm: Farm }>> {
  const caller = getVerifiedCaller();
  if (!caller || !cleanEmail) return [];
  try {
    const snap = await getDocsPreferServer(
      query(collectionGroup(db, 'farms'), where('caretakerEmails', 'array-contains', cleanEmail)),
    );
    const out: Array<{ ownerId: string; farm: Farm }> = [];
    for (const d of snap.docs) {
      const ownerId = d.ref.parent.parent?.id ?? '';
      if (ownerId) {
        out.push({ ownerId, farm: docToFarm(d.id, ownerId, d.data()) });
      }
    }
    return out;
  } catch (err) {
    console.warn('Collection group farm fallback lookup skipped:', err);
    return [];
  }
}

export async function saveFarmRemote(ownerId: string, rawFarm: Farm): Promise<void> {
  const caller = getVerifiedCaller();
  if (!caller || !ownerId || ownerId === 'local_admin') return;
  const farm = sanitizeFarm(rawFarm);
  const path = `users/${ownerId}/farms/${farm.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', farm.id);
  try {
    const snap = await getDoc(ref);
    if (!getVerifiedCaller()) return;
    if (!snap.exists()) {
      await setDoc(ref, {
        name: farm.name,
        shepherds: farm.shepherds,
        initialFlockCount: farm.initialFlockCount,
        adminEmail: farm.adminEmail,
        caretakerEmails: farm.caretakerEmails,
        userPinHash: farm.userPinHash ?? '',
        userPinSalt: farm.userPinSalt ?? '',
        userPinResetAtMillis: farm.userPinResetAtMillis ?? 0,
        googleSheetWebhookUrl: farm.googleSheetWebhookUrl ?? '',
        ...(farm.feedMonthlyBudget !== undefined
          ? { feedMonthlyBudget: farm.feedMonthlyBudget }
          : {}),
        ...(farm.medVetMonthlyBudget !== undefined
          ? { medVetMonthlyBudget: farm.medVetMonthlyBudget }
          : {}),
        ...(farm.budgetAlertThresholdPercent !== undefined
          ? { budgetAlertThresholdPercent: farm.budgetAlertThresholdPercent }
          : {}),
        createdAtMillis: farm.createdAtMillis,
        updatedAtMillis: farm.updatedAtMillis,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        name: farm.name,
        shepherds: farm.shepherds,
        initialFlockCount: farm.initialFlockCount,
        adminEmail: farm.adminEmail || (typeof prevData.adminEmail === 'string' ? prevData.adminEmail : ''),
        caretakerEmails: farm.caretakerEmails,
        googleSheetWebhookUrl:
          farm.googleSheetWebhookUrl !== undefined
            ? farm.googleSheetWebhookUrl
            : typeof prevData.googleSheetWebhookUrl === 'string'
              ? prevData.googleSheetWebhookUrl
              : '',
        ...(farm.feedMonthlyBudget !== undefined
          ? { feedMonthlyBudget: farm.feedMonthlyBudget }
          : {}),
        ...(farm.medVetMonthlyBudget !== undefined
          ? { medVetMonthlyBudget: farm.medVetMonthlyBudget }
          : {}),
        ...(farm.budgetAlertThresholdPercent !== undefined
          ? { budgetAlertThresholdPercent: farm.budgetAlertThresholdPercent }
          : {}),
        ...(!('createdAtMillis' in prevData) ? { createdAtMillis: farm.createdAtMillis } : {}),
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAtMillis: farm.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    }
    const liveCaller = getVerifiedCaller();
    if (liveCaller && (liveCaller.uid === ownerId || BOOTSTRAPPED_ADMIN_EMAILS.includes(liveCaller.email))) {
      await syncFarmAccessLinks(ownerId, farm);
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteFarmRemote(ownerId: string, farmId: string): Promise<void> {
  const caller = getVerifiedCaller();
  if (!caller || !ownerId || ownerId === 'local_admin' || !farmId) return;
  const subcollections = [
    'entries',
    'comments',
    'notifications',
    'animals',
    'flockPhotos',
    'shepherds',
  ] as const;
  for (const sub of subcollections) {
    try {
      const snap = await getDocsPreferServer(
        query(collection(db, 'users', ownerId, 'farms', farmId, sub), limit(2000)),
      );
      const CHUNK_SIZE = 15;
      for (let i = 0; i < snap.docs.length; i += CHUNK_SIZE) {
        await Promise.all(
          snap.docs.slice(i, i + CHUNK_SIZE).map((d) => deleteDoc(d.ref)),
        );
      }
    } catch (err) {
      console.warn(`Could not delete remote ${sub} for farm ${farmId}:`, err);
    }
  }
  try {
    const accessSnap = await getDocsPreferServer(
      query(collection(db, 'farmAccess'), where('ownerId', '==', ownerId)),
    );
    await Promise.all(
      accessSnap.docs
        .filter((d) => d.data().farmId === farmId)
        .map((d) => deleteDoc(d.ref)),
    );
  } catch (err) {
    console.warn(`Could not delete farmAccess links for farm ${farmId}:`, err);
  }
  const path = `users/${ownerId}/farms/${farmId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveFarmUserPinRemote(
  ownerId: string,
  farmId: string,
  userPinHash: string,
  userPinSalt: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}`;
  const ref = doc(db, 'users', ownerId, 'farms', farmId);
  try {
    await updateDoc(ref, {
      userPinHash: userPinHash.trim().slice(0, 128),
      userPinSalt: userPinSalt.trim().slice(0, 128),
      updatedAtMillis: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function resetFarmUserPinRemote(
  ownerId: string,
  farmId: string,
): Promise<number> {
  const now = Date.now();
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return now;
  const path = `users/${ownerId}/farms/${farmId}`;
  const ref = doc(db, 'users', ownerId, 'farms', farmId);
  try {
    await updateDoc(ref, {
      userPinHash: '',
      userPinSalt: '',
      userPinResetAtMillis: now,
      updatedAtMillis: now,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!getVerifiedCaller()) return now;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
  return now;
}

export async function saveFarmPresenceRemote(
  ownerId: string,
  farmId: string,
  presence: {
    caretakerActive: boolean;
    caretakerLastSeenMillis: number;
    caretakerActiveEmail: string;
  },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}`;
  const ref = doc(db, 'users', ownerId, 'farms', farmId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists() || !getVerifiedCaller()) return;
    const prevData = snap.data() ?? {};
    const now = Math.max(0, Math.round(presence.caretakerLastSeenMillis || Date.now()));
    await updateDoc(ref, {
      caretakerActive: Boolean(presence.caretakerActive),
      caretakerLastSeenMillis: now,
      caretakerActiveEmail: (presence.caretakerActiveEmail ?? '').trim().toLowerCase().slice(0, 200),
      ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
      updatedAtMillis: now,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Presence update warning:', path, err);
  }
}

export async function saveEntryRemote(
  ownerId: string,
  rawEntry: LedgerEntry,
  options?: { isCaretakerAction?: boolean; isNew?: boolean },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const entry = sanitizeEntry(rawEntry);
  const path = `users/${ownerId}/farms/${entry.farmId}/entries/${entry.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', entry.farmId, 'entries', entry.id);
  const newPayload = {
    farmId: entry.farmId,
    createdByName: entry.createdByName,
    createdByUid: entry.createdByUid,
    category: entry.category,
    subCategory: entry.subCategory,
    amount: entry.amount,
    livestockCount: entry.livestockCount,
    shepherdName: entry.shepherdName,
    title: entry.title,
    note: entry.note,
    receiptBase64: entry.receiptBase64,
    entryDateMillis: entry.entryDateMillis,
    createdAtMillis: entry.createdAtMillis,
    updatedAtMillis: entry.updatedAtMillis,
    approvalStatus: entry.approvalStatus,
    adminNote: entry.adminNote,
    userReply: entry.userReply,
    paymentMethod: entry.paymentMethod,
    biometricMethod: entry.biometricMethod ?? 'NONE',
    biometricVerifiedAtMillis: entry.biometricVerifiedAtMillis ?? 0,
    biometricProofNote: entry.biometricProofNote ?? '',
    biometricPhotoBase64: entry.biometricPhotoBase64 ?? null,
    allowedEmails: entry.allowedEmails,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (options?.isNew) {
      await setDoc(ref, newPayload);
      return;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, newPayload);
    } else if (options?.isCaretakerAction) {
      await updateDoc(ref, {
        updatedAtMillis: entry.updatedAtMillis,
        approvalStatus: entry.approvalStatus,
        userReply: entry.userReply,
        updatedAt: serverTimestamp(),
      });
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        category: entry.category,
        subCategory: entry.subCategory,
        amount: entry.amount,
        livestockCount: entry.livestockCount,
        shepherdName: entry.shepherdName,
        title: entry.title,
        note: entry.note,
        receiptBase64: entry.receiptBase64,
        entryDateMillis: entry.entryDateMillis,
        updatedAtMillis: entry.updatedAtMillis,
        approvalStatus: entry.approvalStatus,
        adminNote: entry.adminNote,
        userReply: entry.userReply,
        paymentMethod: entry.paymentMethod,
        biometricMethod: entry.biometricMethod ?? 'NONE',
        biometricVerifiedAtMillis: entry.biometricVerifiedAtMillis ?? 0,
        biometricProofNote: entry.biometricProofNote ?? '',
        biometricPhotoBase64: entry.biometricPhotoBase64 ?? null,
        allowedEmails: entry.allowedEmails,
        ...(!('createdByUid' in prevData) ? { createdByUid: entry.createdByUid } : {}),
        ...(!('createdByName' in prevData) ? { createdByName: entry.createdByName } : {}),
        ...(!('createdAtMillis' in prevData) ? { createdAtMillis: entry.createdAtMillis } : {}),
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteEntryRemote(
  ownerId: string,
  farmId: string,
  entryId: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId, 'entries', entryId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCommentRemote(
  ownerId: string,
  rawComment: ReportComment,
  options?: { isNew?: boolean },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const comment = sanitizeComment(rawComment);
  const path = `users/${ownerId}/farms/${comment.farmId}/comments/${comment.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', comment.farmId, 'comments', comment.id);
  const newPayload = {
    farmId: comment.farmId,
    entryId: comment.entryId,
    entryTitleSnapshot: comment.entryTitleSnapshot,
    authorRole: comment.authorRole,
    commentText: comment.commentText,
    status: comment.status,
    adminResponse: comment.adminResponse,
    allowedEmails: comment.allowedEmails,
    createdAtMillis: comment.createdAtMillis,
    updatedAtMillis: comment.updatedAtMillis,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (options?.isNew) {
      await setDoc(ref, newPayload);
      return;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, newPayload);
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        status: comment.status,
        adminResponse: comment.adminResponse,
        allowedEmails: comment.allowedEmails,
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAtMillis: comment.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCommentRemote(
  ownerId: string,
  farmId: string,
  commentId: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId, 'comments', commentId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveNotificationRemote(
  ownerId: string,
  rawNotification: FarmNotification,
  options?: { updateAllowedEmails?: boolean; isNew?: boolean },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const n = sanitizeNotification(rawNotification);
  const path = `users/${ownerId}/farms/${n.farmId}/notifications/${n.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', n.farmId, 'notifications', n.id);
  const newPayload = {
    farmId: n.farmId,
    entryId: n.entryId,
    entryTitle: n.entryTitle,
    entryAmount: n.entryAmount,
    type: n.type,
    message: n.message,
    recipientRole: n.recipientRole,
    actorRole: n.actorRole,
    isRead: n.isRead,
    allowedEmails: n.allowedEmails,
    createdAtMillis: n.createdAtMillis,
    updatedAtMillis: n.updatedAtMillis,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (options?.isNew) {
      await setDoc(ref, newPayload);
      return;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, newPayload);
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        isRead: n.isRead,
        ...(options?.updateAllowedEmails ? { allowedEmails: n.allowedEmails } : {}),
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAtMillis: n.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteNotificationRemote(
  ownerId: string,
  farmId: string,
  notificationId: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}/notifications/${notificationId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId, 'notifications', notificationId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveFlockPhotoRemote(
  ownerId: string,
  rawPhoto: FlockPhoto,
  options?: { isNew?: boolean },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const photo = sanitizeFlockPhoto(rawPhoto);
  const path = `users/${ownerId}/farms/${photo.farmId}/flockPhotos/${photo.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', photo.farmId, 'flockPhotos', photo.id);
  const newPayload = {
    farmId: photo.farmId,
    imageBase64: photo.imageBase64,
    caption: photo.caption,
    createdByName: photo.createdByName,
    createdByUid: photo.createdByUid,
    allowedEmails: photo.allowedEmails,
    createdAtMillis: photo.createdAtMillis,
    updatedAtMillis: photo.updatedAtMillis,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (options?.isNew) {
      await setDoc(ref, newPayload);
      return;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, newPayload);
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        caption: photo.caption,
        allowedEmails: photo.allowedEmails,
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAtMillis: photo.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteFlockPhotoRemote(
  ownerId: string,
  farmId: string,
  photoId: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}/flockPhotos/${photoId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId, 'flockPhotos', photoId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveAnimalRemote(
  ownerId: string,
  rawAnimal: AnimalRecord,
  options?: { isCaretakerAction?: boolean; isNew?: boolean },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const animal = sanitizeAnimalRecord(rawAnimal);
  const path = `users/${ownerId}/farms/${animal.farmId}/animals/${animal.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', animal.farmId, 'animals', animal.id);
  const newPayload = {
    farmId: animal.farmId,
    tagNumber: animal.tagNumber,
    name: animal.name,
    sex: animal.sex,
    stage: animal.stage,
    origin: animal.origin,
    status: animal.status,
    count: animal.count,
    soldCount: animal.soldCount,
    deadCount: animal.deadCount,
    motherTag: animal.motherTag,
    breedOrColor: animal.breedOrColor,
    purchasePrice: animal.purchasePrice,
    salePrice: animal.salePrice,
    eventDateMillis: animal.eventDateMillis,
    statusDateMillis: animal.statusDateMillis,
    promotedToAdultMillis: animal.promotedToAdultMillis,
    photoBase64: animal.photoBase64,
    note: animal.note,
    createdByName: animal.createdByName,
    createdByUid: animal.createdByUid,
    allowedEmails: animal.allowedEmails,
    createdAtMillis: animal.createdAtMillis,
    updatedAtMillis: animal.updatedAtMillis,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (options?.isNew) {
      await setDoc(ref, newPayload);
      return;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, newPayload);
    } else if (options?.isCaretakerAction) {
      await updateDoc(ref, {
        tagNumber: animal.tagNumber,
        name: animal.name,
        sex: animal.sex,
        stage: animal.stage,
        origin: animal.origin,
        status: animal.status,
        count: animal.count,
        soldCount: animal.soldCount,
        deadCount: animal.deadCount,
        motherTag: animal.motherTag,
        breedOrColor: animal.breedOrColor,
        purchasePrice: animal.purchasePrice,
        salePrice: animal.salePrice,
        eventDateMillis: animal.eventDateMillis,
        statusDateMillis: animal.statusDateMillis,
        promotedToAdultMillis: animal.promotedToAdultMillis,
        photoBase64: animal.photoBase64,
        note: animal.note,
        updatedAtMillis: animal.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        tagNumber: animal.tagNumber,
        name: animal.name,
        sex: animal.sex,
        stage: animal.stage,
        origin: animal.origin,
        status: animal.status,
        count: animal.count,
        soldCount: animal.soldCount,
        deadCount: animal.deadCount,
        motherTag: animal.motherTag,
        breedOrColor: animal.breedOrColor,
        purchasePrice: animal.purchasePrice,
        salePrice: animal.salePrice,
        eventDateMillis: animal.eventDateMillis,
        statusDateMillis: animal.statusDateMillis,
        promotedToAdultMillis: animal.promotedToAdultMillis,
        photoBase64: animal.photoBase64,
        note: animal.note,
        allowedEmails: animal.allowedEmails,
        ...(!('createdByUid' in prevData) ? { createdByUid: animal.createdByUid } : {}),
        ...(!('createdByName' in prevData) ? { createdByName: animal.createdByName } : {}),
        ...(!('createdAtMillis' in prevData) ? { createdAtMillis: animal.createdAtMillis } : {}),
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAtMillis: animal.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteAnimalRemote(
  ownerId: string,
  farmId: string,
  animalId: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}/animals/${animalId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId, 'animals', animalId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveShepherdRemote(
  ownerId: string,
  rawShepherd: ShepherdProfile,
  options?: { isNew?: boolean },
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const shepherd = sanitizeShepherdProfile(rawShepherd);
  if (!shepherd.name) return;
  const path = `users/${ownerId}/farms/${shepherd.farmId}/shepherds/${shepherd.id}`;
  const ref = doc(db, 'users', ownerId, 'farms', shepherd.farmId, 'shepherds', shepherd.id);
  const newPayload = {
    farmId: shepherd.farmId,
    name: shepherd.name,
    cnic: shepherd.cnic,
    phoneNumber: shepherd.phoneNumber,
    fatherName: shepherd.fatherName ?? '',
    fixedSalary: shepherd.fixedSalary ?? 0,
    createdByUid: shepherd.createdByUid,
    allowedEmails: shepherd.allowedEmails,
    createdAtMillis: shepherd.createdAtMillis,
    updatedAtMillis: shepherd.updatedAtMillis,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    if (options?.isNew) {
      await setDoc(ref, newPayload);
      return;
    }
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, newPayload);
    } else {
      const prevData = snap.data() ?? {};
      await updateDoc(ref, {
        name: shepherd.name,
        cnic: shepherd.cnic,
        phoneNumber: shepherd.phoneNumber,
        fatherName: shepherd.fatherName ?? '',
        fixedSalary: shepherd.fixedSalary ?? 0,
        allowedEmails: shepherd.allowedEmails,
        ...(!('createdByUid' in prevData) ? { createdByUid: shepherd.createdByUid } : {}),
        ...(!('createdAtMillis' in prevData) ? { createdAtMillis: shepherd.createdAtMillis } : {}),
        ...(!('createdAt' in prevData) ? { createdAt: serverTimestamp() } : {}),
        updatedAtMillis: shepherd.updatedAtMillis,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteShepherdRemote(
  ownerId: string,
  farmId: string,
  shepherdId: string,
): Promise<void> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return;
  const path = `users/${ownerId}/farms/${farmId}/shepherds/${shepherdId}`;
  try {
    await deleteDoc(doc(db, 'users', ownerId, 'farms', farmId, 'shepherds', shepherdId));
  } catch (err) {
    if (!getVerifiedCaller()) return;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function docToFarm(id: string, ownerId: string, data: Record<string, unknown>): Farm {
  const shepherdsRaw = Array.isArray(data.shepherds) ? data.shepherds : [];
  const emailsRaw = Array.isArray(data.caretakerEmails) ? data.caretakerEmails : [];
  return {
    id,
    ownerId,
    name: typeof data.name === 'string' && data.name.trim() ? data.name : 'My Sheep Farm',
    shepherds: shepherdsRaw.filter((s): s is string => typeof s === 'string'),
    initialFlockCount: Number(data.initialFlockCount ?? 0),
    adminEmail: typeof data.adminEmail === 'string' ? data.adminEmail : '',
    caretakerEmails: emailsRaw.filter((e): e is string => typeof e === 'string'),
    userPinHash: typeof data.userPinHash === 'string' ? data.userPinHash : '',
    userPinSalt: typeof data.userPinSalt === 'string' ? data.userPinSalt : '',
    userPinResetAtMillis: Number(data.userPinResetAtMillis ?? 0),
    googleSheetWebhookUrl:
      typeof data.googleSheetWebhookUrl === 'string' ? data.googleSheetWebhookUrl : '',
    caretakerActive: Boolean(data.caretakerActive),
    caretakerLastSeenMillis: Number(data.caretakerLastSeenMillis ?? 0),
    caretakerActiveEmail:
      typeof data.caretakerActiveEmail === 'string' ? data.caretakerActiveEmail : '',
    ...(typeof data.feedMonthlyBudget === 'number' && Number.isFinite(data.feedMonthlyBudget)
      ? { feedMonthlyBudget: data.feedMonthlyBudget }
      : {}),
    ...(typeof data.medVetMonthlyBudget === 'number' && Number.isFinite(data.medVetMonthlyBudget)
      ? { medVetMonthlyBudget: data.medVetMonthlyBudget }
      : {}),
    ...(typeof data.budgetAlertThresholdPercent === 'number' &&
    Number.isFinite(data.budgetAlertThresholdPercent)
      ? { budgetAlertThresholdPercent: data.budgetAlertThresholdPercent }
      : {}),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
  };
}

function firestoreTimestampToMillis(raw: unknown): number | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const candidate = raw as { toMillis?: () => number; seconds?: number };
  if (typeof candidate.toMillis === 'function') {
    const ms = candidate.toMillis();
    return Number.isFinite(ms) ? ms : undefined;
  }
  if (typeof candidate.seconds === 'number' && Number.isFinite(candidate.seconds)) {
    return Math.round(candidate.seconds * 1000);
  }
  return undefined;
}

function docToEntry(id: string, farmId: string, data: Record<string, unknown>): LedgerEntry {
  const allowedRaw = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  const cloudCreatedAtMillis = firestoreTimestampToMillis(data.createdAt);
  const cloudUpdatedAtMillis = firestoreTimestampToMillis(data.updatedAt);
  return {
    id,
    farmId: typeof data.farmId === 'string' ? data.farmId : farmId,
    createdByName: typeof data.createdByName === 'string' ? data.createdByName : 'Admin',
    createdByUid: typeof data.createdByUid === 'string' ? data.createdByUid : '',
    category: parseEntryCategory(typeof data.category === 'string' ? data.category : null),
    subCategory: typeof data.subCategory === 'string' ? data.subCategory : '',
    amount: Number(data.amount ?? 0),
    livestockCount: Number(data.livestockCount ?? 0),
    shepherdName: typeof data.shepherdName === 'string' ? data.shepherdName : '',
    title: typeof data.title === 'string' ? data.title : 'Entry',
    note: typeof data.note === 'string' ? data.note : '',
    receiptBase64: typeof data.receiptBase64 === 'string' ? data.receiptBase64 : null,
    entryDateMillis: Number(data.entryDateMillis ?? Date.now()),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
    approvalStatus: parseApprovalStatus(
      typeof data.approvalStatus === 'string' ? data.approvalStatus : ApprovalStatus.APPROVED,
    ),
    adminNote: typeof data.adminNote === 'string' ? data.adminNote : '',
    userReply: typeof data.userReply === 'string' ? data.userReply : '',
    paymentMethod: parsePaymentMethod(
      typeof data.paymentMethod === 'string' ? data.paymentMethod : PaymentMethod.CASH,
    ),
    biometricMethod: parseBiometricMethod(data.biometricMethod),
    biometricVerifiedAtMillis: Number(data.biometricVerifiedAtMillis ?? 0),
    biometricProofNote:
      typeof data.biometricProofNote === 'string' ? data.biometricProofNote : '',
    biometricPhotoBase64:
      typeof data.biometricPhotoBase64 === 'string' ? data.biometricPhotoBase64 : null,
    allowedEmails: allowedRaw.filter((e): e is string => typeof e === 'string'),
    ...(cloudCreatedAtMillis !== undefined ? { cloudCreatedAtMillis } : {}),
    ...(cloudUpdatedAtMillis !== undefined ? { cloudUpdatedAtMillis } : {}),
  };
}

function docToComment(id: string, farmId: string, data: Record<string, unknown>): ReportComment {
  const allowedRaw = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  return {
    id,
    farmId: typeof data.farmId === 'string' ? data.farmId : farmId,
    entryId: typeof data.entryId === 'string' ? data.entryId : null,
    entryTitleSnapshot:
      typeof data.entryTitleSnapshot === 'string' ? data.entryTitleSnapshot : '',
    authorRole: typeof data.authorRole === 'string' ? data.authorRole : 'Caretaker',
    commentText: typeof data.commentText === 'string' ? data.commentText : '',
    status:
      data.status === CommentStatus.RESOLVED ? CommentStatus.RESOLVED : CommentStatus.OPEN,
    adminResponse: typeof data.adminResponse === 'string' ? data.adminResponse : '',
    allowedEmails: allowedRaw.filter((e): e is string => typeof e === 'string'),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
  };
}

function docToNotification(
  id: string,
  farmId: string,
  data: Record<string, unknown>,
): FarmNotification {
  const allowedRaw = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  return {
    id,
    farmId: typeof data.farmId === 'string' ? data.farmId : farmId,
    entryId: typeof data.entryId === 'string' ? data.entryId : '',
    entryTitle: typeof data.entryTitle === 'string' ? data.entryTitle : '',
    entryAmount: Number(data.entryAmount ?? 0),
    type: parseNotificationType(data.type),
    message: typeof data.message === 'string' ? data.message : '',
    recipientRole: parseNotificationRole(data.recipientRole),
    actorRole: parseNotificationRole(data.actorRole),
    isRead: Boolean(data.isRead),
    allowedEmails: allowedRaw.filter((e): e is string => typeof e === 'string'),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
  };
}

function docToFlockPhoto(
  id: string,
  farmId: string,
  data: Record<string, unknown>,
): FlockPhoto {
  const allowedRaw = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  return {
    id,
    farmId: typeof data.farmId === 'string' ? data.farmId : farmId,
    imageBase64: typeof data.imageBase64 === 'string' ? data.imageBase64 : '',
    caption: typeof data.caption === 'string' ? data.caption : '',
    createdByName: typeof data.createdByName === 'string' ? data.createdByName : '',
    createdByUid: typeof data.createdByUid === 'string' ? data.createdByUid : '',
    allowedEmails: allowedRaw.filter((e): e is string => typeof e === 'string'),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
  };
}

function docToAnimalRecord(
  id: string,
  farmId: string,
  data: Record<string, unknown>,
): AnimalRecord {
  const allowedRaw = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  const cloudCreatedAtMillis = firestoreTimestampToMillis(data.createdAt);
  const cloudUpdatedAtMillis = firestoreTimestampToMillis(data.updatedAt);
  const sanitized = sanitizeAnimalRecord({
    id,
    farmId: typeof data.farmId === 'string' ? data.farmId : farmId,
    tagNumber: typeof data.tagNumber === 'string' ? data.tagNumber : '',
    name: typeof data.name === 'string' ? data.name : 'Animal',
    sex: parseAnimalSex(data.sex),
    stage: parseAnimalStage(data.stage),
    origin: parseAnimalOrigin(data.origin),
    status: parseAnimalStatus(data.status),
    count: Number(data.count ?? 1),
    soldCount: Number(data.soldCount ?? 0),
    deadCount: Number(data.deadCount ?? 0),
    motherTag: typeof data.motherTag === 'string' ? data.motherTag : '',
    breedOrColor: typeof data.breedOrColor === 'string' ? data.breedOrColor : '',
    purchasePrice: Number(data.purchasePrice ?? 0),
    salePrice: Number(data.salePrice ?? 0),
    eventDateMillis: Number(data.eventDateMillis ?? Date.now()),
    statusDateMillis: Number(data.statusDateMillis ?? 0),
    promotedToAdultMillis: Number(data.promotedToAdultMillis ?? 0),
    photoBase64: typeof data.photoBase64 === 'string' ? data.photoBase64 : null,
    note: typeof data.note === 'string' ? data.note : '',
    createdByName: typeof data.createdByName === 'string' ? data.createdByName : 'Admin',
    createdByUid: typeof data.createdByUid === 'string' ? data.createdByUid : '',
    allowedEmails: allowedRaw.filter((e): e is string => typeof e === 'string'),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
  });
  return {
    ...sanitized,
    ...(cloudCreatedAtMillis !== undefined ? { cloudCreatedAtMillis } : {}),
    ...(cloudUpdatedAtMillis !== undefined ? { cloudUpdatedAtMillis } : {}),
  };
}

function docToShepherdProfile(
  id: string,
  farmId: string,
  data: Record<string, unknown>,
): ShepherdProfile {
  const allowedRaw = Array.isArray(data.allowedEmails) ? data.allowedEmails : [];
  const cloudCreatedAtMillis = firestoreTimestampToMillis(data.createdAt);
  const cloudUpdatedAtMillis = firestoreTimestampToMillis(data.updatedAt);
  const sanitized = sanitizeShepherdProfile({
    id,
    farmId: typeof data.farmId === 'string' ? data.farmId : farmId,
    name: typeof data.name === 'string' ? data.name : '',
    cnic: typeof data.cnic === 'string' ? data.cnic : '',
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
    fatherName: typeof data.fatherName === 'string' ? data.fatherName : '',
    fixedSalary: typeof data.fixedSalary === 'number' ? data.fixedSalary : 0,
    createdByUid: typeof data.createdByUid === 'string' ? data.createdByUid : '',
    allowedEmails: allowedRaw.filter((e): e is string => typeof e === 'string'),
    createdAtMillis: Number(data.createdAtMillis ?? Date.now()),
    updatedAtMillis: Number(data.updatedAtMillis ?? Date.now()),
  });
  return {
    ...sanitized,
    ...(cloudCreatedAtMillis !== undefined ? { cloudCreatedAtMillis } : {}),
    ...(cloudUpdatedAtMillis !== undefined ? { cloudUpdatedAtMillis } : {}),
  };
}

export function subscribeToInvitedFarmAccess(
  userEmail: string,
  onLinked: (ownerId: string) => void,
  excludeOwnerId?: string,
): Unsubscribe {
  const cleanEmail = userEmail.trim().toLowerCase();
  if (!cleanEmail || !getVerifiedCaller()) return () => {};
  const q = query(collection(db, 'farmAccess'), where('userEmail', '==', cleanEmail));
  return onSnapshot(
    q,
    (snap) => {
      for (const d of snap.docs) {
        const ownerId = String(d.data().ownerId ?? '').trim();
        if (ownerId && (!excludeOwnerId || ownerId !== excludeOwnerId)) {
          onLinked(ownerId);
          return;
        }
      }
    },
    (err) => {
      console.warn('Invited farmAccess watch error:', err);
    },
  );
}

export function subscribeToFarms(
  ownerId: string,
  viewerEmail: string | null,
  isSelfOwner: boolean,
  onUpdate: (farms: Farm[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms`;
  const colRef = collection(db, 'users', ownerId, 'farms');
  const cleanViewerEmail = (viewerEmail ?? '').trim().toLowerCase();
  const q = isSelfOwner
    ? query(colRef, limit(50))
    : query(colRef, where('caretakerEmails', 'array-contains', cleanViewerEmail));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToFarm(d.id, ownerId, d.data()))
        .sort((a, b) => a.createdAtMillis - b.createdAtMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToFarmEntries(
  ownerId: string,
  farmId: string,
  _viewerEmail: string | null,
  _isSelfOwner: boolean,
  onUpdate: (entries: LedgerEntry[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms/${farmId}/entries`;
  const colRef = collection(db, 'users', ownerId, 'farms', farmId, 'entries');
  const q = query(colRef, orderBy('entryDateMillis', 'desc'), limit(2000));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToEntry(d.id, farmId, d.data()))
        .sort((a, b) => b.entryDateMillis - a.entryDateMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToFarmComments(
  ownerId: string,
  farmId: string,
  _viewerEmail: string | null,
  _isSelfOwner: boolean,
  onUpdate: (comments: ReportComment[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms/${farmId}/comments`;
  const colRef = collection(db, 'users', ownerId, 'farms', farmId, 'comments');
  const q = query(colRef, orderBy('createdAtMillis', 'desc'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToComment(d.id, farmId, d.data()))
        .sort((a, b) => b.createdAtMillis - a.createdAtMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToFarmNotifications(
  ownerId: string,
  farmId: string,
  _viewerEmail: string | null,
  _isSelfOwner: boolean,
  onUpdate: (notifications: FarmNotification[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms/${farmId}/notifications`;
  const colRef = collection(db, 'users', ownerId, 'farms', farmId, 'notifications');
  const q = query(colRef, orderBy('createdAtMillis', 'desc'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToNotification(d.id, farmId, d.data()))
        .sort((a, b) => b.createdAtMillis - a.createdAtMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToFarmFlockPhotos(
  ownerId: string,
  farmId: string,
  _viewerEmail: string | null,
  _isSelfOwner: boolean,
  onUpdate: (photos: FlockPhoto[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms/${farmId}/flockPhotos`;
  const colRef = collection(db, 'users', ownerId, 'farms', farmId, 'flockPhotos');
  const q = query(colRef, orderBy('createdAtMillis', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToFlockPhoto(d.id, farmId, d.data()))
        .sort((a, b) => b.createdAtMillis - a.createdAtMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToFarmAnimals(
  ownerId: string,
  farmId: string,
  _viewerEmail: string | null,
  _isSelfOwner: boolean,
  onUpdate: (animals: AnimalRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms/${farmId}/animals`;
  const colRef = collection(db, 'users', ownerId, 'farms', farmId, 'animals');
  const q = query(colRef, orderBy('eventDateMillis', 'desc'), limit(2000));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToAnimalRecord(d.id, farmId, d.data()))
        .sort((a, b) => b.eventDateMillis - a.eventDateMillis || b.createdAtMillis - a.createdAtMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeToFarmShepherds(
  ownerId: string,
  farmId: string,
  _viewerEmail: string | null,
  _isSelfOwner: boolean,
  onUpdate: (shepherds: ShepherdProfile[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return () => {};
  const path = `users/${ownerId}/farms/${farmId}/shepherds`;
  const colRef = collection(db, 'users', ownerId, 'farms', farmId, 'shepherds');
  const q = query(colRef, limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToShepherdProfile(d.id, farmId, d.data()))
        .filter((sh) => Boolean(sh.name))
        .sort((a, b) => a.createdAtMillis - b.createdAtMillis);
      onUpdate(list);
    },
    (error) => {
      if (!getVerifiedCaller()) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function purgeStaleFarmDocsRemote(
  ownerId: string,
  farmId: string,
  keepEntryIds: Set<string>,
  keepAnimalIds?: Set<string>,
  keepShepherdIds?: Set<string>,
): Promise<string[]> {
  if (!getVerifiedCaller() || !ownerId || ownerId === 'local_admin') return [];
  const removedEntryIds: string[] = [];
  try {
    const entriesSnap = await getDocsPreferServer(
      query(collection(db, 'users', ownerId, 'farms', farmId, 'entries'), limit(2000)),
    );
    for (const staleDoc of entriesSnap.docs) {
      if (!keepEntryIds.has(staleDoc.id)) {
        await deleteDoc(staleDoc.ref);
        removedEntryIds.push(staleDoc.id);
      }
    }
    if (keepAnimalIds) {
      const animalsSnap = await getDocsPreferServer(
        query(collection(db, 'users', ownerId, 'farms', farmId, 'animals'), limit(2000)),
      );
      for (const staleDoc of animalsSnap.docs) {
        if (!keepAnimalIds.has(staleDoc.id)) {
          await deleteDoc(staleDoc.ref);
        }
      }
    }
    if (keepShepherdIds) {
      const shepherdsSnap = await getDocsPreferServer(
        query(collection(db, 'users', ownerId, 'farms', farmId, 'shepherds'), limit(200)),
      );
      for (const staleDoc of shepherdsSnap.docs) {
        if (!keepShepherdIds.has(staleDoc.id)) {
          await deleteDoc(staleDoc.ref);
        }
      }
    }
  } catch (err) {
    console.warn('Could not purge stale remote docs during clean replace:', err);
  }
  return removedEntryIds;
}

export async function syncWithCloud(
  userId: string,
  userEmail: string | null,
  localData: LocalStoreData,
): Promise<{
  merged: LocalStoreData;
  uploadedCount: number;
  downloadedCount: number;
  invitedFarmOwnerId: string | null;
  flockPhotos?: FlockPhoto[];
}> {
  const caller = getVerifiedCaller();
  if (!caller || caller.uid !== userId) {
    return {
      merged: localData,
      uploadedCount: 0,
      downloadedCount: 0,
      invitedFarmOwnerId: null,
    };
  }
  await ensureUserProfile();
  let uploadedCount = 0;
  let downloadedCount = 0;
  const cleanEmail = (userEmail ?? caller.email ?? '').trim().toLowerCase();

  // First check if this account links to an Admin's farm (invited Caretaker OR secondary bootstrapped Admin like flockledger1@gmail.com)
  if (cleanEmail && cleanEmail !== PRIMARY_ADMIN_EMAIL) {
    const isCoAdmin = BOOTSTRAPPED_ADMIN_EMAILS.includes(cleanEmail);
    const [invitedLinks, primaryAdminLinks] = await Promise.all([
      fetchInvitedFarmLinks(cleanEmail),
      isCoAdmin ? fetchPrimaryAdminFarmLinks() : Promise.resolve([] as FarmAccessLink[]),
    ]);
    const collectionGroupMatches =
      invitedLinks.length === 0 && (!isCoAdmin || primaryAdminLinks.length === 0)
        ? await fetchCollectionGroupInvitedFarms(cleanEmail)
        : [];
    const primaryLinkOwnerSet = new Set(
      [...invitedLinks, ...primaryAdminLinks]
        .filter((l) => l.adminEmail.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL)
        .map((l) => l.ownerId.trim())
        .filter(Boolean),
    );
    const candidateOwnerIds = Array.from(
      new Set([
        ...invitedLinks
          .map((l) => l.ownerId.trim())
          .filter((id) => Boolean(id) && id !== userId),
        ...primaryAdminLinks
          .map((l) => l.ownerId.trim())
          .filter((id) => Boolean(id) && id !== userId),
        ...collectionGroupMatches
          .map((m) => m.ownerId.trim())
          .filter((id) => Boolean(id) && id !== userId),
      ]),
    ).slice(0, 8);

    const pendingEntrySet = new Set(localData.pendingUploadEntryIds ?? []);
    const pendingAnimalSet = new Set(localData.pendingUploadAnimalIds ?? []);
    const pendingPhotoSet = new Set(localData.pendingUploadPhotoIds ?? []);
    const pendingShepherdSet = new Set(localData.pendingUploadShepherdIds ?? []);

    const candidateResults = await Promise.all(
      candidateOwnerIds.map(async (ownerId) => {
        try {
          const snap = await getDocsPreferServer(
            isCoAdmin
              ? collection(db, 'users', ownerId, 'farms')
              : query(
                  collection(db, 'users', ownerId, 'farms'),
                  where('caretakerEmails', 'array-contains', cleanEmail),
                ),
          );
          const invitedFarms = snap.docs.map((d) => docToFarm(d.id, ownerId, d.data()));
          return { ownerId, invitedFarms, err: null as unknown };
        } catch (err) {
          console.warn('Could not read candidate invited farm:', ownerId, err);
          const fallbackFarms = collectionGroupMatches
            .filter((m) => m.ownerId === ownerId)
            .map((m) => m.farm);
          return { ownerId, invitedFarms: fallbackFarms, err };
        }
      }),
    );

    if (
      candidateOwnerIds.length === 1 &&
      candidateResults[0]?.err &&
      candidateResults[0].invitedFarms.length === 0
    ) {
      handleFirestoreError(
        candidateResults[0].err,
        OperationType.LIST,
        `users/${candidateOwnerIds[0]}/farms`,
      );
    }

    const validCandidates = candidateResults
      .filter((c) => c.invitedFarms.length > 0)
      .sort((a, b) => {
        const aPrimary =
          a.invitedFarms.some((f) => f.adminEmail.toLowerCase() === PRIMARY_ADMIN_EMAIL) ||
          primaryLinkOwnerSet.has(a.ownerId)
            ? 1
            : 0;
        const bPrimary =
          b.invitedFarms.some((f) => f.adminEmail.toLowerCase() === PRIMARY_ADMIN_EMAIL) ||
          primaryLinkOwnerSet.has(b.ownerId)
            ? 1
            : 0;
        if (bPrimary !== aPrimary) return bPrimary - aPrimary;
        const aPopulated = a.invitedFarms.some((f) => f.initialFlockCount > 0 || f.id !== 'farm_default') ? 1 : 0;
        const bPopulated = b.invitedFarms.some((f) => f.initialFlockCount > 0 || f.id !== 'farm_default') ? 1 : 0;
        if (bPopulated !== aPopulated) return bPopulated - aPopulated;
        const aLatest = Math.max(...a.invitedFarms.map((f) => f.updatedAtMillis || 0));
        const bLatest = Math.max(...b.invitedFarms.map((f) => f.updatedAtMillis || 0));
        return bLatest - aLatest;
      });

    const chosenCandidate = validCandidates[0];
    if (chosenCandidate) {
      const { ownerId, invitedFarms } = chosenCandidate;
      {
        const mergedEntries: LedgerEntry[] = [];
        const mergedComments: ReportComment[] = [];
        const mergedNotifications: FarmNotification[] = [];
        const invitedAnimalsRaw: AnimalRecord[] = [];
        const invitedPhotosRaw: FlockPhoto[] = [];
        const invitedShepherdsRaw: ShepherdProfile[] = [];

        await Promise.all(
          invitedFarms.map(async (farm) => {
            const [entriesRes, commentsRes, notifsRes, animalsRes, photosRes, shepherdsRes] =
              await Promise.all([
                getDocsPreferServer(collection(db, 'users', ownerId, 'farms', farm.id, 'entries')).catch(
                  (err) => {
                    handleFirestoreError(
                      err,
                      OperationType.LIST,
                      `users/${ownerId}/farms/${farm.id}/entries`,
                    );
                  },
                ),
                getDocsPreferServer(collection(db, 'users', ownerId, 'farms', farm.id, 'comments')).catch(
                  (err) => {
                    handleFirestoreError(
                      err,
                      OperationType.LIST,
                      `users/${ownerId}/farms/${farm.id}/comments`,
                    );
                  },
                ),
                getDocsPreferServer(
                  collection(db, 'users', ownerId, 'farms', farm.id, 'notifications'),
                ).catch((err) => {
                  handleFirestoreError(
                    err,
                    OperationType.LIST,
                    `users/${ownerId}/farms/${farm.id}/notifications`,
                  );
                }),
                getDocsPreferServer(collection(db, 'users', ownerId, 'farms', farm.id, 'animals')).catch(
                  (err) => {
                    console.warn('Could not sync invited animals:', err);
                    return null;
                  },
                ),
                getDocsPreferServer(
                  collection(db, 'users', ownerId, 'farms', farm.id, 'flockPhotos'),
                ).catch((err) => {
                  console.warn('Could not sync invited flockPhotos:', err);
                  return null;
                }),
                getDocsPreferServer(
                  query(collection(db, 'users', ownerId, 'farms', farm.id, 'shepherds'), limit(200)),
                ).catch((err) => {
                  console.warn('Could not sync invited shepherds:', err);
                  return null;
                }),
              ]);

            if (entriesRes) {
              mergedEntries.push(...entriesRes.docs.map((d) => docToEntry(d.id, farm.id, d.data())));
            }
            if (commentsRes) {
              mergedComments.push(
                ...commentsRes.docs.map((d) => docToComment(d.id, farm.id, d.data())),
              );
            }
            if (notifsRes) {
              mergedNotifications.push(
                ...notifsRes.docs.map((d) => docToNotification(d.id, farm.id, d.data())),
              );
            }
            if (animalsRes) {
              invitedAnimalsRaw.push(
                ...animalsRes.docs.map((d) => docToAnimalRecord(d.id, farm.id, d.data())),
              );
            }
            if (photosRes) {
              invitedPhotosRaw.push(
                ...photosRes.docs.map((d) => docToFlockPhoto(d.id, farm.id, d.data())),
              );
            }
            if (shepherdsRes) {
              invitedShepherdsRaw.push(
                ...shepherdsRes.docs
                  .map((d) => docToShepherdProfile(d.id, farm.id, d.data()))
                  .filter((sh) => Boolean(sh.name)),
              );
            }
          }),
        );

        // Only migrate legacy co-admin entries once if primary farm has zero entries (never resurrect deleted items)
        const candidateLocalEntries = [...localData.entries];
        const coAdminMigratedKey = `flockledger_coadmin_migrated_${userId}`;
        if (
          isCoAdmin &&
          userId !== ownerId &&
          mergedEntries.length === 0 &&
          !localStorage.getItem(coAdminMigratedKey)
        ) {
          try {
            const ownFarmsSnap = await getDocsPreferServer(collection(db, 'users', userId, 'farms'));
            for (const ownFarmDoc of ownFarmsSnap.docs) {
              const ownEntriesSnap = await getDocsPreferServer(
                collection(db, 'users', userId, 'farms', ownFarmDoc.id, 'entries'),
              );
              for (const d of ownEntriesSnap.docs) {
                const ownEntry = docToEntry(d.id, ownFarmDoc.id, d.data());
                if (!candidateLocalEntries.some((le) => le.id === ownEntry.id)) {
                  candidateLocalEntries.push(ownEntry);
                  pendingEntrySet.add(ownEntry.id);
                }
              }
            }
          } catch {
            // ignore if own isolated farms don't exist
          }
        }
        if (isCoAdmin && userId !== ownerId) {
          try {
            localStorage.setItem(coAdminMigratedKey, '1');
          } catch {
            // ignore storage errors
          }
        }

        // Prioritize the active/populated farm (with entries, animals, or flock count) over an empty farm_default
        const entryCountsByFarm = new Map<string, number>();
        for (const me of mergedEntries) {
          entryCountsByFarm.set(me.farmId, (entryCountsByFarm.get(me.farmId) ?? 0) + 1);
        }
        const animalCountsByFarm = new Map<string, number>();
        for (const ma of invitedAnimalsRaw) {
          animalCountsByFarm.set(ma.farmId, (animalCountsByFarm.get(ma.farmId) ?? 0) + 1);
        }
        const prioritizedInvitedFarms = [...invitedFarms].sort((a, b) => {
          const aDataCount = (entryCountsByFarm.get(a.id) ?? 0) + (animalCountsByFarm.get(a.id) ?? 0);
          const bDataCount = (entryCountsByFarm.get(b.id) ?? 0) + (animalCountsByFarm.get(b.id) ?? 0);
          const aHasData = aDataCount > 0 ? 1 : 0;
          const bHasData = bDataCount > 0 ? 1 : 0;
          if (bHasData !== aHasData) return bHasData - aHasData;
          const aHasFlock = a.initialFlockCount > 0 ? 1 : 0;
          const bHasFlock = b.initialFlockCount > 0 ? 1 : 0;
          if (bHasFlock !== aHasFlock) return bHasFlock - aHasFlock;
          if (bDataCount !== aDataCount) return bDataCount - aDataCount;
          if (b.updatedAtMillis !== a.updatedAtMillis) return b.updatedAtMillis - a.updatedAtMillis;
          return a.createdAtMillis - b.createdAtMillis;
        });

        // Push only genuine offline / failed-upload local entries (never resurrect old starter data into an active farm)
        const targetFarm = prioritizedInvitedFarms[0];
        const remoteFarmHasNoEntries = mergedEntries.length === 0;
        const remoteEntryMap = new Map(mergedEntries.map((e) => [e.id, e]));
        const remoteEntryIds = new Set(remoteEntryMap.keys());
        const remoteNotifEntryIds = new Set(mergedNotifications.map((n) => n.entryId));
        const sharedAllowed = Array.from(
          new Set([...targetFarm.caretakerEmails, ...(isCoAdmin ? [] : [cleanEmail])]),
        ).slice(0, 10);
        const remainingPendingEntryIds: string[] = [];

        for (const le of candidateLocalEntries) {
          const remoteMatch = remoteEntryMap.get(le.id);
          const isUnlinkedStarterEntry =
            remoteFarmHasNoEntries &&
            le.farmId === 'farm_default' &&
            targetFarm.id !== 'farm_default' &&
            !le.createdByUid;
          const isPendingNew =
            !remoteMatch &&
            (pendingEntrySet.has(le.id) || isUnlinkedStarterEntry) &&
            (!le.createdByUid || le.createdByUid === userId) &&
            (isCoAdmin || le.approvalStatus !== ApprovalStatus.REJECTED);

          if (isPendingNew) {
            const now = Date.now();
            const adoptedEntry: LedgerEntry = {
              ...le,
              farmId: targetFarm.id,
              createdByUid: userId,
              approvalStatus: isCoAdmin ? le.approvalStatus : ApprovalStatus.PENDING,
              adminNote: isCoAdmin ? le.adminNote : '',
              allowedEmails: sharedAllowed,
              updatedAtMillis: now,
            };
            try {
              await saveEntryRemote(ownerId, adoptedEntry, {
                isCaretakerAction: !isCoAdmin,
                isNew: true,
              });
              mergedEntries.push(adoptedEntry);
              remoteEntryIds.add(adoptedEntry.id);
              remoteEntryMap.set(adoptedEntry.id, adoptedEntry);
              uploadedCount++;

              if (adoptedEntry.approvalStatus === ApprovalStatus.PENDING) {
                const adoptedNotif: FarmNotification = {
                  id: `notif_adopt_${le.id}`.slice(0, 128),
                  farmId: targetFarm.id,
                  entryId: adoptedEntry.id,
                  entryTitle: adoptedEntry.title,
                  entryAmount: adoptedEntry.amount,
                  type: NotificationType.NEW_ENTRY,
                  message:
                    adoptedEntry.amount > 0
                      ? `PKR ${adoptedEntry.amount.toLocaleString()}${adoptedEntry.note ? ` · ${adoptedEntry.note}` : ''}`
                      : adoptedEntry.note,
                  recipientRole: 'ADMIN',
                  actorRole: 'USER',
                  isRead: false,
                  allowedEmails: sharedAllowed,
                  createdAtMillis: now,
                  updatedAtMillis: now,
                };
                try {
                  await saveNotificationRemote(ownerId, adoptedNotif, { isNew: true });
                  mergedNotifications.push(adoptedNotif);
                  remoteNotifEntryIds.add(adoptedEntry.id);
                } catch (notifErr) {
                  console.warn('Could not upload adopted entry notification:', notifErr);
                }
              }
            } catch (err) {
              console.warn('Could not upload local pending user entry:', err);
              remainingPendingEntryIds.push(le.id);
              mergedEntries.push(le);
            }
          } else if (
            remoteMatch &&
            pendingEntrySet.has(le.id) &&
            le.updatedAtMillis > remoteMatch.updatedAtMillis &&
            (isCoAdmin ||
              (remoteMatch.approvalStatus === ApprovalStatus.QUESTION &&
                le.approvalStatus === ApprovalStatus.PENDING))
          ) {
            const syncedUpdate: LedgerEntry = isCoAdmin
              ? {
                  ...le,
                  allowedEmails: sharedAllowed,
                }
              : {
                  ...remoteMatch,
                  userReply: le.userReply,
                  approvalStatus: ApprovalStatus.PENDING,
                  updatedAtMillis: le.updatedAtMillis,
                };
            try {
              await saveEntryRemote(ownerId, syncedUpdate, {
                isCaretakerAction: !isCoAdmin,
              });
              const idx = mergedEntries.findIndex((x) => x.id === le.id);
              if (idx >= 0) mergedEntries[idx] = syncedUpdate;
              remoteEntryMap.set(le.id, syncedUpdate);
              uploadedCount++;
            } catch (err) {
              console.warn('Could not push pending entry update:', err);
              remainingPendingEntryIds.push(le.id);
            }
          }
        }

        // Retry uploading any local notifications whose cloud save previously failed
        const remoteNotifIds = new Set(mergedNotifications.map((n) => n.id));
        for (const ln of localData.notifications ?? []) {
          if (
            !remoteNotifIds.has(ln.id) &&
            !remoteNotifEntryIds.has(ln.entryId) &&
            remoteEntryIds.has(ln.entryId) &&
            ln.actorRole === 'USER'
          ) {
            const retriedNotif: FarmNotification = {
              ...ln,
              farmId: targetFarm.id,
              allowedEmails: sharedAllowed,
              updatedAtMillis: Date.now(),
            };
            try {
              await saveNotificationRemote(ownerId, retriedNotif, { isNew: true });
              mergedNotifications.push(retriedNotif);
              remoteNotifIds.add(retriedNotif.id);
              remoteNotifEntryIds.add(retriedNotif.entryId);
            } catch (notifErr) {
              console.warn('Could not retry local notification upload:', notifErr);
            }
          }
        }

        const mergedAnimals: AnimalRecord[] = [...invitedAnimalsRaw];
        const remoteFarmHasNoAnimals = invitedAnimalsRaw.length === 0;
        const remoteAnimalMap = new Map(mergedAnimals.map((a) => [a.id, a]));
        const remainingPendingAnimalIds: string[] = [];
        for (const la of localData.animals ?? []) {
          const remoteMatch = remoteAnimalMap.get(la.id);
          const isUnlinkedStarterAnimal =
            remoteFarmHasNoAnimals &&
            la.farmId === 'farm_default' &&
            targetFarm.id !== 'farm_default' &&
            !la.createdByUid;
          if (
            !remoteMatch &&
            (pendingAnimalSet.has(la.id) || isUnlinkedStarterAnimal) &&
            (!la.createdByUid || la.createdByUid === userId)
          ) {
            const adoptedAnimal: AnimalRecord = {
              ...la,
              farmId: targetFarm.id,
              createdByUid: userId,
              allowedEmails: sharedAllowed,
              updatedAtMillis: Date.now(),
            };
            try {
              await saveAnimalRemote(ownerId, adoptedAnimal, {
                isCaretakerAction: !isCoAdmin,
                isNew: true,
              });
              mergedAnimals.push(adoptedAnimal);
              remoteAnimalMap.set(adoptedAnimal.id, adoptedAnimal);
              uploadedCount++;
            } catch (animalErr) {
              console.warn('Could not upload local offline animal:', animalErr);
              remainingPendingAnimalIds.push(la.id);
              mergedAnimals.push(la);
            }
          } else if (
            isCoAdmin &&
            remoteMatch &&
            pendingAnimalSet.has(la.id) &&
            la.updatedAtMillis > remoteMatch.updatedAtMillis
          ) {
            const syncedAnimal: AnimalRecord = {
              ...la,
              allowedEmails: sharedAllowed,
            };
            try {
              await saveAnimalRemote(ownerId, syncedAnimal, {
                isCaretakerAction: false,
              });
              const idx = mergedAnimals.findIndex((x) => x.id === la.id);
              if (idx >= 0) mergedAnimals[idx] = syncedAnimal;
              remoteAnimalMap.set(la.id, syncedAnimal);
              uploadedCount++;
            } catch (animalErr) {
              console.warn('Could not push pending animal update:', animalErr);
              remainingPendingAnimalIds.push(la.id);
            }
          }
        }

        const mergedPhotos: FlockPhoto[] = [...invitedPhotosRaw];
        const remoteFarmHasNoPhotos = invitedPhotosRaw.length === 0;
        const remotePhotoIds = new Set(mergedPhotos.map((p) => p.id));
        const localOfflinePhotos = loadFlockPhotos();
        const remainingPendingPhotoIds: string[] = [];
        for (const lp of localOfflinePhotos) {
          const isUnlinkedStarterPhoto =
            remoteFarmHasNoPhotos &&
            lp.farmId === 'farm_default' &&
            targetFarm.id !== 'farm_default' &&
            !lp.createdByUid;
          if (
            !remotePhotoIds.has(lp.id) &&
            (pendingPhotoSet.has(lp.id) || isUnlinkedStarterPhoto) &&
            (!lp.createdByUid || lp.createdByUid === userId)
          ) {
            const adoptedPhoto: FlockPhoto = {
              ...lp,
              farmId: targetFarm.id,
              createdByUid: userId,
              allowedEmails: sharedAllowed,
              updatedAtMillis: Date.now(),
            };
            try {
              await saveFlockPhotoRemote(ownerId, adoptedPhoto, { isNew: true });
              mergedPhotos.push(adoptedPhoto);
            } catch (photoErr) {
              console.warn('Could not upload local offline flockPhoto:', photoErr);
              remainingPendingPhotoIds.push(lp.id);
              mergedPhotos.push(lp);
            }
          }
        }
        const sortedPhotos = mergedPhotos.sort((a, b) => b.createdAtMillis - a.createdAtMillis);
        saveFlockPhotos(sortedPhotos);

        const mergedShepherds: ShepherdProfile[] = [...invitedShepherdsRaw];
        const remoteShepherdMap = new Map(mergedShepherds.map((sh) => [sh.id, sh]));
        const remainingPendingShepherdIds: string[] = [];
        if (isCoAdmin) {
          for (const ls of localData.shepherds ?? []) {
            const rs = remoteShepherdMap.get(ls.id);
            if (
              (!rs && pendingShepherdSet.has(ls.id)) ||
              (rs && pendingShepherdSet.has(ls.id) && ls.updatedAtMillis > rs.updatedAtMillis)
            ) {
              const syncedShepherd: ShepherdProfile = {
                ...ls,
                createdByUid: ls.createdByUid || userId,
                allowedEmails: sharedAllowed,
              };
              try {
                await saveShepherdRemote(ownerId, syncedShepherd, { isNew: !rs });
                const idx = mergedShepherds.findIndex((x) => x.id === ls.id);
                if (idx >= 0) mergedShepherds[idx] = syncedShepherd;
                else mergedShepherds.push(syncedShepherd);
                remoteShepherdMap.set(ls.id, syncedShepherd);
              } catch (shErr) {
                console.warn('Could not push pending shepherd:', shErr);
                remainingPendingShepherdIds.push(ls.id);
              }
            }
          }
        }

        const merged: LocalStoreData = {
          farms: prioritizedInvitedFarms,
          entries: mergedEntries.sort((a, b) => b.entryDateMillis - a.entryDateMillis),
          comments: mergedComments.sort((a, b) => b.createdAtMillis - a.createdAtMillis),
          notifications: mergedNotifications.sort((a, b) => b.createdAtMillis - a.createdAtMillis),
          animals: mergedAnimals.sort((a, b) => b.eventDateMillis - a.eventDateMillis),
          shepherds: mergedShepherds.sort((a, b) => a.createdAtMillis - b.createdAtMillis),
          deletedEntryIds: [],
          deletedAnimalIds: [],
          deletedShepherdIds: [],
          pendingUploadEntryIds: remainingPendingEntryIds,
          pendingUploadAnimalIds: remainingPendingAnimalIds,
          pendingUploadPhotoIds: remainingPendingPhotoIds,
          pendingUploadShepherdIds: remainingPendingShepherdIds,
        };
        downloadedCount =
          mergedEntries.length +
          mergedComments.length +
          mergedNotifications.length +
          mergedAnimals.length +
          mergedShepherds.length;
        saveLocalStore(merged);
        return {
          merged,
          uploadedCount,
          downloadedCount,
          invitedFarmOwnerId: ownerId,
          flockPhotos: sortedPhotos,
        };
      }
    }

    // Do NOT create an isolated private farm in Firestore for unlinked non-admin caretakers;
    // preserve their local offline queue safely until Admin adds their Gmail.
    if (!isCoAdmin) {
      const waitingStore: LocalStoreData = {
        ...localData,
        farms: (localData.farms.length > 0 ? localData.farms : [createDefaultFarm('local_admin', '')]).map(
          (f) => ({
            ...f,
            ownerId: 'local_admin',
            adminEmail: '',
          }),
        ),
      };
      saveLocalStore(waitingStore);
      return {
        merged: waitingStore,
        uploadedCount: 0,
        downloadedCount: 0,
        invitedFarmOwnerId: null,
      };
    }
  }

  // Standard Owner / Admin sync (Firestore is the Single Source of Truth)
  const farmsPath = `users/${userId}/farms`;
  let remoteFarms: Farm[] = [];
  try {
    const snap = await getDocsPreferServer(collection(db, 'users', userId, 'farms'));
    remoteFarms = snap.docs.map((d) => docToFarm(d.id, userId, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, farmsPath);
  }

  // Fallback for primary admin if their farm was originally created under co-admin or another linked owner UID
  if (remoteFarms.length === 0 && cleanEmail === PRIMARY_ADMIN_EMAIL) {
    const linkedOwners = Array.from(
      new Set(
        [...(await fetchPrimaryAdminFarmLinks()), ...(await fetchInvitedFarmLinks(cleanEmail))]
          .map((l) => l.ownerId.trim())
          .filter((id) => Boolean(id) && id !== userId),
      ),
    );
    for (const linkedOwnerId of linkedOwners) {
      try {
        const linkedSnap = await getDocsPreferServer(collection(db, 'users', linkedOwnerId, 'farms'));
        const linkedFarms = linkedSnap.docs.map((d) => docToFarm(d.id, linkedOwnerId, d.data()));
        if (linkedFarms.length > 0) {
          const linkedEntries: LedgerEntry[] = [];
          const linkedComments: ReportComment[] = [];
          const linkedNotifications: FarmNotification[] = [];
          const linkedAnimals: AnimalRecord[] = [];
          const linkedPhotos: FlockPhoto[] = [];
          const linkedShepherds: ShepherdProfile[] = [];
          const pendingEntrySet = new Set(localData.pendingUploadEntryIds ?? []);
          const pendingAnimalSet = new Set(localData.pendingUploadAnimalIds ?? []);
          const pendingCommentSet = new Set(localData.pendingUploadCommentIds ?? []);
          const pendingPhotoSet = new Set(localData.pendingUploadPhotoIds ?? []);
          const pendingShepherdSet = new Set(localData.pendingUploadShepherdIds ?? []);
          const remainingPendingEntryIds: string[] = [];
          const remainingPendingAnimalIds: string[] = [];
          const remainingPendingCommentIds: string[] = [];
          const remainingPendingPhotoIds: string[] = [];
          const remainingPendingShepherdIds: string[] = [];
          const remainingDeletedEntryRefs: DeletedEntryRef[] = [];
          const remainingDeletedAnimalRefs: DeletedEntryRef[] = [];
          const remainingDeletedShepherdRefs: DeletedEntryRef[] = [];

          for (let i = 0; i < linkedFarms.length; i++) {
            let lf = linkedFarms[i];
            const needsDefaultUser =
              cleanEmail === PRIMARY_ADMIN_EMAIL &&
              !lf.caretakerEmails.includes(DEFAULT_CARETAKER_EMAIL);
            if (needsDefaultUser && getVerifiedCaller()) {
              lf = {
                ...lf,
                adminEmail: lf.adminEmail || cleanEmail,
                caretakerEmails: Array.from(
                  new Set([DEFAULT_CARETAKER_EMAIL, ...lf.caretakerEmails]),
                ).slice(0, 10),
              };
              linkedFarms[i] = lf;
              try {
                await saveFarmRemote(linkedOwnerId, lf);
              } catch (linkErr) {
                console.warn('Linked primary admin farm save warning:', linkErr);
              }
            } else if ((lf.caretakerEmails.length > 0 || cleanEmail === PRIMARY_ADMIN_EMAIL) && getVerifiedCaller()) {
              try {
                await syncFarmAccessLinks(linkedOwnerId, lf);
              } catch (linkErr) {
                console.warn('Linked primary admin farmAccess sync warning:', linkErr);
              }
            }

            const deletedForFarm = (localData.deletedEntryIds ?? []).filter((d) => d.farmId === lf.id);
            const deletedIdSet = new Set(deletedForFarm.map((d) => d.id));
            const deletedAnimalsForFarm = (localData.deletedAnimalIds ?? []).filter((d) => d.farmId === lf.id);
            const deletedAnimalIdSet = new Set(deletedAnimalsForFarm.map((d) => d.id));
            const deletedShepherdsForFarm = (localData.deletedShepherdIds ?? []).filter((d) => d.farmId === lf.id);
            const deletedShepherdIdSet = new Set(deletedShepherdsForFarm.map((d) => d.id));

            await Promise.all([
              ...deletedForFarm.map(async (d) => {
                try {
                  await deleteEntryRemote(linkedOwnerId, lf.id, d.id);
                } catch {
                  remainingDeletedEntryRefs.push(d);
                }
              }),
              ...deletedAnimalsForFarm.map(async (d) => {
                try {
                  await deleteAnimalRemote(linkedOwnerId, lf.id, d.id);
                } catch {
                  remainingDeletedAnimalRefs.push(d);
                }
              }),
              ...deletedShepherdsForFarm.map(async (d) => {
                try {
                  await deleteShepherdRemote(linkedOwnerId, lf.id, d.id);
                } catch {
                  remainingDeletedShepherdRefs.push(d);
                }
              }),
            ]);

            const [eSnap, cSnap, nSnap, aSnap, pSnap, sSnap] = await Promise.all([
              getDocsPreferServer(query(collection(db, 'users', linkedOwnerId, 'farms', lf.id, 'entries'), limit(2000))),
              getDocsPreferServer(query(collection(db, 'users', linkedOwnerId, 'farms', lf.id, 'comments'), limit(500))),
              getDocsPreferServer(query(collection(db, 'users', linkedOwnerId, 'farms', lf.id, 'notifications'), limit(500))),
              getDocsPreferServer(query(collection(db, 'users', linkedOwnerId, 'farms', lf.id, 'animals'), limit(2000))),
              getDocsPreferServer(query(collection(db, 'users', linkedOwnerId, 'farms', lf.id, 'flockPhotos'), limit(200))),
              getDocsPreferServer(query(collection(db, 'users', linkedOwnerId, 'farms', lf.id, 'shepherds'), limit(200))),
            ]);

            const remoteFarmEntries = eSnap.docs
              .map((d) => docToEntry(d.id, lf.id, d.data()))
              .filter((e) => !deletedIdSet.has(e.id));
            const remoteEntryMap = new Map(remoteFarmEntries.map((e) => [e.id, e]));
            for (const le of localData.entries.filter((e) => e.farmId === lf.id && !deletedIdSet.has(e.id))) {
              const re = remoteEntryMap.get(le.id);
              if (pendingEntrySet.has(le.id) && (!re || le.updatedAtMillis > re.updatedAtMillis)) {
                const syncedEntry = { ...le, allowedEmails: lf.caretakerEmails };
                try {
                  await saveEntryRemote(linkedOwnerId, syncedEntry, { isNew: !re });
                  remoteEntryMap.set(le.id, syncedEntry);
                  uploadedCount++;
                } catch {
                  remainingPendingEntryIds.push(le.id);
                  remoteEntryMap.set(le.id, syncedEntry);
                }
              }
            }
            linkedEntries.push(...remoteEntryMap.values());

            const remoteComments = cSnap.docs.map((d) => docToComment(d.id, lf.id, d.data()));
            const remoteCommentMap = new Map(remoteComments.map((c) => [c.id, c]));
            for (const lc of localData.comments.filter((c) => c.farmId === lf.id)) {
              const rc = remoteCommentMap.get(lc.id);
              if (pendingCommentSet.has(lc.id) && (!rc || lc.updatedAtMillis > rc.updatedAtMillis)) {
                const syncedComment = { ...lc, allowedEmails: lf.caretakerEmails };
                try {
                  await saveCommentRemote(linkedOwnerId, syncedComment, { isNew: !rc });
                  remoteCommentMap.set(lc.id, syncedComment);
                  uploadedCount++;
                } catch {
                  remainingPendingCommentIds.push(lc.id);
                  remoteCommentMap.set(lc.id, syncedComment);
                }
              }
            }
            linkedComments.push(...remoteCommentMap.values());

            linkedNotifications.push(...nSnap.docs.map((d) => docToNotification(d.id, lf.id, d.data())));

            const remoteAnimals = aSnap.docs
              .map((d) => docToAnimalRecord(d.id, lf.id, d.data()))
              .filter((a) => !deletedAnimalIdSet.has(a.id));
            const remoteAnimalMap = new Map(remoteAnimals.map((a) => [a.id, a]));
            for (const la of (localData.animals ?? []).filter((a) => a.farmId === lf.id && !deletedAnimalIdSet.has(a.id))) {
              const ra = remoteAnimalMap.get(la.id);
              if (pendingAnimalSet.has(la.id) && (!ra || la.updatedAtMillis > ra.updatedAtMillis)) {
                const syncedAnimal = { ...la, allowedEmails: lf.caretakerEmails };
                try {
                  await saveAnimalRemote(linkedOwnerId, syncedAnimal, { isNew: !ra });
                  remoteAnimalMap.set(la.id, syncedAnimal);
                  uploadedCount++;
                } catch {
                  remainingPendingAnimalIds.push(la.id);
                  remoteAnimalMap.set(la.id, syncedAnimal);
                }
              }
            }
            linkedAnimals.push(...remoteAnimalMap.values());

            const remotePhotos = pSnap.docs.map((d) => docToFlockPhoto(d.id, lf.id, d.data()));
            const remotePhotoMap = new Map(remotePhotos.map((p) => [p.id, p]));
            for (const lp of loadFlockPhotos().filter((p) => p.farmId === lf.id)) {
              if (!remotePhotoMap.has(lp.id) && pendingPhotoSet.has(lp.id)) {
                const syncedPhoto = { ...lp, allowedEmails: lf.caretakerEmails };
                try {
                  await saveFlockPhotoRemote(linkedOwnerId, syncedPhoto, { isNew: true });
                  remotePhotoMap.set(lp.id, syncedPhoto);
                } catch {
                  remainingPendingPhotoIds.push(lp.id);
                  remotePhotoMap.set(lp.id, syncedPhoto);
                }
              }
            }
            linkedPhotos.push(...remotePhotoMap.values());

            const remoteShepherds = sSnap.docs
              .map((d) => docToShepherdProfile(d.id, lf.id, d.data()))
              .filter((sh) => Boolean(sh.name) && !deletedShepherdIdSet.has(sh.id));
            const remoteShepherdMap = new Map(remoteShepherds.map((sh) => [sh.id, sh]));
            for (const ls of (localData.shepherds ?? []).filter((sh) => sh.farmId === lf.id && !deletedShepherdIdSet.has(sh.id))) {
              const rs = remoteShepherdMap.get(ls.id);
              if (pendingShepherdSet.has(ls.id) && (!rs || ls.updatedAtMillis > rs.updatedAtMillis)) {
                const syncedShepherd = { ...ls, allowedEmails: lf.caretakerEmails };
                try {
                  await saveShepherdRemote(linkedOwnerId, syncedShepherd, { isNew: !rs });
                  remoteShepherdMap.set(ls.id, syncedShepherd);
                  uploadedCount++;
                } catch {
                  remainingPendingShepherdIds.push(ls.id);
                  remoteShepherdMap.set(ls.id, syncedShepherd);
                }
              }
            }
            linkedShepherds.push(...remoteShepherdMap.values());
          }

          const linkedEntriesByFarm = new Map<string, number>();
          for (const le of linkedEntries) {
            linkedEntriesByFarm.set(le.farmId, (linkedEntriesByFarm.get(le.farmId) ?? 0) + 1);
          }
          const sortedLinkedFarms = [...linkedFarms].sort((a, b) => {
            const aCount = linkedEntriesByFarm.get(a.id) ?? 0;
            const bCount = linkedEntriesByFarm.get(b.id) ?? 0;
            if ((bCount > 0 ? 1 : 0) !== (aCount > 0 ? 1 : 0)) {
              return (bCount > 0 ? 1 : 0) - (aCount > 0 ? 1 : 0);
            }
            if (b.initialFlockCount !== a.initialFlockCount) {
              return b.initialFlockCount - a.initialFlockCount;
            }
            return a.createdAtMillis - b.createdAtMillis;
          });
          const sortedPhotos = linkedPhotos.sort((a, b) => b.createdAtMillis - a.createdAtMillis);
          saveFlockPhotos(sortedPhotos);
          const merged: LocalStoreData = {
            farms: sortedLinkedFarms,
            entries: linkedEntries.sort((a, b) => b.entryDateMillis - a.entryDateMillis),
            comments: linkedComments.sort((a, b) => b.createdAtMillis - a.createdAtMillis),
            notifications: linkedNotifications.sort((a, b) => b.createdAtMillis - a.createdAtMillis),
            animals: linkedAnimals.sort((a, b) => b.eventDateMillis - a.eventDateMillis),
            shepherds: linkedShepherds.sort((a, b) => a.createdAtMillis - b.createdAtMillis),
            deletedEntryIds: remainingDeletedEntryRefs,
            deletedAnimalIds: remainingDeletedAnimalRefs,
            deletedShepherdIds: remainingDeletedShepherdRefs,
            pendingUploadEntryIds: remainingPendingEntryIds,
            pendingUploadCommentIds: remainingPendingCommentIds,
            pendingUploadAnimalIds: remainingPendingAnimalIds,
            pendingUploadPhotoIds: remainingPendingPhotoIds,
            pendingUploadShepherdIds: remainingPendingShepherdIds,
          };
          downloadedCount =
            linkedEntries.length +
            linkedComments.length +
            linkedNotifications.length +
            linkedAnimals.length +
            linkedShepherds.length;
          saveLocalStore(merged);
          return {
            merged,
            uploadedCount,
            downloadedCount,
            invitedFarmOwnerId: linkedOwnerId,
            flockPhotos: sortedPhotos,
          };
        }
      } catch (err) {
        console.warn('Linked primary admin farm lookup warning:', linkedOwnerId, err);
      }
    }
  }

  const isFirstTimeCloudMigration = remoteFarms.length === 0;
  const pendingEntrySet = new Set(localData.pendingUploadEntryIds ?? []);
  const pendingCommentSet = new Set(localData.pendingUploadCommentIds ?? []);
  const pendingAnimalSet = new Set(localData.pendingUploadAnimalIds ?? []);
  const pendingPhotoSet = new Set(localData.pendingUploadPhotoIds ?? []);
  const pendingShepherdSet = new Set(localData.pendingUploadShepherdIds ?? []);
  const localPhotosForStarterCheck = loadFlockPhotos();

  const isUntouchedStarterFarm = (farm: Farm): boolean => {
    if (farm.id !== 'farm_default' || farm.ownerId !== 'local_admin') return false;
    if (farm.name !== 'My Sheep Farm' || farm.initialFlockCount !== 0) return false;
    if (farm.shepherds.length > 0 || farm.caretakerEmails.length > 0) return false;
    if ((farm.userPinHash ?? '').trim() || (farm.googleSheetWebhookUrl ?? '').trim()) return false;
    const hasFarmData =
      localData.entries.some((e) => e.farmId === farm.id) ||
      (localData.animals ?? []).some((a) => a.farmId === farm.id) ||
      localData.comments.some((c) => c.farmId === farm.id) ||
      localPhotosForStarterCheck.some((p) => p.farmId === farm.id);
    return !hasFarmData;
  };

  const farmMap = new Map<string, Farm>();
  for (const rf of remoteFarms) farmMap.set(rf.id, rf);

  for (const lf of localData.farms) {
    if (!isFirstTimeCloudMigration && isUntouchedStarterFarm(lf)) {
      const existingRemote = farmMap.get(lf.id);
      if (existingRemote) {
        downloadedCount++;
        const ensuredEmails =
          cleanEmail === PRIMARY_ADMIN_EMAIL &&
          !existingRemote.caretakerEmails.includes(DEFAULT_CARETAKER_EMAIL)
            ? Array.from(new Set([DEFAULT_CARETAKER_EMAIL, ...existingRemote.caretakerEmails])).slice(0, 10)
            : existingRemote.caretakerEmails;
        if (ensuredEmails.length !== existingRemote.caretakerEmails.length) {
          const patched = {
            ...existingRemote,
            adminEmail: existingRemote.adminEmail || cleanEmail,
            caretakerEmails: ensuredEmails,
          };
          await saveFarmRemote(userId, patched);
          farmMap.set(lf.id, patched);
        } else if (
          (existingRemote.caretakerEmails.length > 0 || cleanEmail === PRIMARY_ADMIN_EMAIL) &&
          getVerifiedCaller()
        ) {
          await syncFarmAccessLinks(userId, existingRemote);
        }
      }
      continue;
    }
    const rf = farmMap.get(lf.id);
    const enrichedAdminEmail = lf.adminEmail || cleanEmail;
    const baseEmails = lf.caretakerEmails ?? [];
    const enrichedCaretakerEmails =
      cleanEmail === PRIMARY_ADMIN_EMAIL && !baseEmails.includes(DEFAULT_CARETAKER_EMAIL)
        ? Array.from(new Set([DEFAULT_CARETAKER_EMAIL, ...baseEmails])).slice(0, 10)
        : baseEmails;
    if (!rf && (isFirstTimeCloudMigration || lf.ownerId === 'local_admin')) {
      const toUpload = {
        ...lf,
        ownerId: userId,
        adminEmail: enrichedAdminEmail,
        caretakerEmails: enrichedCaretakerEmails,
      };
      await saveFarmRemote(userId, toUpload);
      farmMap.set(lf.id, toUpload);
      uploadedCount++;
    } else if (rf && lf.updatedAtMillis > rf.updatedAtMillis) {
      const toUpload = {
        ...lf,
        ownerId: userId,
        adminEmail: enrichedAdminEmail,
        caretakerEmails: enrichedCaretakerEmails,
      };
      await saveFarmRemote(userId, toUpload);
      farmMap.set(lf.id, toUpload);
      uploadedCount++;
    } else if (rf) {
      if (rf.updatedAtMillis > lf.updatedAtMillis) {
        downloadedCount++;
      }
      const needsDefaultUser =
        cleanEmail === PRIMARY_ADMIN_EMAIL && !rf.caretakerEmails.includes(DEFAULT_CARETAKER_EMAIL);
      if (!rf.adminEmail && cleanEmail || needsDefaultUser) {
        const nextEmails = needsDefaultUser
          ? Array.from(new Set([DEFAULT_CARETAKER_EMAIL, ...rf.caretakerEmails])).slice(0, 10)
          : rf.caretakerEmails;
        const patched = {
          ...rf,
          adminEmail: rf.adminEmail || cleanEmail,
          caretakerEmails: nextEmails,
        };
        await saveFarmRemote(userId, patched);
        farmMap.set(rf.id, patched);
      } else if ((rf.caretakerEmails.length > 0 || cleanEmail === PRIMARY_ADMIN_EMAIL) && getVerifiedCaller()) {
        await syncFarmAccessLinks(userId, rf);
      }
    }
  }

  for (const rf of remoteFarms) {
    if (!localData.farms.some((lf) => lf.id === rf.id)) {
      downloadedCount++;
      const needsDefaultUser =
        cleanEmail === PRIMARY_ADMIN_EMAIL && !rf.caretakerEmails.includes(DEFAULT_CARETAKER_EMAIL);
      if (needsDefaultUser) {
        const patched = {
          ...rf,
          adminEmail: rf.adminEmail || cleanEmail,
          caretakerEmails: Array.from(new Set([DEFAULT_CARETAKER_EMAIL, ...rf.caretakerEmails])).slice(0, 10),
        };
        await saveFarmRemote(userId, patched);
        farmMap.set(rf.id, patched);
      } else if ((rf.caretakerEmails.length > 0 || cleanEmail === PRIMARY_ADMIN_EMAIL) && getVerifiedCaller()) {
        await syncFarmAccessLinks(userId, rf);
      }
    }
  }

  const mergedFarms = Array.from(farmMap.values()).sort(
    (a, b) => a.createdAtMillis - b.createdAtMillis,
  );
  if (mergedFarms.length === 0) {
    const def = createDefaultFarm(userId, cleanEmail);
    await saveFarmRemote(userId, def);
    mergedFarms.push(def);
    uploadedCount++;
  }

  const mergedEntriesMap = new Map<string, LedgerEntry>();
  const mergedCommentsMap = new Map<string, ReportComment>();
  const mergedNotificationsMap = new Map<string, FarmNotification>();
  const mergedAnimalsMap = new Map<string, AnimalRecord>();
  const mergedPhotosMap = new Map<string, FlockPhoto>();
  const mergedShepherdsMap = new Map<string, ShepherdProfile>();
  const remainingPendingEntryIds: string[] = [];
  const remainingPendingCommentIds: string[] = [];
  const remainingPendingAnimalIds: string[] = [];
  const remainingPendingPhotoIds: string[] = [];
  const remainingPendingShepherdIds: string[] = [];
  const remainingDeletedEntryRefs: DeletedEntryRef[] = [];
  const remainingDeletedAnimalRefs: DeletedEntryRef[] = [];
  const remainingDeletedShepherdRefs: DeletedEntryRef[] = [];
  const localPhotos = loadFlockPhotos();

  for (const farm of mergedFarms) {
    const pendingDeletedForFarm = (localData.deletedEntryIds ?? []).filter(
      (d) => d.farmId === farm.id,
    );
    const deletedIdSet = new Set(pendingDeletedForFarm.map((d) => d.id));
    const pendingDeletedAnimals = (localData.deletedAnimalIds ?? []).filter(
      (d) => d.farmId === farm.id,
    );
    const deletedAnimalSet = new Set(pendingDeletedAnimals.map((d) => d.id));
    const pendingDeletedShepherds = (localData.deletedShepherdIds ?? []).filter(
      (d) => d.farmId === farm.id,
    );
    const deletedShepherdSet = new Set(pendingDeletedShepherds.map((d) => d.id));

    await Promise.all([
      ...pendingDeletedForFarm.map(async (d) => {
        try {
          await deleteEntryRemote(userId, farm.id, d.id);
        } catch (delErr) {
          console.warn('Could not delete pending remote entry:', delErr);
          remainingDeletedEntryRefs.push(d);
        }
      }),
      ...pendingDeletedAnimals.map(async (d) => {
        try {
          await deleteAnimalRemote(userId, farm.id, d.id);
        } catch (delErr) {
          console.warn('Could not delete pending remote animal:', delErr);
          remainingDeletedAnimalRefs.push(d);
        }
      }),
      ...pendingDeletedShepherds.map(async (d) => {
        try {
          await deleteShepherdRemote(userId, farm.id, d.id);
        } catch (delErr) {
          console.warn('Could not delete pending remote shepherd:', delErr);
          remainingDeletedShepherdRefs.push(d);
        }
      }),
    ]);

    const entriesPath = `users/${userId}/farms/${farm.id}/entries`;
    const commentsPath = `users/${userId}/farms/${farm.id}/comments`;
    const notifPath = `users/${userId}/farms/${farm.id}/notifications`;
    const animalsPath = `users/${userId}/farms/${farm.id}/animals`;
    const shepherdsPath = `users/${userId}/farms/${farm.id}/shepherds`;

    const [entriesSnap, commentsSnap, notifSnap, animalsSnap, photosSnap, shepherdsSnap] =
      await Promise.all([
        getDocsPreferServer(
          query(collection(db, 'users', userId, 'farms', farm.id, 'entries'), limit(2000)),
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, entriesPath)),
        getDocsPreferServer(
          query(collection(db, 'users', userId, 'farms', farm.id, 'comments'), limit(500)),
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, commentsPath)),
        getDocsPreferServer(
          query(collection(db, 'users', userId, 'farms', farm.id, 'notifications'), limit(500)),
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, notifPath)),
        getDocsPreferServer(
          query(collection(db, 'users', userId, 'farms', farm.id, 'animals'), limit(2000)),
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, animalsPath)),
        getDocsPreferServer(
          query(collection(db, 'users', userId, 'farms', farm.id, 'flockPhotos'), limit(100)),
        ).catch((err) => {
          console.warn('Could not sync flockPhotos:', err);
          return null;
        }),
        getDocsPreferServer(
          query(collection(db, 'users', userId, 'farms', farm.id, 'shepherds'), limit(200)),
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, shepherdsPath)),
      ]);

    const remoteEntries = entriesSnap.docs
      .map((d) => docToEntry(d.id, farm.id, d.data()))
      .filter((re) => !deletedIdSet.has(re.id));
    const remoteEntryMap = new Map(remoteEntries.map((e) => [e.id, e]));
    const localFarmEntries = localData.entries.filter(
      (e) => e.farmId === farm.id && !deletedIdSet.has(e.id),
    );

    for (const re of remoteEntries) {
      mergedEntriesMap.set(re.id, re);
      if (!localFarmEntries.some((le) => le.id === re.id)) downloadedCount++;
    }
    for (const le of localFarmEntries) {
      const re = remoteEntryMap.get(le.id);
      const shouldCreate = !re && (pendingEntrySet.has(le.id) || isFirstTimeCloudMigration);
      const shouldUpdate =
        Boolean(re) && pendingEntrySet.has(le.id) && le.updatedAtMillis > re!.updatedAtMillis;
      if (shouldCreate || shouldUpdate) {
        const syncedEntry = { ...le, allowedEmails: farm.caretakerEmails };
        try {
          await saveEntryRemote(userId, syncedEntry, { isNew: shouldCreate });
          mergedEntriesMap.set(le.id, syncedEntry);
          uploadedCount++;
        } catch (err) {
          console.warn('Could not upload pending admin entry:', err);
          remainingPendingEntryIds.push(le.id);
          mergedEntriesMap.set(le.id, syncedEntry);
        }
      } else if (re && re.updatedAtMillis > le.updatedAtMillis) {
        downloadedCount++;
      }
    }

    const remoteComments = commentsSnap.docs.map((d) => docToComment(d.id, farm.id, d.data()));
    const remoteCommentMap = new Map(remoteComments.map((c) => [c.id, c]));
    const localFarmComments = localData.comments.filter((c) => c.farmId === farm.id);

    for (const rc of remoteComments) {
      mergedCommentsMap.set(rc.id, rc);
      if (!localFarmComments.some((lc) => lc.id === rc.id)) downloadedCount++;
    }
    for (const lc of localFarmComments) {
      const rc = remoteCommentMap.get(lc.id);
      const shouldCreate = !rc && (pendingCommentSet.has(lc.id) || isFirstTimeCloudMigration);
      const shouldUpdate =
        Boolean(rc) && pendingCommentSet.has(lc.id) && lc.updatedAtMillis > rc!.updatedAtMillis;
      if (shouldCreate || shouldUpdate) {
        const syncedComment = { ...lc, allowedEmails: farm.caretakerEmails };
        try {
          await saveCommentRemote(userId, syncedComment, { isNew: shouldCreate });
          mergedCommentsMap.set(lc.id, syncedComment);
          uploadedCount++;
        } catch (err) {
          console.warn('Could not upload pending comment:', err);
          remainingPendingCommentIds.push(lc.id);
          mergedCommentsMap.set(lc.id, syncedComment);
        }
      } else if (rc && rc.updatedAtMillis > lc.updatedAtMillis) {
        downloadedCount++;
      }
    }

    const remoteNotifications = notifSnap.docs.map((d) =>
      docToNotification(d.id, farm.id, d.data()),
    );
    const remoteNotifMap = new Map(remoteNotifications.map((n) => [n.id, n]));
    const localFarmNotifs = (localData.notifications ?? []).filter((n) => n.farmId === farm.id);

    for (const rn of remoteNotifications) {
      mergedNotificationsMap.set(rn.id, rn);
      if (!localFarmNotifs.some((ln) => ln.id === rn.id)) downloadedCount++;
    }
    for (const ln of localFarmNotifs) {
      const rn = remoteNotifMap.get(ln.id);
      if ((!rn && isFirstTimeCloudMigration) || (rn && ln.updatedAtMillis > rn.updatedAtMillis)) {
        const syncedNotif = { ...ln, allowedEmails: farm.caretakerEmails };
        try {
          await saveNotificationRemote(userId, syncedNotif);
          mergedNotificationsMap.set(ln.id, syncedNotif);
          uploadedCount++;
        } catch (err) {
          console.warn('Could not sync notification:', err);
        }
      } else if (rn && rn.updatedAtMillis > ln.updatedAtMillis) {
        downloadedCount++;
      }
    }

    const remoteAnimals = animalsSnap.docs
      .map((d) => docToAnimalRecord(d.id, farm.id, d.data()))
      .filter((ra) => !deletedAnimalSet.has(ra.id));
    const remoteAnimalMap = new Map(remoteAnimals.map((a) => [a.id, a]));
    const localFarmAnimals = (localData.animals ?? []).filter(
      (a) => a.farmId === farm.id && !deletedAnimalSet.has(a.id),
    );

    for (const ra of remoteAnimals) {
      mergedAnimalsMap.set(ra.id, ra);
      if (!localFarmAnimals.some((la) => la.id === ra.id)) downloadedCount++;
    }
    for (const la of localFarmAnimals) {
      const ra = remoteAnimalMap.get(la.id);
      const shouldCreate = !ra && (pendingAnimalSet.has(la.id) || isFirstTimeCloudMigration);
      const shouldUpdate =
        Boolean(ra) && pendingAnimalSet.has(la.id) && la.updatedAtMillis > ra!.updatedAtMillis;
      if (shouldCreate || shouldUpdate) {
        const syncedAnimal: AnimalRecord = { ...la, allowedEmails: farm.caretakerEmails };
        try {
          await saveAnimalRemote(userId, syncedAnimal, { isNew: shouldCreate });
          mergedAnimalsMap.set(la.id, syncedAnimal);
          uploadedCount++;
        } catch (err) {
          console.warn('Could not upload pending animal:', err);
          remainingPendingAnimalIds.push(la.id);
          mergedAnimalsMap.set(la.id, syncedAnimal);
        }
      } else if (ra && ra.updatedAtMillis > la.updatedAtMillis) {
        downloadedCount++;
      }
    }

    if (photosSnap) {
      const remotePhotos = photosSnap.docs.map((d) => docToFlockPhoto(d.id, farm.id, d.data()));
      const remotePhotoMap = new Map(remotePhotos.map((p) => [p.id, p]));
      const localFarmPhotos = localPhotos.filter((p) => p.farmId === farm.id);
      for (const rp of remotePhotos) {
        mergedPhotosMap.set(rp.id, rp);
      }
      for (const lp of localFarmPhotos) {
        if (!remotePhotoMap.has(lp.id) && (pendingPhotoSet.has(lp.id) || isFirstTimeCloudMigration)) {
          const toUpload: FlockPhoto = { ...lp, allowedEmails: farm.caretakerEmails };
          try {
            await saveFlockPhotoRemote(userId, toUpload, { isNew: true });
            mergedPhotosMap.set(lp.id, toUpload);
          } catch (err) {
            console.warn('Could not upload pending photo:', err);
            remainingPendingPhotoIds.push(lp.id);
            mergedPhotosMap.set(lp.id, toUpload);
          }
        }
      }
    }

    const remoteShepherds = shepherdsSnap.docs
      .map((d) => docToShepherdProfile(d.id, farm.id, d.data()))
      .filter((sh) => Boolean(sh.name) && !deletedShepherdSet.has(sh.id));
    const remoteShepherdMap = new Map(remoteShepherds.map((sh) => [sh.id, sh]));
    const localFarmShepherds = (localData.shepherds ?? []).filter(
      (sh) => sh.farmId === farm.id && !deletedShepherdSet.has(sh.id),
    );

    for (const rs of remoteShepherds) {
      mergedShepherdsMap.set(rs.id, rs);
      if (!localFarmShepherds.some((ls) => ls.id === rs.id)) downloadedCount++;
    }
    for (const ls of localFarmShepherds) {
      const rs = remoteShepherdMap.get(ls.id);
      const shouldCreate = !rs && (pendingShepherdSet.has(ls.id) || isFirstTimeCloudMigration);
      const shouldUpdate =
        Boolean(rs) && pendingShepherdSet.has(ls.id) && ls.updatedAtMillis > rs!.updatedAtMillis;
      if (shouldCreate || shouldUpdate) {
        const syncedShepherd: ShepherdProfile = {
          ...ls,
          createdByUid: ls.createdByUid || userId,
          allowedEmails: farm.caretakerEmails,
        };
        try {
          await saveShepherdRemote(userId, syncedShepherd, { isNew: shouldCreate });
          mergedShepherdsMap.set(ls.id, syncedShepherd);
          uploadedCount++;
        } catch (err) {
          console.warn('Could not upload pending shepherd:', err);
          remainingPendingShepherdIds.push(ls.id);
          mergedShepherdsMap.set(ls.id, syncedShepherd);
        }
      } else if (rs && rs.updatedAtMillis > ls.updatedAtMillis) {
        downloadedCount++;
      }
    }
  }
  const sortedMergedPhotos = Array.from(mergedPhotosMap.values()).sort(
    (a, b) => b.createdAtMillis - a.createdAtMillis,
  );
  saveFlockPhotos(sortedMergedPhotos);

  const merged: LocalStoreData = {
    farms: mergedFarms,
    entries: Array.from(mergedEntriesMap.values()).sort(
      (a, b) => b.entryDateMillis - a.entryDateMillis,
    ),
    comments: Array.from(mergedCommentsMap.values()).sort(
      (a, b) => b.createdAtMillis - a.createdAtMillis,
    ),
    notifications: Array.from(mergedNotificationsMap.values()).sort(
      (a, b) => b.createdAtMillis - a.createdAtMillis,
    ),
    animals: Array.from(mergedAnimalsMap.values()).sort(
      (a, b) => b.eventDateMillis - a.eventDateMillis,
    ),
    shepherds: Array.from(mergedShepherdsMap.values()).sort(
      (a, b) => a.createdAtMillis - b.createdAtMillis,
    ),
    deletedEntryIds: remainingDeletedEntryRefs,
    deletedAnimalIds: remainingDeletedAnimalRefs,
    deletedShepherdIds: remainingDeletedShepherdRefs,
    pendingUploadEntryIds: remainingPendingEntryIds,
    pendingUploadCommentIds: remainingPendingCommentIds,
    pendingUploadAnimalIds: remainingPendingAnimalIds,
    pendingUploadPhotoIds: remainingPendingPhotoIds,
    pendingUploadShepherdIds: remainingPendingShepherdIds,
  };

  saveLocalStore(merged);
  return {
    merged,
    uploadedCount,
    downloadedCount,
    invitedFarmOwnerId: null,
    flockPhotos: sortedMergedPhotos,
  };
}

export function getCaretakerAllowedCategories(): EntryCategory[] {
  return [
    EntryCategory.EXPENSE,
    EntryCategory.LAND_EXPENSE,
    EntryCategory.LAND_INCOME,
    EntryCategory.MEDICINE_VET,
    EntryCategory.LIVESTOCK_BUY,
    EntryCategory.LIVESTOCK_SELL,
    EntryCategory.SHEPHERD_SALARY,
    EntryCategory.OTHER_INCOME, // feed stock sales
    EntryCategory.OWNER_FUNDS, // money received from the owner (cash book)
  ];
}
