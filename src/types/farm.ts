export enum EntryCategory {
  EXPENSE = 'EXPENSE',
  LAND_EXPENSE = 'LAND_EXPENSE',
  MEDICINE_VET = 'MEDICINE_VET',
  LIVESTOCK_BUY = 'LIVESTOCK_BUY',
  LIVESTOCK_SELL = 'LIVESTOCK_SELL',
  LIVESTOCK_DEATH = 'LIVESTOCK_DEATH',
  SHEPHERD_ADVANCE = 'SHEPHERD_ADVANCE',
  SHEPHERD_ADVANCE_RECOVERY = 'SHEPHERD_ADVANCE_RECOVERY',
  SHEPHERD_SALARY = 'SHEPHERD_SALARY',
  OWNER_FUNDS = 'OWNER_FUNDS',
  OTHER_INCOME = 'OTHER_INCOME',
  LAND_INCOME = 'LAND_INCOME',
  LOAN_TAKEN = 'LOAN_TAKEN',
  LOAN_GIVEN = 'LOAN_GIVEN',
  LOAN_REPAY = 'LOAN_REPAY',
  LOAN_RECOVER = 'LOAN_RECOVER',
  SUPPLIER_PAYMENT = 'SUPPLIER_PAYMENT',
  JOURNAL_VOUCHER = 'JOURNAL_VOUCHER',
}

export type JVAdjustmentType =
  | 'AMOUNT_ADJUSTMENT'
  | 'HEAD_TRANSFER'
  | 'ENTRY_REVERSAL'
  | 'SHEPHERD_OFFSET'
  | 'DISCOUNT_ALLOWANCE'
  | 'GENERAL_ADJUSTMENT';

export interface JournalVoucherMeta {
  voucherNumber: string;
  adjustmentType: JVAdjustmentType;
  linkedEntryId?: string;
  linkedEntryTitle?: string;
  linkedEntryCategory?: string;
  originalAmount?: number;
  adjustedAmount?: number;
  debitHead: string;
  creditHead: string;
  narration: string;
}

export interface JournalVoucherDraft {
  id?: string;
  voucherNumber: string;
  dateMillis: number;
  adjustmentType: JVAdjustmentType;
  linkedEntryId?: string;
  linkedEntryTitle?: string;
  linkedEntryCategory?: string;
  originalAmount?: number;
  adjustedAmount?: number;
  amount: number;
  debitHead: string;
  creditHead: string;
  shepherdName?: string;
  paymentMethod: PaymentMethod;
  narration: string;
  receiptBase64?: string | null;
}

export enum ExpenseSubCategory {
  TREATMENT = 'TREATMENT',
  FEED = 'FEED',
  FOOD = 'FOOD',
  FUEL = 'FUEL',
  SHEPHERD_BONUS = 'SHEPHERD_BONUS',
  FARM_MAINTENANCE = 'FARM_MAINTENANCE',
  MACHINERY = 'MACHINERY',
  OTHER = 'OTHER',
}

export enum LandExpenseSubCategory {
  TRACTOR = 'TRACTOR',
  LABOR = 'LABOR',
  WATER = 'WATER',
  FERTILIZER = 'FERTILIZER',
  SEED = 'SEED',
  SPRAY = 'SPRAY',
}

export enum PaymentMethod {
  CASH = 'CASH',
  CREDIT = 'CREDIT',
}

export enum ApprovalStatus {
  APPROVED = 'APPROVED',
  PENDING = 'PENDING',
  REJECTED = 'REJECTED',
  QUESTION = 'QUESTION',
}

export enum CommentStatus {
  OPEN = 'OPEN',
  RESOLVED = 'RESOLVED',
}

export enum NotificationType {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  QUESTION = 'QUESTION',
  NEW_ENTRY = 'NEW_ENTRY',
  USER_REPLY = 'USER_REPLY',
}

export type NotificationRecipientRole = 'USER' | 'ADMIN';

export enum AppRole {
  ADMIN = 'ADMIN',
  CARETAKER = 'CARETAKER',
}

export enum AppLanguage {
  SINDHI = 'sd',
  ENGLISH = 'en',
}

export enum ReportFilterMode {
  DAILY = 'DAILY',
  MONTHLY = 'MONTHLY',
  YEARLY = 'YEARLY',
  CATEGORY = 'CATEGORY',
  CUSTOM = 'CUSTOM',
}

export type DashboardEntryFilterMode = 'ALL' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'CUSTOM';

export enum BudgetAlertLevel {
  NONE = 'NONE',
  APPROACHING = 'APPROACHING',
  EXCEEDED = 'EXCEEDED',
}

export type AppRoute =
  | 'fundflow'
  | 'budget'
  | 'ledger'
  | 'trade'
  | 'animals'
  | 'salaries'
  | 'medical'
  | 'loans'
  | 'suppliers'
  | 'jv'
  | 'reports'
  | 'counter';

export interface Farm {
  id: string;
  ownerId: string;
  name: string;
  shepherds: string[];
  initialFlockCount: number;
  adminEmail: string;
  caretakerEmails: string[];
  userPinHash?: string;
  userPinSalt?: string;
  userPinResetAtMillis?: number;
  googleSheetWebhookUrl?: string;
  caretakerActive?: boolean;
  caretakerLastSeenMillis?: number;
  caretakerActiveEmail?: string;
  feedMonthlyBudget?: number;
  medVetMonthlyBudget?: number;
  budgetAlertThresholdPercent?: number;
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface FarmAccessLink {
  id: string;
  ownerId: string;
  farmId: string;
  farmName: string;
  adminEmail: string;
  userEmail: string;
}

export interface ShepherdProfile {
  id: string;
  farmId: string;
  name: string;
  cnic: string;
  phoneNumber: string;
  fatherName?: string;
  fixedSalary?: number;
  photoBase64?: string | null;
  createdByUid: string;
  allowedEmails: string[];
  createdAtMillis: number;
  updatedAtMillis: number;
  cloudCreatedAtMillis?: number;
  cloudUpdatedAtMillis?: number;
}

export type BiometricVerificationMethod =
  | 'NONE'
  | 'ANDROID_BIOMETRIC'
  | 'WEBAUTHN_BIOMETRIC'
  | 'CAMERA_FACE'
  | 'THUMB_PHOTO';

export interface LedgerEntry {
  id: string;
  farmId: string;
  createdByName: string;
  createdByUid: string;
  category: EntryCategory;
  subCategory: string;
  amount: number;
  livestockCount: number;
  shepherdName: string;
  title: string;
  note: string;
  receiptBase64: string | null;
  entryDateMillis: number;
  createdAtMillis: number;
  updatedAtMillis: number;
  approvalStatus: ApprovalStatus;
  adminNote: string;
  userReply: string;
  paymentMethod: PaymentMethod;
  biometricMethod?: BiometricVerificationMethod;
  biometricVerifiedAtMillis?: number;
  biometricProofNote?: string;
  biometricPhotoBase64?: string | null;
  allowedEmails: string[];
  cloudCreatedAtMillis?: number;
  cloudUpdatedAtMillis?: number;
}

export interface ReportComment {
  id: string;
  farmId: string;
  entryId: string | null;
  entryTitleSnapshot: string;
  authorRole: string;
  commentText: string;
  status: CommentStatus;
  adminResponse: string;
  allowedEmails: string[];
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface FarmNotification {
  id: string;
  farmId: string;
  entryId: string;
  entryTitle: string;
  entryAmount: number;
  type: NotificationType;
  message: string;
  recipientRole: NotificationRecipientRole;
  actorRole: NotificationRecipientRole;
  isRead: boolean;
  allowedEmails: string[];
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface ShepherdLedgerSummary {
  shepherdName: string;
  totalAdvance: number;
  advanceRecovery: number;
  totalSalary: number;
  salaryPaid: number;
  salaryPayable: number;
  totalBonus?: number;
  entryCount: number;
  outstandingAdvance: number;
  totalPaid: number;
  netPayable?: number;
}

export interface LoanPartySummary {
  partyName: string;
  taken: number;
  repaid: number;
  given: number;
  recovered: number;
  payableRemaining: number;
  receivableRemaining: number;
}

export interface FarmSummary {
  ownerFundsReceived: number;
  livestockSalesRevenue: number;
  otherIncomeTotal: number;
  generalExpenses: number;
  feedExpenses: number;
  operatingFarmExpenses: number;
  farmExpenseSubTotals: Partial<Record<ExpenseSubCategory, number>>;
  landExpenseSubTotals: Partial<Record<LandExpenseSubCategory, number>>;
  medicineVetExpenses: number;
  livestockBuyCost: number;
  shepherdAdvancesTotal: number;
  shepherdAdvanceRecoveryTotal: number;
  shepherdAdvancesOutstanding: number;
  shepherdSalariesTotal: number;
  shepherdSalariesPaid: number;
  shepherdSalariesPayable: number;
  totalOperatingExpenses: number;
  loansTakenTotal: number;
  loansRepaidTotal: number;
  loansGivenTotal: number;
  loansRecoveredTotal: number;
  loansPayableBalance: number;
  loansReceivableBalance: number;
  totalCashAvailable: number;
  totalOutflows: number;
  remainingCashBalance: number;
  accountsReceivableBalance: number;
  otherReceivablesBalance: number;
  otherPayablesBalance: number;
  machineryEquipmentValue: number;
  livestockInventoryValue: number;
  totalAssets: number;
  totalLiabilities: number;
  netAssets: number;
  openingFlockEquity: number;
  ownerCapitalTotal: number;
  costOfLivestockSold: number;
  currentYearProfitLoss: number;
  priorRetainedEarnings: number;
  retainedProfitLoss: number;
  totalOwnerEquity: number;
  openingFlockCount: number;
  livestockBoughtCount: number;
  bornFlockCount: number;
  livestockSoldCount: number;
  livestockDeathCount: number;
  currentFlockCount: number;
  avgPurchaseCostPerSheep: number;
  pendingApprovalCount: number;
  questionPendingCount: number;
  shepherdBreakdown: ShepherdLedgerSummary[];
  loanPartyBreakdown: LoanPartySummary[];
}

export interface CategoryBudgetStatus {
  spentThisMonth: number;
  monthlyCap: number;
  utilizationFraction: number;
  percentUsed: number;
  remainingAmount: number;
  alertLevel: BudgetAlertLevel;
  isCapSet: boolean;
  overAmount: number;
}

export interface MonthlyBudgetStatus {
  monthTimestampMillis: number;
  alertThresholdPercent: number;
  feedBudget: CategoryBudgetStatus;
  medVetBudget: CategoryBudgetStatus;
  hasAnyCapSet: boolean;
  hasAnyAlert: boolean;
}

export interface UserPreferences {
  language: AppLanguage;
  isDarkTheme: boolean;
  selectedFarmId: string;
  adminPinHash: string;
  caretakerPinHash: string;
  pinSalt: string;
  userPinLoginCount: number;
  userPinChangedByUser: boolean;
  boundAdminEmail: string;
  googleSheetWebhookUrl: string;
  siaEndpointUrl: string;
  siaBucket: string;
  siaAuthToken: string;
  approvedEntriesSinceBackup: number;
  lastBackupStatus: string;
  feedMonthlyBudget: number;
  medVetMonthlyBudget: number;
  budgetAlertThresholdPercent: number;
  updateSourceUrl: string;
  offlineContinueEnabled: boolean;
  dashboardHeroImage: string | null;
}

export interface BackupExecutionResult {
  timestampMillis: number;
  localFileSaved: boolean;
  googleSheetStatus: string;
  siaStorageStatus: string;
  overallSummary: string;
}

export interface SheepMarker {
  id: number;
  xPercent: number;
  yPercent: number;
}

export interface SheepCountRecord {
  id: string;
  farmId: string;
  farmName: string;
  countedSheep: number;
  expectedFlock: number;
  variance: number;
  note: string;
  photoDataUrl: string | null;
  markers: SheepMarker[];
  timestampMillis: number;
  fileName: string;
}

export interface AvailableAppUpdate {
  versionName: string;
  versionCode: number;
  downloadUrl: string;
  releaseNotes: string;
}

export interface FlockPhoto {
  id: string;
  farmId: string;
  imageBase64: string;
  caption: string;
  createdByName: string;
  createdByUid: string;
  allowedEmails: string[];
  createdAtMillis: number;
  updatedAtMillis: number;
}

export type AnimalSex = 'MALE' | 'FEMALE';
export type AnimalStage = 'LAMB' | 'ADULT';
export type AnimalOrigin = 'BOUGHT' | 'BORN' | 'OPENING';
export type AnimalStatus = 'ACTIVE' | 'SOLD' | 'DEAD';

export interface AnimalRecord {
  id: string;
  farmId: string;
  tagNumber: string;
  name: string;
  sex: AnimalSex;
  stage: AnimalStage;
  origin: AnimalOrigin;
  status: AnimalStatus;
  count: number;
  soldCount: number;
  deadCount: number;
  motherTag: string;
  breedOrColor: string;
  purchasePrice: number;
  salePrice: number;
  eventDateMillis: number;
  statusDateMillis: number;
  promotedToAdultMillis: number;
  photoBase64: string | null;
  note: string;
  createdByName: string;
  createdByUid: string;
  allowedEmails: string[];
  createdAtMillis: number;
  updatedAtMillis: number;
  cloudCreatedAtMillis?: number;
  cloudUpdatedAtMillis?: number;
}

export interface AnimalRegisterSummary {
  totalActiveCount: number;
  activeAdultRams: number;
  activeAdultEwes: number;
  activeTotalLambs: number;
  activeMaleLambs: number;
  activeFemaleLambs: number;
  activeTotalMales: number;
  activeTotalFemales: number;
  totalBoughtRegistered: number;
  totalBoughtPurchaseValue: number;
  totalOpeningRegistered: number;
  totalBornCount: number;
  totalBornMales: number;
  totalBornFemales: number;
  totalSoldCount: number;
  totalSoldRevenue: number;
  totalDeadCount: number;
}

export type StockCategory =
  | 'FEED'
  | 'MEDICINE'
  | 'LIVESTOCK'
  | 'CROPS_AGRI'
  | 'WOOL_PRODUCE'
  | 'EQUIPMENT_OTHER';

export interface FarmStockItem {
  id: string;
  farmId: string;
  itemName: string;
  category: StockCategory;
  unit: string;
  totalQuantity: number;
  usedQuantity: number;
  soldQuantity: number;
  unitCost: number;
  totalCost: number;
  unitSalePrice: number;
  totalSaleRevenue: number;
  note?: string;
  createdByName?: string;
  createdByUid?: string;
  allowedEmails?: string[];
  createdAtMillis: number;
  updatedAtMillis: number;
}

export interface StockSaleDraft {
  stockItemId: string;
  quantityToSell: number;
  unitSalePrice: number;
  buyerName?: string;
  paymentMethod: PaymentMethod;
  dateMillis: number;
  note?: string;
}

export interface StockExchangeDraft {
  stockItemId?: string;
  sellItemName: string;
  sellCategory: StockCategory;
  sellQuantity: number;
  sellUnitSalePrice: number;
  sellBuyerName?: string;
  buyItemName: string;
  buyCategory: StockCategory;
  buyQuantity: number;
  buyTotalCost: number;
  buyPaymentMethod: PaymentMethod;
  dateMillis: number;
  note?: string;
}
