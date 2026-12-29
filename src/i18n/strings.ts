import {
  AppLanguage,
  EntryCategory,
  ExpenseSubCategory,
  LandExpenseSubCategory,
} from '../types/farm';

export interface AppStrings {
  appTitle: string;
  appSubtitle: string;
  currencyPrefix: string;
  pinSetupTitle: string;
  pinSetupSubtitle: string;
  adminPinLabel: string;
  caretakerPinLabel: string;
  savePinsAction: string;
  pinUnlockTitle: string;
  pinUnlockSubtitle: string;
  enterPinHint: string;
  unlockAction: string;
  invalidPinError: string;
  pinLengthError: string;
  pinDuplicateError: string;
  switchUserLock: string;
  changePinsMenu: string;
  pinsUpdatedMsg: string;
  caretakerRestrictedHint: string;
  menuTitle: string;
  languageLabel: string;
  switchToEnglish: string;
  switchToSindhi: string;
  themeLabel: string;
  darkMode: string;
  lightMode: string;
  roleModeLabel: string;
  adminMode: string;
  caretakerMode: string;
  adminOnlyTag: string;
  downloadPdfReport: string;
  backupSettingsMenu: string;
  farmTeamMenu: string;
  autoBackupCounter: string;
  navFundflow: string;
  navBudget: string;
  navLedger: string;
  navTrade: string;
  navSalaries: string;
  navMedical: string;
  navLoans: string;
  navSuppliers: string;
  navReports: string;
  pendingApprovalBadge: string;
  approvedBadge: string;
  rejectedBadge: string;
  pendingApprovalsHeading: string;
  approveAction: string;
  rejectAction: string;
  entryPendingMsg: string;
  entryApprovedMsg: string;
  entriesApprovedBulkMsg: string;
  approveAllPendingAction: string;
  approveAllPendingConfirm: string;
  entryRejectedMsg: string;
  ownerFundsReceived: string;
  totalSpent: string;
  remainingBalance: string;
  livestockSales: string;
  livestockBought: string;
  currentFlock: string;
  sheepUnit: string;
  generalExpenses: string;
  medicineAndVet: string;
  shepherdAdvances: string;
  shepherdSalaries: string;
  catExpense: string;
  catLandExpense: string;
  catMedicineVet: string;
  catLivestockBuy: string;
  catLivestockSell: string;
  catLivestockDeath: string;
  catShepherdAdvance: string;
  catAdvanceRecovery: string;
  catShepherdSalary: string;
  catOwnerFunds: string;
  catOtherIncome: string;
  catLandIncome: string;
  catLoanTaken: string;
  catLoanGiven: string;
  catLoanRepay: string;
  catLoanRecover: string;
  catSupplierPayment: string;
  catJournalVoucher: string;
  navJournalVouchers: string;
  jvTitle: string;
  jvSubtitle: string;
  jvNumberLabel: string;
  jvDateLabel: string;
  jvTypeLabel: string;
  jvOriginalEntryLabel: string;
  jvAdjustmentAmountLabel: string;
  jvDebitHeadLabel: string;
  jvCreditHeadLabel: string;
  jvNarrationLabel: string;
  jvNarrationPlaceholder: string;
  jvAttachSlipLabel: string;
  jvSaveAction: string;
  jvCreateAction: string;
  jvAdjustEntryAction: string;
  jvPrintAction: string;
  jvShareWhatsAppAction: string;
  jvSuccessToast: string;
  jvTypeAmountAdjustment: string;
  jvTypeHeadTransfer: string;
  jvTypeEntryReversal: string;
  jvTypeShepherdOffset: string;
  jvTypeDiscountAllowance: string;
  jvTypeGeneralAdjustment: string;
  jvTotalCount: string;
  jvTotalAdjusted: string;
  jvReversalsCount: string;
  jvTransfersCount: string;
  jvPreparedBy: string;
  jvCheckedBy: string;
  jvApprovedBy: string;
  jvNoVouchersYet: string;
  jvAdjustedBadge: string;
  jvLinkedVoucherPrefix: string;
  catAll: string;
  fieldPaymentMethod: string;
  methodCash: string;
  methodCredit: string;
  kpiOwnerCapital: string;
  kpiLivestockInvestment: string;
  kpiOperatingExpenses: string;
  kpiTotalSales: string;
  kpiLoansGiven: string;
  kpiLoansTaken: string;
  kpiCashInHand: string;
  kpiCurrentFlock: string;
  kpiInventoryValue: string;
  kpiNetAssets: string;
  includePendingPdfLabel: string;
  generatePdfAction: string;
  openingFlockLabel: string;
  deathsCountLabel: string;
  avgCostPerSheepLabel: string;
  salaryPayableLabel: string;
  advanceRecoveryLabel: string;
  outstandingAdvanceLabel: string;
  balanceSheetHeading: string;
  retainedProfitLossLabel: string;
  totalAssetsLabel: string;
  totalLiabilitiesLabel: string;
  totalOwnerEquityLabel: string;
  totalCashAvailableLabel: string;
  deathOption: string;
  recordDeathAction: string;
  recoverAdvanceAction: string;
  fieldSubCategory: string;
  subTreatment: string;
  subFeed: string;
  subFood: string;
  subFuel: string;
  subShepherdBonus: string;
  subMaintenance: string;
  subMachinery: string;
  subOther: string;
  fieldLandSubCategory: string;
  selectLandSubCategory: string;
  landSubTractor: string;
  landSubLabor: string;
  landSubWater: string;
  landSubFertilizer: string;
  landSubSeed: string;
  landSubSpray: string;
  caretakerHeader: string;
  caretakerHint: string;
  addEntryTitle: string;
  editEntryTitle: string;
  quickExpense: string;
  quickMedicine: string;
  quickAdvanceSalary: string;
  quickLivestockTrade: string;
  quickOwnerFunds: string;
  loansPageTitle: string;
  loansPayableTitle: string;
  loansReceivableTitle: string;
  loansTakenTotalLabel: string;
  loansGivenTotalLabel: string;
  loansRepaidLabel: string;
  loansRecoveredLabel: string;
  quickLoanTaken: string;
  quickLoanGiven: string;
  quickLoanRepay: string;
  quickLoanRecover: string;
  fieldPartyName: string;
  fieldSupplierName: string;
  noLoansYet: string;
  fieldCategory: string;
  fieldTitle: string;
  fieldAmount: string;
  fieldSheepCount: string;
  fieldShepherdName: string;
  fieldNote: string;
  fieldDate: string;
  attachBillPhoto: string;
  pickFromGallery: string;
  takePhotoCamera: string;
  removePhoto: string;
  photoAttached: string;
  saveEntry: string;
  updateEntry: string;
  deleteEntry: string;
  cancel: string;
  confirm: string;
  buyOption: string;
  sellOption: string;
  advanceOption: string;
  salaryOption: string;
  shepherdsHeading: string;
  addShepherd: string;
  shepherdNameHint: string;
  noShepherdsYet: string;
  totalAdvanceGiven: string;
  totalSalaryPaid: string;
  totalPaidToShepherd: string;
  payShepherdQuick: string;
  farmSettingsTitle: string;
  farmNameLabel: string;
  initialFlockLabel: string;
  backupScreenTitle: string;
  backupEveryFiveRule: string;
  entriesUntilNextBackup: string;
  backupNow: string;
  exportCsvShare: string;
  googleSheetUrlLabel: string;
  googleSheetHint: string;
  webhookUrlLabel: string;
  webhookUrlHint: string;
  webhookSaveAction: string;
  webhookSavedMsg: string;
  webhookSendAllAction: string;
  webhookSendSuccess: string;
  webhookSendError: string;
  webhookSendingText: string;
  webhookUrlMissingError: string;
  webhookLiveNotice: string;
  copyAppsScript: string;
  siaEndpointLabel: string;
  siaBucketLabel: string;
  siaTokenLabel: string;
  saveBackupConfig: string;
  lastBackupLabel: string;
  noBackupYet: string;
  pdfGeneratedSuccess: string;
  openOrSharePdf: string;
  storageInfoMenu: string;
  storageInfoTitle: string;
  storageAppFilesDirLabel: string;
  storageDatabasePathLabel: string;
  storageBackupsFolderLabel: string;
  storagePdfPublicFolderLabel: string;
  storageSnapshotCount: string;
  storagePrivateNote: string;
  copyPathAction: string;
  pathCopiedMsg: string;
  closeAction: string;
  saveSafetyBackupNow: string;
  exportBackupFile: string;
  restoreBackupFile: string;
  restoreSuccessMsg: string;
  restoreFailedMsg: string;
  autoSafetyBackupSavedMsg: string;
  backupCompletedToast: string;
  singleSourceBannerTitle: string;
  singleSourceBannerBody: string;
  dailyBackupSectionTitle: string;
  savedSnapshotsTitle: string;
  noSavedSnapshotsMsg: string;
  snapshotDownloadAction: string;
  snapshotRestoreAction: string;
  restoreReplaceModeLabel: string;
  restoreMergeModeLabel: string;
  restoreReplaceConfirmMsg: string;
  cutoffRecoveryTitle: string;
  cutoffRecoveryHint: string;
  cutoffDateTimeLabel: string;
  cutoffFoundAfterLabel: string;
  cutoffFoundBeforeLabel: string;
  cutoffFoundDec6Label: string;
  cutoffExportDec6Action: string;
  cutoffExportBeforeAction: string;
  cutoffCleanAfterAction: string;
  cutoffCleanConfirmMsg: string;
  cutoffCleanupDoneMsg: string;
  cutoffNothingFoundMsg: string;
  optionalIntegrationsTitle: string;
  googleSheetNewOnlyHint: string;
  updateAvailableTitle: string;
  updateDownloadButton: string;
  updateSourceLabel: string;
  updateSourceHint: string;
  checkUpdateNow: string;
  noUpdateAvailableMsg: string;
  dismissAction: string;
  emptyEntriesTitle: string;
  emptyEntriesBody: string;
  searchPlaceholder: string;
  recentEntries: string;
  viewReceipt: string;
  loggedByPrefix: string;
  errorInvalidAmount: string;
  errorFutureDate: string;
  errorMissingTitle: string;
  errorMissingShepherd: string;
  errorMissingParty: string;
  errorMissingSheepCount: string;
  entrySavedMessage: string;
  entryDeletedMessage: string;
  autoBackupTriggeredMsg: string;
  loadingText: string;
  retry: string;
  // Monthly Budgets
  monthlyBudgetsTitle: string;
  monthlyBudgetsMenu: string;
  setBudgetCapsAction: string;
  feedMonthlyCapLabel: string;
  medVetMonthlyCapLabel: string;
  alertThresholdLabel: string;
  budgetNoCapSetHint: string;
  budgetSpentOfCap: string;
  budgetRemainingLabel: string;
  budgetOverByLabel: string;
  budgetApproachingBadge: string;
  budgetExceededBadge: string;
  budgetOnTrackBadge: string;
  budgetSavedMsg: string;
  budgetCapHelperText: string;
  budgetApproachingAlertMsg: string;
  budgetExceededAlertMsg: string;
  budgetPageHint: string;
  budgetThisMonthExpenses: string;
  // Reports & Comments
  reportsPageTitle: string;
  openReportsBoldBtn: string;
  filterDaily: string;
  filterMonthly: string;
  filterYearly: string;
  filterCategories: string;
  filterCustom: string;
  selectedDateLabel: string;
  previousDayAction: string;
  nextDayAction: string;
  previousMonthAction: string;
  nextMonthAction: string;
  startDateLabel: string;
  endDateLabel: string;
  dateWiseBreakdownHeading: string;
  exportJsonLabel: string;
  printA4Action: string;
  runningBalanceLabel: string;
  filteredCountLabel: string;
  reportCommentsHeading: string;
  sendCommentAction: string;
  commentPlaceholder: string;
  selectEntryOptional: string;
  generalReportComment: string;
  commentSubmittedMsg: string;
  markResolvedAction: string;
  editFlaggedEntryAction: string;
  adminReplyHint: string;
  commentResolvedMsg: string;
  openCommentsCountLabel: string;
  noCommentsYet: string;
  commentResolvedBadge: string;
  // Firebase Cloud Sync
  firebaseSignInTitle: string;
  firebaseSignInSubtitle: string;
  continueWithGoogleAction: string;
  signingInLabel: string;
  firebaseSyncMenu: string;
  firebaseSignOutAction: string;
  cloudSyncedStatus: string;
  cloudSyncingStatus: string;
  cloudSyncDoneMsg: string;
  cloudSyncErrorPrefix: string;
  googleAccountConnected: string;
  continueOfflineAction: string;
  offlineModeSubtitle: string;
  offlineCloudBadge: string;
  signInCloudAction: string;
  // Sheep Counter
  navCounter: string;
  counterPageTitle: string;
  counterCountLabel: string;
  counterExpectedFlock: string;
  counterVarianceLabel: string;
  counterMatchedLabel: string;
  counterResetBtn: string;
  counterCameraBtn: string;
  counterTapPhotoHint: string;
  counterUndoMarker: string;
  counterClearMarkers: string;
  counterNoteHint: string;
  counterSaveToFileBtn: string;
  counterSavedToast: string;
  counterSaveErrorToast: string;
  counterHistoryHeading: string;
  counterNoHistoryYet: string;
  counterShareFileAction: string;
  counterPhotoAttachedLabel: string;
  counterFlockBreakdown: string;
  counterMatchBookBtn: string;
  counterUpdateFlockTitle: string;
  counterUpdateFlockHint: string;
  counterAddBornHeading: string;
  counterAddBornAction: string;
  counterOpeningFlockTitle: string;
  counterSaveOpeningAction: string;
  openingFlockUpdatedMsg: string;
  counterAdminOpeningHint: string;
  counterBornBatchesTitle: string;
  counterManageAnimalsBtn: string;
  counterOpenTradeBtn: string;
  counterVideoTitle: string;
  counterVideoHint: string;
  counterVideoMorningLabel: string;
  counterVideoReturnLabel: string;
  counterVideoPickBtn: string;
  counterVideoRecordBtn: string;
  counterVideoAnalyzing: string;
  counterVideoUseCountBtn: string;
  counterVideoClearBtn: string;
  counterVideoDiffAllReturned: string;
  counterVideoDiffMissing: string;
  counterVideoDiffExtra: string;
  counterVideoCountedDoneMsg: string;
  // Strict Role Separation, Question & Notifications
  adminSideTitle: string;
  userSideTitle: string;
  adminOnlyRestrictedMsg: string;
  userWorkspaceSubtitle: string;
  userAccountInvitedNotice: string;
  authorizedUsersLabel: string;
  authorizedUsersHint: string;
  adminEmailLabel: string;
  questionBadge: string;
  askQuestionAction: string;
  askQuestionTitle: string;
  askQuestionPlaceholder: string;
  rejectWithReasonTitle: string;
  rejectReasonPlaceholder: string;
  approveWithNoteTitle: string;
  approveNotePlaceholder: string;
  adminQuestionLabel: string;
  adminRejectionLabel: string;
  adminNoteLabel: string;
  userReplyLabel: string;
  replyAndResubmitAction: string;
  replyModalTitle: string;
  replyPlaceholder: string;
  entryQuestionSentMsg: string;
  entryResubmittedMsg: string;
  notificationsTitle: string;
  noNotificationsYet: string;
  markAllReadAction: string;
  notifApprovedTitle: string;
  notifRejectedTitle: string;
  notifQuestionTitle: string;
  notifNewEntryTitle: string;
  notifUserReplyTitle: string;
  userAddDataHeading: string;
  userMyEntriesHeading: string;
  adminPendingSectionHint: string;
  userCannotAccessAdminMsg: string;
  questionRequiredError: string;
  enterPinLoginAction: string;
  userChangePinTitle: string;
  userChangePinSubtitle: string;
  newUserPinLabel: string;
  confirmPinLabel: string;
  pinMismatchError: string;
  changeMyPinMenu: string;
  adminSetsUserPinHint: string;
  userCreatePinPrompt: string;
  resetUserPinAction: string;
  userPinResetMsg: string;
  clientUserEmailMenu: string;
  clientUserAbdullahEmailLabel: string;
  clientUserAbdullahEmailHint: string;
  extraAuthorizedEmailsLabel: string;
  clientEmailSyncedNotice: string;
  clientEmailSavedSyncMsg: string;
  userSignInEmailToSyncPrompt: string;
  userDashboardReadOnlyHint: string;
  flockPhotosTitle: string;
  flockPhotosEmpty: string;
  photoSavedMsg: string;
  photoDeletedMsg: string;
  changeDashboardBg: string;
  resetDashboardBg: string;
  dashboardBgSavedMsg: string;
  dashboardBgResetMsg: string;
  offlineNotSyncedUserWarning: string;
  offlineNotSyncedAdminWarning: string;
  signInAndSyncNowAction: string;
  offlinePinSyncWarning: string;
  googleSheetConnectedBadge: string;
  googleSheetMissingBadge: string;
  googleSheetMissingToast: string;
  googleSheetSetupHint: string;
  googleSheetInvalidUrlWarning: string;
  emailLoginHeading: string;
  emailInputLabel: string;
  passwordInputLabel: string;
  signInWithEmailAction: string;
  forgotPasswordAction: string;
  passwordResetSentMsg: string;
  emailVerificationNeededMsg: string;
  resendVerificationAction: string;
  verificationEmailSentMsg: string;
  refreshVerificationAction: string;
  emailAuthDisabledMsg: string;
  invalidEmailCredentialMsg: string;
  googleLoginEasyHint: string;
  emailLoginOptionalToggle: string;
  signUpWithEmailAction: string;
  emailSignInTabLabel: string;
  emailSignUpTabLabel: string;
  emailAlreadyInUseMsg: string;
  weakPasswordMsg: string;
  googleSignInAndroidSha1Hint: string;
  androidSha1CopyLabel: string;
  androidAppSignatureLabel: string;
  googlePopupBlockedMsg: string;
  googleAuthNetworkErrorMsg: string;
  googleAuthUnauthorizedDomainMsg: string;
  copyDomainAction: string;
  cloudSyncRetryAction: string;
  testFirebaseConnectionAction: string;
  firebaseConnectionOkMsg: string;
  firebaseConnectionFailMsg: string;
  connectSyncTitle: string;
  connectSyncMenuLabel: string;
  connectedAdminStatus: string;
  connectedUserStatus: string;
  waitingInviteTitle: string;
  waitingInviteBody: string;
  checkAdminInviteAction: string;
  copyMyGmailAction: string;
  quickConnectUserTitle: string;
  connectUserAndSyncAction: string;
  copyUserGuideAction: string;
  userInviteGuideCopiedMsg: string;
  userInviteGuideTemplate: string;
  pendingUploadsLabel: string;
  allDataSafeSyncedLabel: string;
  lastSyncedLabel: string;
  notSyncedYetLabel: string;
  uploadPendingNowAction: string;
  dualAccountStepAdmin: string;
  dualAccountStepUser: string;
  keepSingleFarmTitle: string;
  keepSingleFarmHint: string;
  todayEntriesCountLabel: string;
  keepOnlyThisFarmAction: string;
  keepSingleFarmConfirmMsg: string;
  singleFarmKeptMsg: string;
  installAndroidAppAction: string;
  installAppGuideTitle: string;
  installAppAndroidSteps: string;
  installAppIOSSteps: string;
  offlineBannerMsg: string;
  bsAssetsHeading: string;
  bsLiabilitiesHeading: string;
  bsOwnerEquityHeading: string;
  bsLivestockInventory: string;
  bsCashInHand: string;
  bsLoansReceivable: string;
  bsMachineryEquipment: string;
  bsOtherReceivables: string;
  bsLoansTaken: string;
  bsOutstandingPayables: string;
  bsOwnerCapital: string;
  bsCurrentYearProfitLoss: string;
  bsRetainedEarnings: string;
  bsEquationLabel: string;
  showEntriesAction: string;
  hideEntriesAction: string;
  filterWeekly: string;
  filterAllDates: string;
  previousWeekAction: string;
  nextWeekAction: string;
  clientApprovedBannerTitle: string;
  userOnlineLabel: string;
  userOfflineLabel: string;
  // Animal Register
  navAnimals: string;
  animalRegisterTitle: string;
  animalRegisterSubtitle: string;
  addAnimalAction: string;
  editAnimalTitle: string;
  tradeLedgerTab: string;
  animalRegisterTab: string;
  stockManagerTab: string;
  stockSectionTitle: string;
  stockSectionSubtitle: string;
  stockAddAction: string;
  stockSaleAction: string;
  stockExchangeAction: string;
  stockItemName: string;
  stockCategory: string;
  stockUnit: string;
  stockTotalQty: string;
  stockUsedQty: string;
  stockSoldQty: string;
  stockRemainingQty: string;
  stockUnitCost: string;
  stockTotalCost: string;
  stockUnitSalePrice: string;
  stockTotalRevenue: string;
  stockLeftoverBadge: string;
  stockReinvestAction: string;
  stockReinvestTitle: string;
  stockReinvestSubtitle: string;
  stockExchangeTitle: string;
  stockExchangeSubtitle: string;
  stockSurplusCash: string;
  stockDeficitCash: string;
  stockEvenExchange: string;
  stockNoItems: string;
  animalOriginLabel: string;
  originBoughtLabel: string;
  originBornLabel: string;
  originOpeningLabel: string;
  animalSexLabel: string;
  sexMaleLabel: string;
  sexFemaleLabel: string;
  animalStageLabel: string;
  stageAdultLabel: string;
  stageLambLabel: string;
  adultRamsLabel: string;
  adultEwesLabel: string;
  totalLambsLabel: string;
  maleLambsLabel: string;
  femaleLambsLabel: string;
  bornTotalLabel: string;
  bornMalesLabel: string;
  bornFemalesLabel: string;
  boughtAnimalsLabel: string;
  soldAnimalsLabel: string;
  diedAnimalsLabel: string;
  activeHerdLabel: string;
  activeMalesLabel: string;
  activeFemalesLabel: string;
  animalTagLabel: string;
  animalTagHint: string;
  animalNameLabel: string;
  animalNameHint: string;
  animalCountLabel: string;
  motherTagLabel: string;
  motherTagHint: string;
  breedColorLabel: string;
  breedColorHint: string;
  purchasePriceOptionalLabel: string;
  salePriceOptionalLabel: string;
  animalDateLabel: string;
  animalPhotoHeading: string;
  cameraButtonAction: string;
  promoteToAdultAction: string;
  markSoldAction: string;
  markDeadAction: string;
  animalStatusActive: string;
  animalStatusSold: string;
  animalStatusDead: string;
  animalFilterAll: string;
  animalSearchPlaceholder: string;
  animalEmptyTitle: string;
  animalEmptyBody: string;
  importFromTradeAction: string;
  importedAnimalsMsg: string;
  animalSavedMsg: string;
  animalPromotedMsg: string;
  animalOutcomeSavedMsg: string;
  animalDeletedMsg: string;
  outcomeCountLabel: string;
  confirmOutcomeAction: string;
  tradeSummaryCompareHint: string;
  biometricSectionTitle: string;
  biometricSectionSubtitle: string;
  biometricThumbFaceBtn: string;
  biometricCameraFaceBtn: string;
  biometricThumbPhotoBtn: string;
  biometricVerifiedBadge: string;
  biometricMethodAndroidLabel: string;
  biometricMethodWebAuthnLabel: string;
  biometricMethodCameraFaceLabel: string;
  biometricMethodThumbPhotoLabel: string;
  biometricViewPhotoBtn: string;
  biometricClearBtn: string;
  biometricEnterShepherdFirst: string;
  biometricCaptureBtn: string;
  biometricFlipCameraBtn: string;
  biometricNotAvailableFallback: string;
  biometricCancelledMsg: string;
  biometricCameraErrorMsg: string;
  biometricUnverifiedHint: string;
  // Shepherd Profile Management (Register, Edit Name/CNIC/Phone, Delete)
  manageShepherdsMenu: string;
  manageShepherdsTitle: string;
  manageShepherdsSubtitle: string;
  registerShepherdAction: string;
  registerShepherdTitle: string;
  editShepherdTitle: string;
  editShepherdAction: string;
  deleteShepherdTitle: string;
  deleteShepherdAction: string;
  deleteShepherdConfirmMsg: string;
  deleteShepherdLedgerKeepNote: string;
  shepherdCnicLabel: string;
  shepherdCnicHint: string;
  shepherdPhoneLabel: string;
  shepherdPhoneHint: string;
  shepherdFatherNameLabel: string;
  shepherdFatherNameHint: string;
  shepherdFixedSalaryLabel: string;
  shepherdFixedSalaryHint: string;
  shepherdTakenLabel: string;
  shepherdBalanceLabel: string;
  shepherdCountLabel: string;
  shepherdDirectorySearchHint: string;
  shepherdNoDetailsHint: string;
  shepherdAlreadyExistsMsg: string;
  shepherdRegisteredMsg: string;
  shepherdUpdatedMsg: string;
  shepherdDeletedMsg: string;
  shepherdFormerLedgerHeading: string;
  shepherdReRegisterAction: string;
  shepherdPhotoHeading: string;
  shepherdPhotoAddCamera: string;
  shepherdPhotoAddGallery: string;
  shepherdPhotoRemove: string;
  shepherdPhotoNone: string;
  salaryAdviceTitle: string;
  salaryAdviceAction: string;
  salaryAdvicePrintA4: string;
  salaryAdviceSlipNo: string;
  salaryAdviceDate: string;
  salaryAdvicePeriod: string;
  shepherdFixedSalary: string;
  shepherdBonus: string;
  shepherdAdvanceTaken: string;
  shepherdDeductions: string;
  shepherdNetSalary: string;
  salaryAdviceGross: string;
  salaryAdviceNetPayable: string;
  salaryAdviceOutstandingAdvance: string;
  salaryAdviceRecentEntries: string;
  salaryAdviceShepherdSignature: string;
  salaryAdviceAdminSignature: string;
  salaryAdviceShareWhatsApp: string;
  salaryAdviceCopied: string;
  shepherdFatherPrefix: string;
  shepherdAdminOnlyEditNote: string;
}

export const sindhiStrings: AppStrings = {
  appTitle: 'رڍن جو حساب ڪتاب',
  appSubtitle: 'رڍون سنڀال، خرچ ۽ مال جو کاتو',
  currencyPrefix: 'PKR',
  pinSetupTitle: 'ايڊمن ۽ سنڀاليندڙ جو PIN سيٽ ڪريو',
  pinSetupSubtitle:
    'ايڊمن وٽ مڪمل اختيار ھوندو، جڏھن ته سنڀاليندڙ خرچ، مال خريد/وڪرو ۽ ڌراڙ پگھار لکي سگھندو ۽ رپورٽس تي ڪمينٽ موڪلي سگھندو.',
  adminPinLabel: 'ايڊمن PIN (گھٽ ۾ گھٽ 4 انگ)',
  caretakerPinLabel: 'سنڀاليندڙ PIN (الڳ 4+ انگ)',
  savePinsAction: 'PIN محفوظ ڪريو ۽ شروع ڪريو',
  pinUnlockTitle: 'FlockLedger کولو',
  pinUnlockSubtitle: 'ايڊمن يا سنڀاليندڙ جو PIN لکو',
  enterPinHint: 'PIN ڪوڊ لکو',
  unlockAction: 'کوليو',
  invalidPinError: 'غلط PIN ڪوڊ! مھرباني ڪري صحيح PIN لکو.',
  pinLengthError: 'PIN گھٽ ۾ گھٽ 4 انگن جو ھجڻ گھرجي',
  pinDuplicateError: 'ايڊمن ۽ سنڀاليندڙ جا PIN الڳ الڳ ھجڻ گھرجن',
  switchUserLock: 'يوزر تبديل ڪريو / لاڪ',
  changePinsMenu: 'PIN ڪوڊ تبديل ڪريو',
  pinsUpdatedMsg: 'نئون PIN ڪوڊ محفوظ ٿي ويو',
  caretakerRestrictedHint:
    'سنڀاليندڙ خرچ، علاج، مال خريد/وڪرو ۽ ڌراڙ پگھار داخل ڪري سگھي ٿو. ايڊمن جي منظوري کان پوءِ کاتي ۾ شامل ٿيندو.',
  menuTitle: 'مينيو',
  languageLabel: 'ٻولي تبديل ڪريو',
  switchToEnglish: 'English',
  switchToSindhi: 'سنڌي',
  themeLabel: 'اسڪرين جو رنگ',
  darkMode: 'اوندھ (رات)',
  lightMode: 'روشني (ڏينھن)',
  roleModeLabel: 'استعمال جو طريقو',
  adminMode: 'ايڊمن (مڪمل اختيار)',
  caretakerMode: 'سنڀاليندڙ (محدود موڊ)',
  adminOnlyTag: 'فقط ايڊمن',
  downloadPdfReport: 'PDF سمري رپورٽ',
  backupSettingsMenu: 'ڊيٽا ۽ روزانو بيڪ اپ',
  farmTeamMenu: 'فارم سيٽنگ',
  autoBackupCounter: 'ڊيٽا ۽ روزانو بيڪ اپ',
  navFundflow: 'ڊيشبورڊ',
  navBudget: 'بجيٽ',
  navLedger: 'خرچ',
  navTrade: 'واپار',
  navSalaries: 'ڌراڙ کاتو',
  navMedical: 'علاج',
  navLoans: 'لون (قرض)',
  navSuppliers: 'سپلائر کاتو',
  navReports: 'رپورٽس',
  pendingApprovalBadge: 'منظوري جي انتظار ۾',
  approvedBadge: 'منظور ٿيل',
  rejectedBadge: 'رد ٿيل',
  pendingApprovalsHeading: 'ايڊمن منظوري لاءِ التوا ۾ (%d)',
  approveAction: 'منظور ڪريو',
  rejectAction: 'رد ڪريو',
  entryPendingMsg: 'داخلا ايڊمن جي منظوري لاءِ موڪلي وئي',
  entryApprovedMsg: 'داخلا منظور ٿي کاتي ۾ شامل ٿي وئي',
  entriesApprovedBulkMsg: '%d داخلائون منظور ٿيون ۽ کاتي ۾ شامل ٿيون',
  approveAllPendingAction: 'سڀ منظور ڪريو',
  approveAllPendingConfirm: 'سڀ انتظار وارين داخلائن کي منظور ڪري کاتي ۾ شامل ڪجي؟',
  entryRejectedMsg: 'داخلا رد ڪئي وئي',
  ownerFundsReceived: 'مالڪ کان مليل',
  totalSpent: 'ڪل خرچ',
  remainingBalance: 'باقي بچيل رقم',
  livestockSales: 'مال وڪرو',
  livestockBought: 'مال خريد',
  currentFlock: 'موجوده مال',
  sheepUnit: 'رڍون',
  generalExpenses: 'فارم جا خرچ',
  medicineAndVet: 'دوائون ۽ ڊاڪٽر',
  shepherdAdvances: 'ڌراڙ ايڊوانس',
  shepherdSalaries: 'ڌراڙ پگھار',
  catExpense: 'فارم خرچ',
  catLandExpense: 'زمين خرچ',
  catMedicineVet: 'دوائون ۽ علاج',
  catLivestockBuy: 'مال خريد',
  catLivestockSell: 'مال وڪرو',
  catLivestockDeath: 'رڍ فوت',
  catShepherdAdvance: 'ڌراڙ ايڊوانس',
  catAdvanceRecovery: 'ايڊوانس واپسي',
  catShepherdSalary: 'ڌراڙ پگھار',
  catOwnerFunds: 'مالڪ کان پئيسا',
  catOtherIncome: 'ٻي آمدني',
  catLandIncome: 'زمين آمدني',
  catLoanTaken: 'قرض ورتو',
  catLoanGiven: 'قرض ڏنو',
  catLoanRepay: 'قرض واپسي ادا',
  catLoanRecover: 'قرض وصولي',
  catSupplierPayment: 'سپلائر ادائيگي',
  catJournalVoucher: 'جرنل واؤچر (JV)',
  navJournalVouchers: 'جرنل واؤچر (JV)',
  jvTitle: 'جرنل واؤچر (JV)',
  jvSubtitle: 'انٽري درستگي، کاتو تبديلي يا منسوخيءَ جو رسمي واؤچر',
  jvNumberLabel: 'واؤچر نمبر',
  jvDateLabel: 'واؤچر جي تاريخ',
  jvTypeLabel: 'اڊجسٽمينٽ جو قسم',
  jvOriginalEntryLabel: 'اصل انٽري ريفرنس',
  jvAdjustmentAmountLabel: 'اڊجسٽمينٽ رقم',
  jvDebitHeadLabel: 'ڊيبٽ کاتو (Debit Head)',
  jvCreditHeadLabel: 'ڪريڊٽ کاتو (Credit Head)',
  jvNarrationLabel: 'سبب ۽ وضاحتي نوٽ (Narration)',
  jvNarrationPlaceholder: 'هن اڊجسٽمينٽ جو باقاعدي سبب ۽ تفصيل لکو...',
  jvAttachSlipLabel: 'واؤچر سلپ / دستاويز فوٽو (اختياري)',
  jvSaveAction: 'جرنل واؤچر محفوظ ڪريو',
  jvCreateAction: '+ نئون جرنل واؤچر ٺاھيو',
  jvAdjustEntryAction: 'جرنل واؤچر اڊجسٽ (JV Adjust)',
  jvPrintAction: 'A4 واؤچر پرنٽ / PDF',
  jvShareWhatsAppAction: 'WhatsApp تي موڪليو',
  jvSuccessToast: 'جرنل واؤچر ڪاميابي سان پوسٽ ڪيو ويو!',
  jvTypeAmountAdjustment: 'رقم ۾ درستگي (Amount Correction)',
  jvTypeHeadTransfer: 'کاتو / ڪيٽيگري تبديلي (Head Transfer)',
  jvTypeEntryReversal: 'مڪمل منسوخي / واپسي (Entry Reversal)',
  jvTypeShepherdOffset: 'ڌراڙ حساب سيٽنگ (Shepherd Offset)',
  jvTypeDiscountAllowance: 'رعايت / ڪٽوتي (Discount / Rebate)',
  jvTypeGeneralAdjustment: 'عام جرنل واؤچر (General JV)',
  jvTotalCount: 'ڪل واؤچر',
  jvTotalAdjusted: 'ڪل اڊجسٽ ٿيل رقم',
  jvReversalsCount: 'منسوخ ٿيل واؤچر',
  jvTransfersCount: 'هيڊ تبديليون',
  jvPreparedBy: 'تيار ڪندڙ (Prepared By)',
  jvCheckedBy: 'جاچيندڙ (Checked By)',
  jvApprovedBy: 'منظور ڪندڙ (Approved By)',
  jvNoVouchersYet: 'اڃا تائين ڪو به جرنل واؤچر ناهي ٺاهيو ويو.',
  jvAdjustedBadge: 'JV اڊجسٽ ٿيل',
  jvLinkedVoucherPrefix: 'واؤچر:',
  catAll: 'سڀ',
  fieldPaymentMethod: 'ادائيگي جو طريقو',
  methodCash: 'نقد (Cash)',
  methodCredit: 'اوڌر (Credit)',
  kpiOwnerCapital: 'مالڪ جي موڙي',
  kpiLivestockInvestment: 'مال خريداري موڙي',
  kpiOperatingExpenses: 'آپريٽنگ خرچ',
  kpiTotalSales: 'ڪل مال وڪرو',
  kpiLoansGiven: 'ڏنل قرض',
  kpiLoansTaken: 'ورتل قرض',
  kpiCashInHand: 'ھٿ ۾ نقد',
  kpiCurrentFlock: 'موجوده مال',
  kpiInventoryValue: 'مال جي ماليت',
  kpiNetAssets: 'خالص اثاثا',
  includePendingPdfLabel: 'رپورٽ ۾ التوا واريون داخلائون الڳ شامل ڪريو',
  generatePdfAction: 'PDF / پرنٽ تيار ڪريو',
  openingFlockLabel: 'شروعاتي مال',
  deathsCountLabel: 'فوت ٿيل',
  avgCostPerSheepLabel: 'في رڍ سراسري',
  salaryPayableLabel: 'باقي پگھار',
  advanceRecoveryLabel: 'ايڊوانس وصولي',
  outstandingAdvanceLabel: 'باقي ايڊوانس',
  balanceSheetHeading: 'اثاثا، ذميواريون ۽ مالڪ جو حصو',
  retainedProfitLossLabel: 'خالص منافعو / نقصان',
  totalAssetsLabel: 'ڪل اثاثا',
  totalLiabilitiesLabel: 'ڪل ذميواريون',
  totalOwnerEquityLabel: 'مالڪ جو حصو',
  totalCashAvailableLabel: 'ڪل دستياب نقد',
  deathOption: 'فوت ٿيل',
  recordDeathAction: 'فوتگي لکو',
  recoverAdvanceAction: 'ايڊوانس وصولي',
  fieldSubCategory: 'فارم خرچ جو ذيلي قسم',
  subTreatment: 'علاج (Treatment)',
  subFeed: 'چارو ۽ داڻو (Feed)',
  subFood: 'ماني خرچ (Food)',
  subFuel: 'فيوئل (Fuel)',
  subShepherdBonus: 'شيفرڊ بونس (Shepherd Bonus)',
  subMaintenance: 'فارم مرمت',
  subMachinery: 'مشينري',
  subOther: 'ٻيو خرچ',
  fieldLandSubCategory: 'زمين خرچ جو ذيلي قسم',
  selectLandSubCategory: '-- زمين خرچ جو قسم چونڊيو --',
  landSubTractor: 'ٽريڪٽر',
  landSubLabor: 'مزدوري',
  landSubWater: 'پاڻي',
  landSubFertilizer: 'ڀاڻ',
  landSubSeed: 'ٻج',
  landSubSpray: 'اسپري',
  caretakerHeader: 'سنڀاليندڙ داخلا',
  caretakerHint:
    'فارم خرچ، علاج، مال خريد/وڪرو ۽ ڌراڙ پگھار لکو، يا رپورٽس ڏسي غلطي جي درستگي لاءِ ڪمينٽ موڪليو.',
  addEntryTitle: 'نئين داخلا شامل ڪريو',
  editEntryTitle: 'داخلا تبديل ڪريو',
  quickExpense: 'فارم خرچ',
  quickMedicine: 'دوائون / ڊاڪٽر',
  quickAdvanceSalary: 'ڌراڙ ايڊوانس / پگھار',
  quickLivestockTrade: 'مال خريد / وڪرو',
  quickOwnerFunds: 'مالڪ کان پئيسا',
  loansPageTitle: 'لون / قرض جو کاتو',
  loansPayableTitle: 'باقي قرض ڏيڻو (ورتل)',
  loansReceivableTitle: 'باقي قرض وٺڻو (ڏنل)',
  loansTakenTotalLabel: 'ڪل ورتل',
  loansGivenTotalLabel: 'ڪل ڏنل',
  loansRepaidLabel: 'واپس ڪيل',
  loansRecoveredLabel: 'وصول ٿيل',
  quickLoanTaken: 'قرض ورتو',
  quickLoanGiven: 'قرض ڏنو',
  quickLoanRepay: 'قرض واپس ڪيو',
  quickLoanRecover: 'قرض وصول ڪيو',
  fieldPartyName: 'ماڻھو يا پارٽي جو نالو',
  fieldSupplierName: 'سپلائر جو نالو',
  noLoansYet: 'اڃا تائين ڪو به لون يا قرض رڪارڊ ناهي.',
  fieldCategory: 'قسم',
  fieldTitle: 'تفصيل (مثال: چارو، گاهه، دوا)',
  fieldAmount: 'رقم (PKR)',
  fieldSheepCount: 'رڍن جو تعداد',
  fieldShepherdName: 'ڌراڙ جو نالو',
  fieldNote: 'وڌيڪ نوٽ (اختياري)',
  fieldDate: 'تاريخ',
  attachBillPhoto: 'بل يا تصوير لڳايو',
  pickFromGallery: 'تصوير چونڊيو',
  takePhotoCamera: 'ڪيمرا سان',
  removePhoto: 'تصوير هٽايو',
  photoAttached: 'بل جي تصوير لڳل آهي',
  saveEntry: 'محفوظ ڪريو',
  updateEntry: 'تبديلي محفوظ ڪريو',
  deleteEntry: 'ڊليٽ ڪريو',
  cancel: 'رد ڪريو',
  confirm: 'تصديق',
  buyOption: 'ورتو (خريد)',
  sellOption: 'وڪرو ڪيو',
  advanceOption: 'ايڊوانس',
  salaryOption: 'پگھار',
  shepherdsHeading: 'ڌراڙن جو حساب',
  addShepherd: 'ڌراڙ شامل ڪريو',
  shepherdNameHint: 'نئون ڌراڙ جو نالو',
  noShepherdsYet: 'اڃا تائين ڪنهن به ڌراڙ جو رڪارڊ ناهي.',
  totalAdvanceGiven: 'ڪل ايڊوانس',
  totalSalaryPaid: 'ڪل پگھار',
  totalPaidToShepherd: 'مجموعي ادا ڪيل',
  payShepherdQuick: 'ادائيگي لکو',
  farmSettingsTitle: 'فارم سيٽنگ',
  farmNameLabel: 'فارم جو نالو',
  initialFlockLabel: 'شروعاتي رڍن جو تعداد',
  backupScreenTitle: 'ڊيٽا ۽ روزانو بيڪ اپ',
  backupEveryFiveRule: 'Firebase Firestore توھان جي اڪيلي اصلي لائيو ڊيٽابيس آھي. روزانو ھڪ بيڪ اپ سنيپ شاٽ پاڻمرادو محفوظ ٿيندو آھي.',
  entriesUntilNextBackup: 'روزانو بيڪ اپ تيار آھي',
  backupNow: 'روزانو بيڪ اپ سيو ڪريو',
  exportCsvShare: 'Excel / XLSX ڊائونلوڊ',
  googleSheetUrlLabel: 'Google Apps Script Web App URL (صرف نئين ڊيٽا لاءِ)',
  googleSheetHint: 'گوگل شيٽ Apps Script جو URL هتي لڳايو',
  webhookUrlLabel: 'ويب ھڪ يو آر ايل (Webhook URL)',
  webhookUrlHint: 'ايڊ، ايڊٽ يا ڊليٽ تي لائيو ڊيٽا موڪلڻ لاءِ HTTP يا HTTPS ويب ھڪ لنڪ داخل ڪريو.',
  webhookSaveAction: 'ويب ھڪ محفوظ ڪريو',
  webhookSavedMsg: 'ويب ھڪ يو آر ايل ڪاميابي سان محفوظ ٿي وئي.',
  webhookSendAllAction: 'سمورو ڊيٽا موڪليو (Send All Data)',
  webhookSendSuccess: 'سمورو ڊيٽا ۽ ڊيش بورڊ ٽوٽل ڪاميابي سان ويب ھڪ ڏانھن موڪليو ويو!',
  webhookSendError: 'ويب ھڪ ڏانھن ڊيٽا موڪلڻ ۾ ناڪامي',
  webhookSendingText: 'ڊيٽا موڪلجي رھيو آھي...',
  webhookUrlMissingError: 'مھرباني ڪري پھريان ويب ھڪ يو آر ايل محفوظ ڪريو.',
  webhookLiveNotice: 'لائيو ويب ھڪ فعال آھي: ڪنھن به يوزر (ايڊمن يا ڪيئرٽيڪر) پاران انٽري شامل، تبديل يا ڊليٽ ڪرڻ تي فوري پوسٽ ٿيندي.',
  copyAppsScript: 'Google Sheet Script ڪاپي ڪريو',
  siaEndpointLabel: 'Sia Storage (renterd) URL',
  siaBucketLabel: 'Sia Bucket جو نالو',
  siaTokenLabel: 'Sia پاسورڊ / API ٽوڪن',
  saveBackupConfig: 'سيٽنگ محفوظ ڪريو',
  lastBackupLabel: 'آخري بيڪ اپ',
  noBackupYet: 'اڃا تائين ڪو به بيڪ اپ ناهي ٿيو',
  pdfGeneratedSuccess: 'رپورٽ پرنٽ / PDF تيار آهي!',
  openOrSharePdf: 'پرنٽ / PDF محفوظ ڪريو',
  storageInfoMenu: 'ڊيٽا اسٽوريج تفصيل',
  storageInfoTitle: 'Android ۽ Firebase اسٽوريج تفصيل',
  storageAppFilesDirLabel: 'Android ايپ لوڪل ڪيش (صرف آف لائن)',
  storageDatabasePathLabel: 'Firebase Firestore (اصلي لائيو ڊيٽابيس)',
  storageBackupsFolderLabel: 'محفوظ روزانا بيڪ اپ سنيپ شاٽس',
  storagePdfPublicFolderLabel: 'A4 پرنٽ ۽ PDF ايڪسپورٽ',
  storageSnapshotCount: '%d محفوظ روزانا / پراڻا بيڪ اپ سنيپ شاٽس',
  storagePrivateNote:
    'Firebase Firestore توھان جي اڪيلي اصلي لائيو ڊيٽابيس آھي. لوڪل ڪيش صرف آف لائن وقت لاءِ آھي، ۽ ڊليٽ ڪيل پراڻيون اينٽريون ڪڏھن بہ واپس ايپ ۾ نہ اينديون. Google Sheet صرف نئين ايڊمن ڊيٽا رکندي، ايپ ۾ واپس نہ ايندي.',
  copyPathAction: 'ڪاپي ڪريو',
  pathCopiedMsg: 'ڪاپي ٿي ويو!',
  closeAction: 'بند ڪريو',
  saveSafetyBackupNow: 'محفوظ بيڪ اپ فائل سيو ڪريو',
  exportBackupFile: 'مڪمل روزانو بيڪ اپ (.json)',
  restoreBackupFile: 'بيڪ اپ بحال ڪريو (.json)',
  restoreSuccessMsg: '%d فارم ۽ %d اينٽريون ڪاميابي سان بحال ٿي ويون!',
  restoreFailedMsg: 'بيڪ اپ فائل پڙهڻ يا بحال ڪرڻ ۾ مسئلو آيو.',
  autoSafetyBackupSavedMsg: 'محفوظ روزانو JSON بيڪ اپ ڊائونلوڊ ٿي ويو!',
  backupCompletedToast: 'بيڪ اپ مڪمل:',
  singleSourceBannerTitle: 'اڪيلو اصلي ذريعو: Firebase Firestore',
  singleSourceBannerBody:
    'ايپ صرف Firebase کي اصلي لائيو ڊيٽابيس مڃي ٿي. ڊليٽ ڪيل پراڻيون اينٽريون ڪلائنٽ يا ڪيش مان واپس نہ اينديون. Google Sheet صرف نئين ڊيٽا محفوظ ڪندي، واپس ايپ ۾ نہ ايندي.',
  dailyBackupSectionTitle: 'روزانو بيڪ اپ ۽ بحالي',
  savedSnapshotsTitle: 'ايپ ۾ موجود روزانا / پراڻا بيڪ اپ (%d)',
  noSavedSnapshotsMsg: 'اڃا تائين ڪو بہ محفوظ بيڪ اپ سنيپ شاٽ ناھي مليو.',
  snapshotDownloadAction: 'ڊائونلوڊ (.json)',
  snapshotRestoreAction: 'ھي بحال ڪريو',
  restoreReplaceModeLabel: 'صاف بحالي (موجودہ ڊيٽا ھٽائي صرف فائل واري ڊيٽا رکو)',
  restoreMergeModeLabel: 'ملايو (صرف موجودہ سان شامل ڪريو)',
  restoreReplaceConfirmMsg:
    'صاف بحالي سان موجودہ اضافي اينٽريون Firebase مان ختم ٿي وينديون ۽ صرف بيڪ اپ فائل واريون اينٽريون رھنديون. پڪ آھي؟',
  cutoffRecoveryTitle: 'تاريخ وار ڊيٽا ڊائونلوڊ ۽ صفائي',
  cutoffRecoveryHint:
    'هيٺ ڏنل تاريخ ۽ وقت موجب اينٽري جي تاريخ (Entry Date) تان ڊيٽا ڊائونلوڊ يا صاف ڪئي ويندي آھي. صفائي کان پھريان پورو بيڪ اپ پاڻمرادو ڊائونلوڊ ٿيندو.',
  cutoffDateTimeLabel: 'تاريخ ۽ وقت چونڊيو (مثال 6 ڊسمبر 23:59 تائين)',
  cutoffFoundAfterLabel: 'ھن وقت کان پوءِ جي تاريخ واريون اينٽريون: %d | جانور: %d',
  cutoffFoundBeforeLabel: 'ھن وقت تائين (ان کان اڳ) مليل اينٽريون: %d | جانور: %d',
  cutoffFoundDec6Label: 'تاريخ %s جون مليل اينٽريون: %d | جانور: %d',
  cutoffExportDec6Action: 'تاريخ جي ڊيٽا ڊائونلوڊ (.json)',
  cutoffExportBeforeAction: 'تاريخ تائين جي ڊيٽا ڊائونلوڊ (.json)',
  cutoffCleanAfterAction: 'ھن تاريخ کان پوءِ جون اينٽريون هٽايو',
  cutoffCleanConfirmMsg:
    'توهان جي موجوده ڊيٽا جو پورو JSON بيڪ اپ پھريان ڊائونلوڊ ٿيندو، پوءِ %d اينٽريون ۽ %d جانور جيڪي چونڊيل تاريخ/وقت کان پوءِ جا آھن، Firebase ۽ ايپ مان هٽايا ويندا. پڪ آھي؟',
  cutoffCleanupDoneMsg: 'صفائي مڪمل: %d اينٽريون ۽ %d جانور Firebase مان هٽايا ويا.',
  cutoffNothingFoundMsg: 'چونڊيل تاريخ/وقت کان پوءِ ڪا بہ اينٽري نہ ملي.',
  optionalIntegrationsTitle: 'اختياري: Google Sheet (فقط نئين ڊيٽا) ۽ App Update',
  googleSheetNewOnlyHint:
    'Google Sheet صرف نئين منظور ٿيل ايڊمن ڊيٽا محفوظ ڪندي (ون وي). ايپ مان ڊليٽ ڪيل رڪارڊ شيٽ مان بہ نہ ڊليٽ ٿيندا ۽ نہ ئي شيٽ جي ڊيٽا ايپ ۾ واپس ايندي.',
  updateAvailableTitle: 'نئين ايپ اپڊيٽ موجود آهي (%s)',
  updateDownloadButton: 'رليز صفحو کوليو',
  updateSourceLabel: 'App Update Source (GitHub Repo / URL)',
  updateSourceHint: 'مثال: alambaba/flockledger-1 يا JSON URL',
  checkUpdateNow: 'نئين اپڊيٽ چيڪ ڪريو',
  noUpdateAvailableMsg: 'توهان وٽ اڳ ئي تازي اپڊيٽ موجود آهي.',
  dismissAction: 'ٺيڪ آهي',
  emptyEntriesTitle: 'اڃا تائين ڪا به داخلا ناهي',
  emptyEntriesBody: 'شروع ڪرڻ لاءِ ھيٺ + بٽڻ دٻائي خرچ، مال يا قرض لکو.',
  searchPlaceholder: 'تفصيل يا نالي سان ڳوليو...',
  recentEntries: 'تازيون داخلائون',
  viewReceipt: 'بل ڏسو',
  loggedByPrefix: 'داخلا:',
  errorInvalidAmount: 'مھرباني ڪري صحيح رقم لکو',
  errorFutureDate: 'تاريخ ايندڙ ڏينھن (مستقبل) جي نٿي ٿي سگھي',
  errorMissingTitle: 'تفصيل لکڻ ضروري آھي',
  errorMissingShepherd: 'ڌراڙ جو نالو چونڊيو يا لکو',
  errorMissingParty: 'پارٽي يا ماڻھو جو نالو لکو',
  errorMissingSheepCount: 'رڍن جو تعداد لکو',
  entrySavedMessage: 'داخلا ڪاميابي سان محفوظ ٿي وئي',
  entryDeletedMessage: 'داخلا ڊليٽ ڪئي وئي',
  autoBackupTriggeredMsg: '5 اينٽريون مڪمل! آٽو بيڪ اپ شروع ڪيو ويو.',
  loadingText: 'ڊيٽا لوڊ پئي ٿئي...',
  retry: 'ٻيھر ڪوشش',
  monthlyBudgetsTitle: 'ماھوار بجيٽ ۽ حدون',
  monthlyBudgetsMenu: 'ماھوار بجيٽ حدون',
  setBudgetCapsAction: 'حد مقرر ڪريو',
  feedMonthlyCapLabel: 'چارو ۽ داڻو (Feed) ماھوار حد',
  medVetMonthlyCapLabel: 'دوائون ۽ علاج (Med & Vet) ماھوار حد',
  alertThresholdLabel: 'خبرداري الرٽ جي حد',
  budgetNoCapSetHint: 'اڃا تائين حد مقرر نه آھي — الرٽ حاصل ڪرڻ لاءِ ماھوار حد مقرر ڪريو.',
  budgetSpentOfCap: 'ھن مھيني %s خرچ (حد %s)',
  budgetRemainingLabel: 'باقي: %s',
  budgetOverByLabel: 'حد کان وڌيڪ: %s',
  budgetApproachingBadge: 'حد جي ويجهو',
  budgetExceededBadge: 'حد کان وڌي ويو',
  budgetOnTrackBadge: 'حد اندر',
  budgetSavedMsg: 'ماھوار بجيٽ حدون محفوظ ٿي ويون',
  budgetCapHelperText: 'مھيني جي حد ختم ڪرڻ لاءِ 0 لکو يا خالي ڇڏيو.',
  budgetApproachingAlertMsg: 'خبردار: %s جو ماھوار خرچ مقرر حد جي %d%% تائين پھچي ويو آھي!',
  budgetExceededAlertMsg: 'الرٽ: %s جو ماھوار خرچ (%s) مقرر حد کان وڌي ويو آھي!',
  budgetPageHint:
    'ھر مھيني چارو ۽ علاج جي خرچن تي نظر رکو. جڏھن خرچ مقرر حد جي ويجھو پھچي ته فوري الرٽ ملندو.',
  budgetThisMonthExpenses: 'ھن مھيني جون چارو ۽ علاج داخلائون',
  reportsPageTitle: 'رپورٽس ۽ تاريخ وار ڊيٽا',
  openReportsBoldBtn: 'رپورٽس ۽ تاريخ وار ڊيٽا',
  filterDaily: 'تاريخ وار',
  filterMonthly: 'ماھوار',
  filterYearly: 'ساليانو',
  filterCategories: 'ڪيٽيگري',
  filterCustom: 'مخصوص تاريخ',
  selectedDateLabel: 'تاريخ چونڊيو',
  previousDayAction: 'پويون ڏينھن',
  nextDayAction: 'اڳيون ڏينھن',
  previousMonthAction: 'پويون',
  nextMonthAction: 'اڳيون',
  startDateLabel: 'شروعاتي تاريخ',
  endDateLabel: 'آخري تاريخ',
  dateWiseBreakdownHeading: 'Firebase تان تاريخ وار تفصيل (%d ڏينھن)',
  exportJsonLabel: 'JSON ڊائونلوڊ',
  printA4Action: 'A4 پرنٽ ڪريو',
  runningBalanceLabel: 'نقد بيلنس',
  filteredCountLabel: '%d داخلائون',
  reportCommentsHeading: 'غلطي يا تبديلي لاءِ ڪمينٽس',
  sendCommentAction: 'ايڊمن کي ڪمينٽ موڪليو',
  commentPlaceholder: 'جيڪا غلطي يا تبديلي ڪرائڻي آھي ھتي لکو...',
  selectEntryOptional: 'داخلا چونڊيو (اختياري)',
  generalReportComment: 'عام رپورٽ بابت',
  commentSubmittedMsg: 'توھان جو ڪمينٽ ايڊمن ڏانھن موڪليو ويو!',
  markResolvedAction: 'درست / حل ٿيو',
  editFlaggedEntryAction: 'داخلا درست ڪريو',
  adminReplyHint: 'ايڊمن جو جواب (اختياري)',
  commentResolvedMsg: 'ڪمينٽ حل قرار ڏنو ويو',
  openCommentsCountLabel: '%d نوان ڪمينٽ',
  noCommentsYet: 'اڃا تائين ڪو به ڪمينٽ ناهي.',
  commentResolvedBadge: 'حل ٿيل',
  firebaseSignInTitle: 'Firebase ڪلائوڊ سائن ان',
  firebaseSignInSubtitle:
    'توھان جي فارم جو رڪارڊ Firebase تي محفوظ رکڻ لاءِ گوگل سان سائن ان ڪريو. برائوزر ۾ موجود پراڻو رڪارڊ مڪمل سلامت رھندو.',
  continueWithGoogleAction: 'Google سان سائن ان ڪريو',
  signingInLabel: 'سائن ان پيو ٿئي...',
  firebaseSyncMenu: 'Firebase سنڪ ھاڻي',
  firebaseSignOutAction: 'Google سائن آئوٽ',
  cloudSyncedStatus: 'Firebase تي محفوظ',
  cloudSyncingStatus: 'Firebase سنڪ پيو ٿئي...',
  cloudSyncDoneMsg: 'Firebase سنڪ مڪمل: %d اپلوڊ، %d ڊائونلوڊ.',
  cloudSyncErrorPrefix: 'Firebase سنڪ مسئلو:',
  googleAccountConnected: 'گوگل اڪائونٽ:',
  continueOfflineAction: 'بغير سائن ان برائوزر تي هلايو',
  offlineModeSubtitle:
    'توهان جو سمورو رڪارڊ هن برائوزر ۾ محفوظ رهندو. جڏهن چاهيو مٿي مينيو مان گوگل سان سنڪ ڪري سگهو ٿا.',
  offlineCloudBadge: 'آف لائن موڊ (مقامي اسٽوريج)',
  signInCloudAction: 'Google ڪلائوڊ سائن ان',
  navCounter: 'رڍ ڳڻپ',
  counterPageTitle: 'رڍن جي ڳڻپ ۽ فوٽو',
  counterCountLabel: 'ڳڻيل رڍون',
  counterExpectedFlock: 'رجسٽر مطابق رڍون',
  counterVarianceLabel: 'فرق:',
  counterMatchedLabel: 'مڪمل برابر',
  counterResetBtn: 'ري سيٽ',
  counterCameraBtn: 'فوٽو اپلوڊ / ڪيمرا',
  counterTapPhotoHint: 'فوٽو تي هر رڍ تي ڪلڪ ڪري ڳڻپ جو نشان لڳايو',
  counterUndoMarker: 'آخري نشان هٽايو',
  counterClearMarkers: 'نشان صاف ڪريو',
  counterNoteHint: 'واڙو / هنڌ يا نوٽ لکو (اختياري)',
  counterSaveToFileBtn: 'نتيجو تاريخ ۽ وقت سان فائل ۾ محفوظ ڪريو',
  counterSavedToast: 'ڳڻپ جو نتيجو تاريخ ۽ وقت سان محفوظ ٿي ويو!',
  counterSaveErrorToast: 'ڳڻپ جي فائل محفوظ نه ٿي سگهي',
  counterHistoryHeading: 'محفوظ ڪيل ڳڻپ جون فائلون',
  counterNoHistoryYet: 'اڃا تائين ڪا به ڳڻپ محفوظ ناهي ڪئي وئي.',
  counterShareFileAction: 'فائل ڊائونلوڊ',
  counterPhotoAttachedLabel: 'فوٽو شامل آھي',
  counterFlockBreakdown: 'شروعاتي: {o} · خريد: {b} · ڄاول: +{n} · وڪرو: {s} · فوت: {d}',
  counterMatchBookBtn: 'رجسٽر جيترو',
  counterUpdateFlockTitle: 'رجسٽر رڍون اپڊيٽ ڪريو (واڌارو / گھٽتائي)',
  counterUpdateFlockHint:
    'جيڪڏھن ڌڻ ۾ نوان ٻچا ڄمڻ يا ٻئي سبب سان رڍون وڌيون آھن يا گھٽيون آھن تہ ھتان فوري اپڊيٽ ڪريو.',
  counterAddBornHeading: 'ڄمڻ يا واڌو رڍون شامل ڪريو',
  counterAddBornAction: 'ڌڻ ۾ شامل ڪريو',
  counterOpeningFlockTitle: 'شروعاتي رڍن جو تعداد (ايڊمن)',
  counterSaveOpeningAction: 'تعداد محفوظ ڪريو',
  openingFlockUpdatedMsg: 'شروعاتي رڍن جو تعداد اپڊيٽ ٿي ويو',
  counterAdminOpeningHint:
    'وڌيل رڍون مٿي "ڄاول/واڌو" فارم ذريعي شامل ڪريو، يا ايڊمن سائڊ تان شروعاتي رڍن جو تعداد بدلايو.',
  counterBornBatchesTitle: 'شامل ڪيل ڄاول / واڌو رڍون',
  counterManageAnimalsBtn: 'جانورن جو رجسٽر (وڪرو / فوت / ڊليٽ)',
  counterOpenTradeBtn: 'واپار کاتو (خريد / وڪرو / فوت)',
  counterVideoTitle: 'وڊيو مان رڍن جي ڳڻپ (صبح نڪرڻ ۽ واپسي)',
  counterVideoHint:
    'صبح جو رڍن جي نڪرڻ يا شام جو واپسي جي وڊيو (وڌ ۾ وڌ 24 MB، 20–45 سيڪنڊ) رڪارڊ يا چونڊ ڪريو، ايپ پاڻ ڳڻپ ڪري ٻڌائيندي.',
  counterVideoMorningLabel: 'صبح جو نڪرڻ جي وڊيو',
  counterVideoReturnLabel: 'شام جو واپسي (اچڻ) جي وڊيو',
  counterVideoPickBtn: 'وڊيو چونڊيو',
  counterVideoRecordBtn: 'وڊيو رڪارڊ ڪريو',
  counterVideoAnalyzing: 'وڊيو مان رڍون ڳڻجي رھيون آھن...',
  counterVideoUseCountBtn: 'ھي انگ ڪائونٽر ۾ رکو',
  counterVideoClearBtn: 'صاف ڪريو',
  counterVideoDiffAllReturned: 'مڪمل واپسي: سڀ رڍون واپس آيون (0 گھٽ)',
  counterVideoDiffMissing: 'خبردار: صبح جي مقابلي ۾ %d رڍون گھٽ آھن!',
  counterVideoDiffExtra: 'صبح جي مقابلي ۾ +%d وڌيڪ رڍون نظر آيون',
  counterVideoCountedDoneMsg: 'وڊيو مان %d رڍون ڳڻيون ويون',
  adminSideTitle: 'ايڊمن سائڊ (فقط ايڊمن)',
  userSideTitle: 'يوزر سائڊ (داخلا موڊ)',
  adminOnlyRestrictedMsg: 'ايڊمن سائڊ فقط فارم جي ايڊمن لاءِ آھي. توھان جو اڪائونٽ فقط يوزر موڊ لاءِ آھي.',
  userWorkspaceSubtitle: 'يوزر سائڊ: ھتان نئين داخلا لکو، ايڊمن جا سوال يا منظوري/رد جا اطلاع ڏسو.',
  userAccountInvitedNotice: 'توھان کي ھن فارم تي يوزر (سنڀاليندڙ) طور شامل ڪيو ويو آھي.',
  authorizedUsersLabel: 'مجاز يوزر اي ميلز (ٻي ڊيوائس تان داخلا لاءِ)',
  authorizedUsersHint: 'ڪاما سان اي ميلز لکو (مثال: user1@gmail.com)',
  adminEmailLabel: 'ايڊمن اي ميل',
  questionBadge: 'سوال / وضاحت',
  askQuestionAction: 'سوال پڇو',
  askQuestionTitle: 'يوزر کان سوال پڇو',
  askQuestionPlaceholder: 'وضاحت يا بل بابت سوال لکو...',
  rejectWithReasonTitle: 'داخلا رد ڪرڻ جو سبب',
  rejectReasonPlaceholder: 'رد ڪرڻ جو سبب لکو (اختياري)...',
  approveWithNoteTitle: 'داخلا منظور ڪريو',
  approveNotePlaceholder: 'منظوري نوٽ (اختياري)...',
  adminQuestionLabel: 'ايڊمن جو سوال:',
  adminRejectionLabel: 'رد ڪرڻ جو سبب:',
  adminNoteLabel: 'ايڊمن نوٽ:',
  userReplyLabel: 'يوزر جو جواب:',
  replyAndResubmitAction: 'جواب ڏيو ۽ ٻيهر موڪليو',
  replyModalTitle: 'ايڊمن جي سوال جو جواب ڏيو',
  replyPlaceholder: 'پنھنجو جواب يا وضاحت لکو...',
  entryQuestionSentMsg: 'سوال يوزر ڏانھن موڪليو ويو ۽ اطلاع ڏنو ويو',
  entryResubmittedMsg: 'توهان جو جواب ۽ داخلا منظوري لاءِ ٻيهر موڪلي وئي',
  notificationsTitle: 'نوٽيفڪيشن / اطلاع',
  noNotificationsYet: 'اڃا تائين ڪو به نوٽيفڪيشن ناهي.',
  markAllReadAction: 'سڀ پڙهيل ڪريو',
  notifApprovedTitle: 'داخلا منظور ٿي وئي',
  notifRejectedTitle: 'داخلا رد ڪئي وئي',
  notifQuestionTitle: 'ايڊمن سوال پڇيو آهي',
  notifNewEntryTitle: 'يوزر نئين داخلا موڪلي',
  notifUserReplyTitle: 'يوزر سوال جو جواب ڏنو',
  userAddDataHeading: 'نئين داخلا شامل ڪريو (منظوري لاءِ)',
  userMyEntriesHeading: 'موڪليل داخلائون ۽ اسٽيٽس',
  adminPendingSectionHint: 'يوزر جي موڪليل داخلائن کي منظور ڪريو، رد ڪريو يا سوال پڇو. يوزر کي فوري نوٽيفڪيشن ملندو.',
  userCannotAccessAdminMsg: 'ايڊمن سيڪشن تائين رسائي فقط ايڊمن وٽ آھي.',
  questionRequiredError: 'مھرباني ڪري سوال لکو',
  enterPinLoginAction: 'PIN داخل ڪريو',
  userChangePinTitle: 'پنھنجو يوزر PIN تبديل ڪريو',
  userChangePinSubtitle:
    'توهان ٻئي ڀيري لاگ ان ٿي رهيا آهيو. مهرباني ڪري هاڻي پنهنجو نئون PIN ڪوڊ مقرر ڪريو.',
  newUserPinLabel: 'نئون يوزر PIN (گھٽ ۾ گھٽ 4 انگ)',
  confirmPinLabel: 'نئين PIN جي تصديق ڪريو',
  pinMismatchError: 'ٻئي PIN ڪوڊ هڪجهڙا ناهن',
  changeMyPinMenu: 'منهنجو PIN تبديل ڪريو',
  adminSetsUserPinHint:
    'ايڊمن شروعاتي يوزر PIN مقرر ڪندو. يوزر پهريون ڀيرو ان PIN سان کولي سگھندو ۽ ٻئي ڀيري پنهنجو نئون PIN تبديل ڪندو.',
  userCreatePinPrompt: 'پنھنجي مرضي جو نئون PIN ڪوڊ (گھٽ ۾ گھٽ 4 انگ) لکو',
  resetUserPinAction: 'يوزر PIN ريسيٽ ڪريو',
  userPinResetMsg: 'يوزر PIN ريسيٽ ٿي ويو! ھاڻي يوزر نئون PIN لڳائي سگھندو.',
  clientUserEmailMenu: 'ڪلائنٽ يوزر (عبدالله) اي ميل',
  clientUserAbdullahEmailLabel: 'ڪلائنٽ يوزر (عبدالله) Google اي ميل',
  clientUserAbdullahEmailHint: 'abdullahnizamanitalhar@gmail.com',
  extraAuthorizedEmailsLabel: 'ٻيون مجاز اي ميلز (اختياري)',
  clientEmailSyncedNotice: 'سنڪ ٿيل ڪلائنٽ اي ميل:',
  clientEmailSavedSyncMsg: 'عبدالله جي اي ميل محفوظ ٿي وئي ۽ سڄي ڊيٽا سنڪ لاءِ تيار آھي!',
  userSignInEmailToSyncPrompt: 'ايڊمن سان سڄي ڊيٽا ھڪ جھڙي سنڪ رکڻ لاءِ Google اي ميل سان سائن ان ڪريو',
  userDashboardReadOnlyHint:
    'صرف ڏسڻ ۽ نئين اينٽري شامل ڪرڻ لاءِ — توھان رڪارڊ ڏسي ۽ نئين اينٽري لکي سگھو ٿا، پر ايڊٽ، ڊليٽ يا منظوري صرف ايڊمن ڪري سگھي ٿو.',
  flockPhotosTitle: 'رڍن جون تصويرون',
  flockPhotosEmpty: 'رڍن جي تصوير رکڻ لاءِ ڪيميرا دٻايو',
  photoSavedMsg: 'رڍن جي تصوير محفوظ ٿي وئي',
  photoDeletedMsg: 'تصوير ھٽائي وئي',
  changeDashboardBg: 'بيڪ گرائونڊ تبديل ڪريو',
  resetDashboardBg: 'اصل تصوير',
  dashboardBgSavedMsg: 'ڊيش بورڊ جو بيڪ گرائونڊ تبديل ٿي ويو',
  dashboardBgResetMsg: 'ڊيش بورڊ جي اصل تصوير بحال ٿي وئي',
  offlineNotSyncedUserWarning:
    'خبردار: توھان ھن وقت آف لائن آھيو — توھان جون داخلائون ايڊمن تائين نہ پيون وڃن! ايڊمن سان ڊيٽا سنڪ ڪرڻ لاءِ Google اي ميل سان سائن ان ڪريو.',
  offlineNotSyncedAdminWarning:
    'توھان آف لائن آھيو — يوزر جون داخلائون ڏسڻ ۽ ڪلائوڊ سنڪ لاءِ Google سان سائن ان ڪريو.',
  signInAndSyncNowAction: 'Google سان سائن ان ۽ سنڪ ڪريو',
  offlinePinSyncWarning:
    'خبردار: ايڊمن سان ڊيٽا سنڪ رکڻ لاءِ مٿي "Google سان سائن ان ڪريو" دٻايو. بغير سائن ان جي داخلائون صرف ھن فون ۾ رھنديون.',
  googleSheetConnectedBadge: 'گوگل شيٽ بيڪ اپ آن (صرف ايڊمن / منظورشده داخلائون)',
  googleSheetMissingBadge: 'گوگل شيٽ URL لڳل ناھي',
  googleSheetMissingToast: 'مھرباني ڪري بيڪ اپ سيٽنگ ۾ Google Sheet Apps Script URL لڳايو.',
  googleSheetSetupHint:
    'لائيو سنڪ صرف Firebase (Gmail) ذريعي هلندو. Google Sheet ۾ صرف ايڊمن جون منظورشده (Approved) داخلائون محفوظ ٿينديون. مٿي نئون اسڪرپٽ ڪاپي ڪري Google Sheet (Extensions > Apps Script) ۾ پيسٽ ڪريو، پوءِ Deploy > Manage deployments > Edit > New version چونڊي Deploy ڪريو ۽ هڪ دفعو "Backup Now" دٻايو ته پراڻيون وڌيل سٽون صاف ٿي وڃن.',
  googleSheetInvalidUrlWarning:
    'خبردار: ھتي Google Sheet جو عام لنڪ ناھي، پر Apps Script Web App جو (/exec) تي ختم ٿيندڙ URL لڳائڻ ضروري آھي.',
  emailLoginHeading: 'اي ميل ۽ پاسورڊ سان لاگن',
  emailInputLabel: 'اي ميل',
  passwordInputLabel: 'پاسورڊ',
  signInWithEmailAction: 'پاسورڊ سان لاگن ڪريو',
  forgotPasswordAction: 'پاسورڊ وسري ويو؟ ريسيٽ لنڪ موڪليو',
  passwordResetSentMsg: 'پاسورڊ ريسيٽ لنڪ توھان جي اي ميل تي موڪلي وئي آھي.',
  emailVerificationNeededMsg:
    'توهان جي اي ميل اڃا تصديق (Verify) نه ٿي آهي. مھرباني ڪري پنھنجي انباڪس ۾ آيل تصديقي لنڪ تي ڪلڪ ڪريو ۽ پوءِ ريفريش دٻايو.',
  resendVerificationAction: 'تصديقي لنڪ ٻيهر موڪليو',
  verificationEmailSentMsg: 'تصديقي لنڪ اي ميل تي موڪلي وئي — تصديق بعد ريفريش دٻايو.',
  refreshVerificationAction: 'تصديق ٿي وئي — ريفريش ڪريو',
  emailAuthDisabledMsg:
    'Firebase Console ۾ Email/Password لاگن آن ناهي (auth/operation-not-allowed). ايڊمن Firebase Console > Authentication > Sign-in method ۾ وڃي Email/Password کي Enable ڪري، يا مٿي "Google سان سائن ان ڪريو" بٽڻ استعمال ڪري.',
  invalidEmailCredentialMsg:
    'اي ميل يا پاسورڊ غلط آهي، يا هن اي ميل لاءِ اڃا پاسورڊ سيٽ نه ٿيو آهي (مثال: alamnizamani@gmail.com جي اسپيلنگ چيڪ ڪريو).',
  googleLoginEasyHint:
    'ايڊمن ۽ يوزر (سنڀاليندڙ) ٻئي مٿي Google بٽڻ مان پنھنجي Gmail سان سڌو لاگن ڪريو — يوزر جي هر اينٽري ايڊمن وٽ پاڻمرادو پھچي ويندي.',
  emailLoginOptionalToggle: 'اي ميل ۽ پاسورڊ سان لاگن (متبادل)',
  signUpWithEmailAction: 'نئون اڪائونٽ ٺاھيو (Sign Up)',
  emailSignInTabLabel: 'اڳوڻو اڪائونٽ (لاگن)',
  emailSignUpTabLabel: 'نئون اڪائونٽ ٺاھيو',
  emailAlreadyInUseMsg: 'ھي اي ميل اڳ ئي رجسٽر ٿيل آھي — "اڳوڻو اڪائونٽ (لاگن)" مان سائن ان ڪريو.',
  weakPasswordMsg: 'پاسورڊ گھٽ ۾ گھٽ 6 اکرن يا انگن جو ھجڻ گھرجي.',
  googleSignInAndroidSha1Hint:
    'ھن Android ايپ لاءِ Firebase Console (Project settings > Android app: site.rawbyte.flockledger) ۾ هي SHA-1 شامل ناهي، يا هيٺ "اي ميل ۽ پاسورڊ" ذريعي فوري لاگن ڪريو:',
  androidSha1CopyLabel: 'SHA-1 ڪاپي ڪريو',
  androidAppSignatureLabel: 'Android ايپ ID ۽ SHA-1 سرٽيفڪيٽ',
  googlePopupBlockedMsg:
    'برائوزر پاپ اپ بند ڪيو — ٻيهر لاگن لاءِ ري ڊائريڪٽ ٿي رهيو آهي...',
  googleAuthNetworkErrorMsg:
    'انٽرنيٽ يا Firebase سرور سان رابطو نه ٿي سگھيو. مھرباني ڪري نيٽ چيڪ ڪري ٻيهر ڪوشش ڪريو.',
  googleAuthUnauthorizedDomainMsg:
    'ھي ويب ڊومين Firebase Authentication ۾ شامل ناھي. مھرباني ڪري سڌو Android ايپ (Play Store AAB) استعمال ڪريو يا هيٺ "اي ميل ۽ پاسورڊ" سان لاگن ڪريو:',
  copyDomainAction: 'ڊومين ڪاپي ڪريو',
  cloudSyncRetryAction: 'ٻيهر سنڪ ڪريو',
  testFirebaseConnectionAction: 'Firebase ڪنيڪشن چيڪ ڪريو',
  firebaseConnectionOkMsg: 'Firebase سرور سان رابطو بلڪل درست آھي.',
  firebaseConnectionFailMsg: 'Firebase سرور سان رابطو نه ٿي سگھيو:',
  connectSyncTitle: 'ڪنيڪٽ، سنڪ ۽ ڊيٽا تحفظ',
  connectSyncMenuLabel: 'ڪنيڪٽ، سنڪ ۽ ڊيٽا',
  connectedAdminStatus: 'ايڊمن اڪائونٽ ڪنيڪٽ آهي',
  connectedUserStatus: 'يوزر اڪائونٽ ايڊمن فارم سان جڙيل آهي',
  waitingInviteTitle: 'ايڊمن فارم سان اڃا لنڪ ناهي ٿيو',
  waitingInviteBody:
    'هيٺ ڏنل پنھنجي Gmail ايڊمن کي موڪليو ته هو فارم سيٽنگ ۾ شامل ڪري، پوءِ "ايڊمن لنڪ چيڪ ڪريو" دٻايو.',
  checkAdminInviteAction: 'ايڊمن لنڪ چيڪ ۽ سنڪ ڪريو',
  copyMyGmailAction: 'منھنجي Gmail ڪاپي ڪريو',
  quickConnectUserTitle: 'يوزر اڪائونٽ (سنڀاليندڙ) آساني سان جوڙيو',
  connectUserAndSyncAction: 'يوزر محفوظ ۽ سنڪ ڪريو',
  copyUserGuideAction: 'يوزر لاءِ سيٽ اپ پيغام ڪاپي ڪريو',
  userInviteGuideCopiedMsg: 'يوزر لاءِ سيٽ اپ پيغام ڪاپي ٿي ويو — هاڻي WhatsApp تي موڪليو!',
  userInviteGuideTemplate:
    'Android فون ۾ FlockLedger ايپ (site.rawbyte.flockledger) کوليو، "Continue with Google" دٻايو ۽ هن Gmail سان لاگن ڪريو: %s — توھان رڪارڊ ڏسي ۽ نئين اينٽري شامل ڪري سگھندا ۽ سڄي ڊيٽا پاڻمرادو سنڪ ٿي ويندي.',
  pendingUploadsLabel: 'اپلوڊ جي انتظار ۾ اينٽريون',
  allDataSafeSyncedLabel: 'سڄي ڊيٽا ڪلائوڊ ۽ مقامي بيڪ اپ ۾ محفوظ آهي',
  lastSyncedLabel: 'آخري سنڪ',
  notSyncedYetLabel: 'اڃا ناهي',
  uploadPendingNowAction: '%d پينڊنگ ڊيٽا هاڻي اپلوڊ ڪريو',
  dualAccountStepAdmin: 'ايڊمن (alamnizamani@gmail.com): پنھنجي Gmail سان Android ايپ ۾ سائن ان ڪريو.',
  dualAccountStepUser: 'يوزر (عبدالله): abdullahnizamanitalhar@gmail.com سان سائن ان ڪريو — صرف ڏسي ۽ نئين اينٽري شامل ڪري سگھو ٿا.',
  keepSingleFarmTitle: 'ھڪ فارم رکو ۽ اضافي فارم ختم ڪريو',
  keepSingleFarmHint:
    'پهريان سڄي ڊيٽا جو JSON بيڪ اپ پاڻمرادو محفوظ ٿيندو، پوءِ باقي مونجهاري وارا فارم Firebase تان ختم ٿي ويندا.',
  todayEntriesCountLabel: 'اڄ جون %d اينٽريون',
  keepOnlyThisFarmAction: 'بيڪ اپ محفوظ ڪري صرف ھي ھڪ فارم رکو',
  keepSingleFarmConfirmMsg:
    'بيڪ اپ فائيل ڊائونلوڊ ٿيڻ کان پوءِ "%s" کانسواءِ باقي %d اضافي فارم Firebase تان ختم ٿي ويندا. جاري رکون؟',
  singleFarmKeptMsg: 'بيڪ اپ محفوظ ٿي ويو ۽ هاڻي صرف "%s" استعمال ۾ آهي.',
  installAndroidAppAction: 'اينڊرائڊ ايپ انسٽال ڪريو',
  installAppGuideTitle: 'موبائيل تي ايپ انسٽال ڪريو',
  installAppAndroidSteps:
    '1. هيٺ موجود لنڪ Android Chrome برائوزر ۾ کوليو.\n2. مٿي ساڄي پاسي 3 نقطن (⋮) تي ڪلڪ ڪريو.\n3. "Install app" يا "Add to Home screen" چونڊيو — ايپ آئيڪن موبائيل اسڪرين تي اچي ويندو ۽ مڪمل ايپ وانگر هلندي.',
  installAppIOSSteps:
    '1. Safari برائوزر ۾ هيٺ Share بٽڻ تي ڪلڪ ڪريو.\n2. هيٺ اسڪرول ڪري "Add to Home Screen" دٻايو.',
  offlineBannerMsg: 'آف لائن موڊ — محفوظ ٿيل ڊيٽا هلي رهي آهي',
  bsAssetsHeading: 'اثاثا (Assets)',
  bsLiabilitiesHeading: 'ذميواريون (Liabilities)',
  bsOwnerEquityHeading: 'مالڪ جو حصو (Owner\'s Equity)',
  bsLivestockInventory: 'مال جي ماليت (Livestock Inventory)',
  bsCashInHand: 'ھٿ ۾ نقد (Cash in Hand)',
  bsLoansReceivable: 'وٺڻو قرض (Loans Receivable)',
  bsMachineryEquipment: 'مشينري ۽ اوزار (Machinery & Equipment)',
  bsOtherReceivables: 'اوڌر وڪرو ۽ ڌراڙ ايڊوانس',
  bsLoansTaken: 'ورتل قرض (Loans Taken)',
  bsOutstandingPayables: 'باقي واجب الادا رقم (Outstanding Payables)',
  bsOwnerCapital: 'مالڪ جي موڙي (Owner Capital)',
  bsCurrentYearProfitLoss: 'ھلندڙ سال جو منافعو / نقصان',
  bsRetainedEarnings: 'گذريل سالن جي بچت (Retained Earnings)',
  bsEquationLabel: 'اثاثا = ذميواريون + مالڪ جو حصو',
  showEntriesAction: 'اينٽريون ڏيکاريو',
  hideEntriesAction: 'اينٽريون لڪايو',
  filterWeekly: 'ھفتيوار',
  filterAllDates: 'سڀ تاريخون',
  previousWeekAction: 'اڳيون ھفتو',
  nextWeekAction: 'ايندڙ ھفتو',
  clientApprovedBannerTitle: 'ايڊمن توھان جي داخلا ايڪسيپٽ / منظور ڪري ڇڏي آھي',
  userOnlineLabel: 'يوزر آن لائن آھي (ايپ هلي پئي)',
  userOfflineLabel: 'يوزر لاگ آئوٽ / آف لائن آھي',
  navAnimals: 'جانورن جو رجسٽر',
  animalRegisterTitle: 'جانورن جو مڪمل رجسٽر',
  animalRegisterSubtitle: 'پئيسن سان ورتل، فارم تي پيدا ٿيل، وڏا گھيٽا، ماديون، ننڍا ڦر، وڪرو ۽ فوتگي جو مڪمل رڪارڊ',
  addAnimalAction: 'نئون جانور / ڄمڻ لکو',
  editAnimalTitle: 'جانور جو رڪارڊ تبديل ڪريو',
  tradeLedgerTab: 'واپار (خريد / وڪرو)',
  animalRegisterTab: 'جانورن جو رجسٽر',
  stockManagerTab: 'اسٽاڪ ۽ وڪرو (Stock & Sales)',
  stockSectionTitle: 'فارم اسٽاڪ ۽ وڪرو مئنيجمينٽ',
  stockSectionSubtitle: 'بچيل اسٽاڪ، وڪرو (Stock Sale) ۽ نئين ائيٽمن ۾ ٻيهر سيڙپ جو حساب',
  stockAddAction: 'نئون اسٽاڪ درج ڪريو',
  stockSaleAction: 'اسٽاڪ وڪرو (Sale)',
  stockExchangeAction: 'اسٽاڪ بدلي / وڪرو ڪري ٻيو ائيٽم وٺو',
  stockItemName: 'اسٽاڪ ائيٽم جو نالو',
  stockCategory: 'اسٽاڪ قسم / ڪيٽيگري',
  stockUnit: 'يونٽ (ٻوريون، ڪلو، عدد، وغيره)',
  stockTotalQty: 'ڪل شروعاتي اسٽاڪ',
  stockUsedQty: 'فارم تي استعمال ٿيل',
  stockSoldQty: 'اسٽاڪ مان وڪرو ٿيل',
  stockRemainingQty: 'باقي بچيل اسٽاڪ (Leftover)',
  stockUnitCost: 'خريداري قيمت في يونٽ',
  stockTotalCost: 'ڪل خرچ / انويسٽمينٽ',
  stockUnitSalePrice: 'وڪرو قيمت في يونٽ',
  stockTotalRevenue: 'وڪرو مان حاصل ٿيل رقم',
  stockLeftoverBadge: 'بچيل اسٽاڪ',
  stockReinvestAction: 'هن رقم مان ٻيو ائيٽم وٺو',
  stockReinvestTitle: 'وڪرو ٿيل رقم مان نئون ائيٽم وٺو',
  stockReinvestSubtitle: 'اسٽاڪ وڪرو مان حاصل ٿيل پئسن مان نئون مال يا سامان خريد ڪريو',
  stockExchangeTitle: 'اسٽاڪ وڪرو ۽ نئين ائيٽم جي خريداري',
  stockExchangeSubtitle: 'اسٽاڪ مان ڪجھ وڪرو ڪري ان رقم مان سڌو ٻيو ائيٽم خريد ڪريو',
  stockSurplusCash: 'واڌو بچيل رقم (فارم ڪيش ۾ شامل)',
  stockDeficitCash: 'واڌو گهربل رقم (اضافي ادا ٿيندي)',
  stockEvenExchange: 'مڪمل برابري اسٽاڪ تبديلي',
  stockNoItems: 'اڃا ڪوبه اسٽاڪ درج ناهي ٿيو',
  animalOriginLabel: 'جانور ڪيئن آيو (ذريعو)',
  originBoughtLabel: 'پئيسن سان ورتل (خريد)',
  originBornLabel: 'ڄمڻ سان وڌيل (پيدا ٿيل)',
  originOpeningLabel: 'شروعاتي ڌڻ',
  animalSexLabel: 'جنس (نر / مادي)',
  sexMaleLabel: 'نر (گھيٽو / نر ٻچو)',
  sexFemaleLabel: 'مادي (رڍ / مادي ٻچو)',
  animalStageLabel: 'عمر جو درجو',
  stageAdultLabel: 'وڏو (گھيٽو / مادي)',
  stageLambLabel: 'ننڍو ڦر / ٻچو',
  adultRamsLabel: 'وڏا گھيٽا (نر)',
  adultEwesLabel: 'وڏيون ماديون (رڍون)',
  totalLambsLabel: 'کل ٻچا (ننڍا ڦر)',
  maleLambsLabel: 'نر ٻچا',
  femaleLambsLabel: 'مادي ٻچا',
  bornTotalLabel: 'پيدا ٿيل (ڄمڻ سان وڌيا)',
  bornMalesLabel: 'پيدا ٿيل نر',
  bornFemalesLabel: 'پيدا ٿيل ماديون',
  boughtAnimalsLabel: 'پئيسن سان ورتل',
  soldAnimalsLabel: 'وڪڻي ڇڏيا',
  diedAnimalsLabel: 'مري ويا (فوت)',
  activeHerdLabel: 'موجود کل جانور',
  activeMalesLabel: 'کل نر',
  activeFemalesLabel: 'کل ماديون',
  animalTagLabel: 'ٽيگ / نمبر (اختياري)',
  animalTagHint: 'مثال: G-01 يا ٻچو-12',
  animalNameLabel: 'جانور جو نالو / تفصيل',
  animalNameHint: 'مثال: سفيد گھيٽو يا جڙواں ٻچو',
  animalCountLabel: 'جانورن جو تعداد',
  motherTagLabel: 'ماءُ رڍ جو نمبر / نالو (اختياري)',
  motherTagHint: 'مثال: رڍ #5',
  breedColorLabel: 'نسل / رنگ / نشان (اختياري)',
  breedColorHint: 'مثال: ڪوڪو، سفيد منهن',
  purchasePriceOptionalLabel: 'خريد قيمت PKR (اختياري)',
  salePriceOptionalLabel: 'وڪرو قيمت PKR (اختياري)',
  animalDateLabel: 'ڄمڻ / داخلا جي تاريخ',
  animalPhotoHeading: 'جانور جي تصوير (ڪيميرا / گيلري)',
  cameraButtonAction: 'ڪيميرا بٽن (فوٽو ڪڍو)',
  promoteToAdultAction: 'وڏو ٿيو (ڌڻ ۾ شامل)',
  markSoldAction: 'وڪڻي ڇڏيو',
  markDeadAction: 'مري ويو (فوت)',
  animalStatusActive: 'ڌڻ ۾ موجود',
  animalStatusSold: 'وڪرو ٿيل',
  animalStatusDead: 'مري ويل (فوت)',
  animalFilterAll: 'سڀ',
  animalSearchPlaceholder: 'ٽيگ نمبر، نالو، ماءُ يا رنگ سان ڳوليو...',
  animalEmptyTitle: 'رجسٽر ۾ اڃا ڪو به جانور شامل ناهي',
  animalEmptyBody: 'نئون ڄاول ٻچو، وڏو گھيٽو، مادي يا خريد ڪيل رڍ تصوير سميت شامل ڪريو.',
  importFromTradeAction: 'واپار کاتي مان پراڻيون خريد/شروعاتي رڍون آڻيو',
  importedAnimalsMsg: '%d جانورن جا رڪارڊ واپار کاتي مان رجسٽر ۾ شامل ڪيا ويا!',
  animalSavedMsg: 'جانور جو رڪارڊ محفوظ ٿي ويو',
  animalPromotedMsg: 'ننڍو ڦر وڏو ٿي مکيه ڌڻ ۾ شامل ٿي ويو!',
  animalOutcomeSavedMsg: 'جانور جو اسٽيٽس اپڊيٽ ٿي ويو',
  animalDeletedMsg: 'جانور جو رڪارڊ ڊليٽ ڪيو ويو',
  outcomeCountLabel: 'ڪيترا جانور',
  confirmOutcomeAction: 'محفوظ ڪريو',
  tradeSummaryCompareHint: 'واپار کاتي مطابق موجود مال',
  biometricSectionTitle: 'ڌراڙ پيمينٽ بايوميٽرڪ تصديق (ٿمب / فيس / ڪيميرا)',
  biometricSectionSubtitle:
    'پگھار يا ايڊوانس ڏيڻ وقت فون جي آڱوٺي (Thumb)، فيس ان لاڪ يا لائيو ڪيميرا فوٽو سان پڪي تصديق رڪارڊ ڪريو.',
  biometricThumbFaceBtn: 'ٿمب / فيس بايوميٽرڪ',
  biometricCameraFaceBtn: 'لائيو ڪيميرا فيس',
  biometricThumbPhotoBtn: 'ٿمب / رسيد فوٽو',
  biometricVerifiedBadge: 'بايوميٽرڪ تصديق ٿيل',
  biometricMethodAndroidLabel: 'فون ٿمب / فيس بايوميٽرڪ',
  biometricMethodWebAuthnLabel: 'ڊيوائس بايوميٽرڪ',
  biometricMethodCameraFaceLabel: 'ڪيميرا فيس فوٽو تصديق',
  biometricMethodThumbPhotoLabel: 'ٿمب / نقدي فوٽو تصديق',
  biometricViewPhotoBtn: 'تصديق فوٽو ڏسو',
  biometricClearBtn: 'تصديق هٽايو',
  biometricEnterShepherdFirst: 'پھريان مٿي ڌراڙ جو نالو لکو يا چونڊيو.',
  biometricCaptureBtn: 'فوٽو ڪڍي تصديق ڪريو',
  biometricFlipCameraBtn: 'ڪيميرا مٽايو',
  biometricNotAvailableFallback:
    'هن فون تي ٿمب/فيس بايوميٽرڪ سيٽ ناهي — مھرباني ڪري "لائيو ڪيميرا فيس" يا "ٿمب / رسيد فوٽو" سان تصديق ڪريو.',
  biometricCancelledMsg: 'بايوميٽرڪ تصديق رد ڪئي وئي.',
  biometricCameraErrorMsg: 'لائيو ڪيميرا نه کلي سگھي — فون ڪيميرا کولي فوٽو ڪڍيو پيو وڃي.',
  biometricUnverifiedHint: 'تصديق اختياري آهي، پر پگھار/ايڊوانس لاءِ ٿمب يا ڪيميرا تصديق بھتر آھي.',
  manageShepherdsMenu: 'ڌراڙ انتظام (نالو / CNIC / فون)',
  manageShepherdsTitle: 'ڌراڙن جو رڪارڊ ۽ انتظام',
  manageShepherdsSubtitle: 'ايڊمن ھتان نئون ڌراڙ رجسٽر ڪري، نالو، شناختي ڪارڊ (CNIC) ۽ فون نمبر تبديل يا ڊليٽ ڪري سگھي ٿو.',
  registerShepherdAction: 'نئون ڌراڙ رجسٽر ڪريو',
  registerShepherdTitle: 'نئون ڌراڙ رجسٽر ڪريو',
  editShepherdTitle: 'ڌراڙ جي تفصيل تبديل ڪريو',
  editShepherdAction: 'تبديل ڪريو',
  deleteShepherdTitle: 'ڌراڙ ڊليٽ ڪريو',
  deleteShepherdAction: 'ڊليٽ ڪريو',
  deleteShepherdConfirmMsg: 'ڇا توھان پڪ سان ڌراڙ "%s" کي رجسٽر مان ڊليٽ ڪرڻ چاھيو ٿا؟',
  deleteShepherdLedgerKeepNote: 'ھن ڌراڙ جون پراڻيون %d پگھار / ايڊوانس اينٽريون کاتي جي حساب ۾ سلامت رھنديون.',
  shepherdCnicLabel: 'شناختي ڪارڊ نمبر (CNIC)',
  shepherdCnicHint: 'مثال: 41304-1234567-1',
  shepherdPhoneLabel: 'فون نمبر',
  shepherdFatherNameLabel: 'پيءُ جو نالو',
  shepherdFatherNameHint: 'پيءُ جو نالو لکو',
  shepherdFixedSalaryLabel: 'مقرر پگھار',
  shepherdFixedSalaryHint: 'مهيني جي پگھار',
  shepherdPhoneHint: 'مثال: 0300-1234567',
  shepherdTakenLabel: 'کڻت',
  shepherdBalanceLabel: 'بقيہ',
  shepherdCountLabel: '%d رجسٽرڊ ڌراڙ',
  shepherdDirectorySearchHint: 'ڌراڙ جو نالو، CNIC يا فون نمبر ڳوليو...',
  shepherdNoDetailsHint: 'CNIC يا فون نمبر اڃا شامل ناهي',
  shepherdAlreadyExistsMsg: 'ھي ڌراڙ جو نالو اڳ ئي موجود آھي',
  shepherdRegisteredMsg: 'نئون ڌراڙ ڪاميابي سان رجسٽر ٿي ويو',
  shepherdUpdatedMsg: 'ڌراڙ جو رڪارڊ اپڊيٽ ٿي ويو',
  shepherdDeletedMsg: 'ڌراڙ رجسٽر مان ڊليٽ ڪيو ويو',
  shepherdFormerLedgerHeading: 'اڳوڻا / ھٽايل ڌراڙ (فقط پراڻي کاتي جو حساب)',
  shepherdReRegisterAction: 'ٻيھر رجسٽر ڪريو',
  shepherdPhotoHeading: 'ڌراڙ جي تصوير (Photo)',
  shepherdPhotoAddCamera: 'ڪيميرا مان فوٽو ڪڍو',
  shepherdPhotoAddGallery: 'گيلري مان تصوير کڻو',
  shepherdPhotoRemove: 'تصوير ختم ڪريو',
  shepherdPhotoNone: 'ڪابه تصوير شامل ناهي',
  salaryAdviceTitle: 'سيليري اڊوائيس / پگھار پرچي',
  salaryAdviceAction: 'سيليري اڊوائيس',
  salaryAdvicePrintA4: 'پرنٽ / PDF ڊائونلوڊ (A4)',
  salaryAdviceSlipNo: 'پرچي نمبر',
  salaryAdviceDate: 'تاريخ',
  salaryAdvicePeriod: 'مهينو / مدو',
  shepherdFixedSalary: 'فڪس پگھار',
  shepherdBonus: 'بونس',
  shepherdAdvanceTaken: 'ايڊوانس ورتل',
  shepherdDeductions: 'ڪٽوتي (ايڊوانس واپسي)',
  shepherdNetSalary: 'نيٽ رقم (Net Amount)',
  salaryAdviceGross: 'ڪل واجب الادا (Gross)',
  salaryAdviceNetPayable: 'صاف نيٽ پگھار (Net Payable)',
  salaryAdviceOutstandingAdvance: 'باقي رهيل ايڊوانس واجب الادا',
  salaryAdviceRecentEntries: 'حاليہ مالي ٽرانزيڪشن رڪارڊ',
  salaryAdviceShepherdSignature: 'ڌراڙ جي صحيح / آڱوٺي جو نشان',
  salaryAdviceAdminSignature: 'فارم ايڊمن / مئنيجر صحيح',
  salaryAdviceShareWhatsApp: 'واٽس ايپ تي موڪليو',
  salaryAdviceCopied: 'سيليري اڊوائيس پيغام ڪاپي ٿي ويو',
  shepherdFatherPrefix: 'ولد',
  shepherdAdminOnlyEditNote: 'رجسٽريشن، ايڊٽ ۽ ڊليٽ جا مڪمل اختيار فقط ايڊمن وٽ آهن.',
};

export const englishStrings: AppStrings = {
  appTitle: 'FlockLedger',
  appSubtitle: 'Sheep Farm Expenses & Accounts',
  currencyPrefix: 'PKR',
  pinSetupTitle: 'Set Admin & Caretaker PINs',
  pinSetupSubtitle:
    'Admin has full control. Caretaker can log expenses, livestock buy/sell, and shepherd salaries for Admin approval, and send comments on Reports.',
  adminPinLabel: 'Admin PIN (4+ digits)',
  caretakerPinLabel: 'Caretaker PIN (different 4+ digits)',
  savePinsAction: 'Save PINs & Continue',
  pinUnlockTitle: 'Unlock FlockLedger',
  pinUnlockSubtitle: 'Enter Admin PIN or Caretaker PIN',
  enterPinHint: 'Enter PIN',
  unlockAction: 'Unlock',
  invalidPinError: 'Incorrect PIN. Please try again.',
  pinLengthError: 'PIN must be at least 4 digits',
  pinDuplicateError: 'Admin PIN and Caretaker PIN must be different',
  switchUserLock: 'Switch User / Lock',
  changePinsMenu: 'Change User PINs',
  pinsUpdatedMsg: 'User PINs updated successfully',
  caretakerRestrictedHint:
    'Caretaker mode: Expenses, medicine, livestock buy/sell, and shepherd salaries are allowed for Admin approval.',
  menuTitle: 'Menu',
  languageLabel: 'Language',
  switchToEnglish: 'English',
  switchToSindhi: 'سنڌي',
  themeLabel: 'Appearance',
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',
  roleModeLabel: 'Active Role',
  adminMode: 'Admin (Full Control)',
  caretakerMode: 'Caretaker (Restricted)',
  adminOnlyTag: 'Admin Only',
  downloadPdfReport: 'PDF Report',
  backupSettingsMenu: 'Data & Daily Backup',
  farmTeamMenu: 'Farm Settings',
  autoBackupCounter: 'Data & Daily Backup',
  navFundflow: 'Dashboard',
  navBudget: 'Budget',
  navLedger: 'Expenses',
  navTrade: 'Trade',
  navSalaries: 'Shepherds',
  navMedical: 'Medical',
  navLoans: 'Loans',
  navSuppliers: 'Suppliers',
  navReports: 'Reports',
  pendingApprovalBadge: 'Pending Approval',
  approvedBadge: 'Approved',
  rejectedBadge: 'Rejected',
  pendingApprovalsHeading: 'Pending Admin Approval (%d)',
  approveAction: 'Approve',
  rejectAction: 'Reject',
  entryPendingMsg: 'Submitted for Admin approval',
  entryApprovedMsg: 'Entry approved and added to records',
  entriesApprovedBulkMsg: '%d entries approved and added to records',
  approveAllPendingAction: 'Approve all',
  approveAllPendingConfirm: 'Approve all waiting entries and add them to the accounts?',
  entryRejectedMsg: 'Entry rejected',
  ownerFundsReceived: 'From Owner',
  totalSpent: 'Total Spent',
  remainingBalance: 'Remaining Cash',
  livestockSales: 'Livestock Sales',
  livestockBought: 'Livestock Bought',
  currentFlock: 'Current Flock',
  sheepUnit: 'sheep',
  generalExpenses: 'Farm Expenses',
  medicineAndVet: 'Medicine & Vet',
  shepherdAdvances: 'Shepherd Advances',
  shepherdSalaries: 'Shepherd Salaries',
  catExpense: 'Farm Expense',
  catLandExpense: 'Land Expense',
  catMedicineVet: 'Medicine & Vet',
  catLivestockBuy: 'Bought Sheep',
  catLivestockSell: 'Sold Sheep',
  catLivestockDeath: 'Sheep Death',
  catShepherdAdvance: 'Shepherd Advance',
  catAdvanceRecovery: 'Advance Recovery',
  catShepherdSalary: 'Shepherd Salary',
  catOwnerFunds: 'Owner Capital',
  catOtherIncome: 'Other Income',
  catLandIncome: 'Land Income',
  catLoanTaken: 'Loan Taken',
  catLoanGiven: 'Loan Given',
  catLoanRepay: 'Loan Repaid',
  catLoanRecover: 'Loan Recovered',
  catSupplierPayment: 'Supplier Payment',
  catJournalVoucher: 'Journal Voucher (JV)',
  navJournalVouchers: 'Journal Vouchers',
  jvTitle: 'Journal Voucher (JV)',
  jvSubtitle: 'Official Entry Adjustment & Account Transfer System',
  jvNumberLabel: 'Voucher No.',
  jvDateLabel: 'Voucher Date',
  jvTypeLabel: 'Adjustment Type',
  jvOriginalEntryLabel: 'Original Entry Ref',
  jvAdjustmentAmountLabel: 'Adjustment Amount',
  jvDebitHeadLabel: 'Debit Account Head',
  jvCreditHeadLabel: 'Credit Account Head',
  jvNarrationLabel: 'Narration / Explanation',
  jvNarrationPlaceholder: 'Explain the reason and details for this adjustment voucher...',
  jvAttachSlipLabel: 'Attach Voucher Slip / Proof (Optional)',
  jvSaveAction: 'Save Journal Voucher',
  jvCreateAction: '+ New Journal Voucher',
  jvAdjustEntryAction: 'Adjust via JV',
  jvPrintAction: 'Print A4 JV Slip',
  jvShareWhatsAppAction: 'Share on WhatsApp',
  jvSuccessToast: 'Journal Voucher posted successfully!',
  jvTypeAmountAdjustment: 'Amount Correction / Delta',
  jvTypeHeadTransfer: 'Head / Category Reclassification',
  jvTypeEntryReversal: 'Full Entry Reversal / Credit Note',
  jvTypeShepherdOffset: 'Shepherd Balance Offset',
  jvTypeDiscountAllowance: 'Discount / Rebate Deduction',
  jvTypeGeneralAdjustment: 'General Journal Voucher',
  jvTotalCount: 'Total JVs',
  jvTotalAdjusted: 'Total Adjusted Amount',
  jvReversalsCount: 'Reversals',
  jvTransfersCount: 'Head Transfers',
  jvPreparedBy: 'Prepared By',
  jvCheckedBy: 'Checked By',
  jvApprovedBy: 'Approved By',
  jvNoVouchersYet: 'No Journal Vouchers posted yet.',
  jvAdjustedBadge: 'JV Adjusted',
  jvLinkedVoucherPrefix: 'JV:',
  catAll: 'All',
  fieldPaymentMethod: 'Payment Method',
  methodCash: 'Cash',
  methodCredit: 'Credit',
  kpiOwnerCapital: 'Owner Capital',
  kpiLivestockInvestment: 'Livestock Invest.',
  kpiOperatingExpenses: 'Operating Exp.',
  kpiTotalSales: 'Total Sales',
  kpiLoansGiven: 'Loans Given',
  kpiLoansTaken: 'Loans Taken',
  kpiCashInHand: 'Cash in Hand',
  kpiCurrentFlock: 'Livestock Count',
  kpiInventoryValue: 'Inventory Value',
  kpiNetAssets: 'Net Assets',
  includePendingPdfLabel: 'Include Pending Transactions separately',
  generatePdfAction: 'Print / Save PDF',
  openingFlockLabel: 'Opening',
  deathsCountLabel: 'Deaths',
  avgCostPerSheepLabel: 'Avg Cost / Sheep',
  salaryPayableLabel: 'Salary Payable',
  advanceRecoveryLabel: 'Adv. Recovery',
  outstandingAdvanceLabel: 'Outst. Advance',
  balanceSheetHeading: "Assets, Liabilities & Owner's Equity",
  retainedProfitLossLabel: 'Retained Profit / Loss',
  totalAssetsLabel: 'Total Assets',
  totalLiabilitiesLabel: 'Total Liabilities',
  totalOwnerEquityLabel: "Owner's Equity",
  totalCashAvailableLabel: 'Cash Available',
  deathOption: 'Death',
  recordDeathAction: 'Record Death',
  recoverAdvanceAction: 'Recover Adv.',
  fieldSubCategory: 'Expense Sub-Category',
  subTreatment: 'Treatment',
  subFeed: 'Feed',
  subFood: 'Food / Meals',
  subFuel: 'Fuel',
  subShepherdBonus: 'Shepherd Bonus',
  subMaintenance: 'Farm Maintenance',
  subMachinery: 'Machinery',
  subOther: 'Other',
  fieldLandSubCategory: 'Land Expense Sub-Category',
  selectLandSubCategory: '-- Select Land Expense Sub-Category --',
  landSubTractor: 'Tractor',
  landSubLabor: 'Labor',
  landSubWater: 'Water',
  landSubFertilizer: 'Fertilizer',
  landSubSeed: 'Seed',
  landSubSpray: 'Spray',
  caretakerHeader: 'Caretaker Entry',
  caretakerHint:
    'Log expenses, medicine, livestock buy/sell, or shepherd salaries. View Reports and comment if any correction is needed.',
  addEntryTitle: 'Add Ledger Entry',
  editEntryTitle: 'Edit Ledger Entry',
  quickExpense: 'Farm Expense',
  quickMedicine: 'Medicine / Vet',
  quickAdvanceSalary: 'Advance / Salary',
  quickLivestockTrade: 'Buy / Sell Sheep',
  quickOwnerFunds: 'Owner Funds',
  loansPageTitle: 'Loans & Credit',
  loansPayableTitle: 'Payable (Loan Taken)',
  loansReceivableTitle: 'Receivable (Loan Given)',
  loansTakenTotalLabel: 'Borrowed',
  loansGivenTotalLabel: 'Lent',
  loansRepaidLabel: 'Repaid',
  loansRecoveredLabel: 'Recovered',
  quickLoanTaken: 'Loan Taken',
  quickLoanGiven: 'Loan Given',
  quickLoanRepay: 'Repay Loan',
  quickLoanRecover: 'Recover Loan',
  fieldPartyName: 'Person / Party Name',
  fieldSupplierName: 'Supplier Name',
  noLoansYet: 'No loans recorded yet.',
  fieldCategory: 'Category',
  fieldTitle: 'Item / Description',
  fieldAmount: 'Amount (PKR)',
  fieldSheepCount: 'Sheep Count',
  fieldShepherdName: 'Shepherd Name',
  fieldNote: 'Notes (optional)',
  fieldDate: 'Date',
  attachBillPhoto: 'Attach Bill or Photo',
  pickFromGallery: 'Choose Photo',
  takePhotoCamera: 'Camera',
  removePhoto: 'Remove Photo',
  photoAttached: 'Bill photo attached',
  saveEntry: 'Save Entry',
  updateEntry: 'Save Changes',
  deleteEntry: 'Delete',
  cancel: 'Cancel',
  confirm: 'Confirm',
  buyOption: 'Bought',
  sellOption: 'Sold',
  advanceOption: 'Advance',
  salaryOption: 'Salary',
  shepherdsHeading: 'Shepherd Accounts',
  addShepherd: 'Add Shepherd',
  shepherdNameHint: 'New shepherd name',
  noShepherdsYet: 'No shepherd entries recorded yet.',
  totalAdvanceGiven: 'Total Advances',
  totalSalaryPaid: 'Total Salary',
  totalPaidToShepherd: 'Total Paid',
  payShepherdQuick: 'Record Pay',
  farmSettingsTitle: 'Farm Settings',
  farmNameLabel: 'Farm Name',
  initialFlockLabel: 'Starting Sheep Count',
  backupScreenTitle: 'Data & Daily Backup',
  backupEveryFiveRule: 'Firebase Firestore is your only live source of truth. One compact daily backup snapshot is saved automatically per day.',
  entriesUntilNextBackup: 'Daily Backup Active',
  backupNow: 'Save Daily Backup Now',
  exportCsvShare: 'Export Excel (.xlsx)',
  googleSheetUrlLabel: 'Google Apps Script Web App URL (New Data Only)',
  googleSheetHint: 'Paste your deployed Google Apps Script URL',
  webhookUrlLabel: 'Webhook URL',
  webhookUrlHint: 'Enter an HTTP or HTTPS Webhook URL to receive live entry additions, edits, and deletions.',
  webhookSaveAction: 'Save Webhook',
  webhookSavedMsg: 'Webhook URL saved successfully.',
  webhookSendAllAction: 'Send All Data',
  webhookSendSuccess: 'All data and dashboard totals sent successfully to Webhook!',
  webhookSendError: 'Failed to send data to Webhook',
  webhookSendingText: 'Sending all data...',
  webhookUrlMissingError: 'Please enter and save a Webhook URL first.',
  webhookLiveNotice: 'Live webhook is active: any addition, edit, or deletion by any user is posted automatically.',
  copyAppsScript: 'Copy Google Sheet Script',
  siaEndpointLabel: 'Sia Storage (renterd) URL',
  siaBucketLabel: 'Sia Bucket Name',
  siaTokenLabel: 'Sia API Password / Token',
  saveBackupConfig: 'Save Settings',
  lastBackupLabel: 'Last Backup',
  noBackupYet: 'No backups triggered yet',
  pdfGeneratedSuccess: 'Print / PDF view ready!',
  openOrSharePdf: 'Print / Save PDF',
  storageInfoMenu: 'Data Storage Details',
  storageInfoTitle: 'Android & Firebase Storage Details',
  storageAppFilesDirLabel: 'Android App Offline Cache',
  storageDatabasePathLabel: 'Firebase Firestore (Single Live Source)',
  storageBackupsFolderLabel: 'Daily JSON Backup Snapshots',
  storagePdfPublicFolderLabel: 'A4 Print & PDF Export',
  storageSnapshotCount: '%d saved daily/legacy backup snapshots',
  storagePrivateNote:
    'Firebase Firestore is your single live database. Local app cache is only for unsaved offline records, and deleted entries never resurrect. Google Sheet receives new Admin data one-way and never pushes data back into the app.',
  copyPathAction: 'Copy',
  pathCopiedMsg: 'Copied!',
  closeAction: 'Close',
  saveSafetyBackupNow: 'Save Safety Backup File',
  exportBackupFile: 'Download Daily Backup (.json)',
  restoreBackupFile: 'Restore Backup (.json)',
  restoreSuccessMsg: 'Restored %d farm(s) and %d entries safely!',
  restoreFailedMsg: 'Could not read or restore the selected backup file.',
  autoSafetyBackupSavedMsg: 'Daily safety backup JSON downloaded!',
  backupCompletedToast: 'Backup complete:',
  singleSourceBannerTitle: 'Single Live Source: Firebase Firestore',
  singleSourceBannerBody:
    'Firebase is the sole live source of truth. Deleted entries will never be re-uploaded from old tabs or devices. Google Sheet only receives new Admin data one-way and never returns data to the app.',
  dailyBackupSectionTitle: 'Daily Backup File & Clean Restore',
  savedSnapshotsTitle: 'Saved Daily & Previous Snapshots (%d)',
  noSavedSnapshotsMsg: 'No local snapshots found yet on this device.',
  snapshotDownloadAction: 'Download (.json)',
  snapshotRestoreAction: 'Restore This',
  restoreReplaceModeLabel: 'Clean Replace (remove extra entries in Firebase & keep only backup file)',
  restoreMergeModeLabel: 'Merge (add to existing data)',
  restoreReplaceConfirmMsg:
    'Clean Replace will delete entries from Firebase that are not in this backup file so old deleted data stays gone. Continue?',
  cutoffRecoveryTitle: 'Date-Wise Retrieval & Cleanup (by Entry Date)',
  cutoffRecoveryHint:
    'Filters by each entry’s actual Entry Date (even if restored or synced later). A full safety backup downloads automatically before any cleanup.',
  cutoffDateTimeLabel: 'Select cutoff date & time (e.g. 6 Dec 23:59):',
  cutoffFoundAfterLabel: 'Entries dated after cutoff: %d entries · %d animals',
  cutoffFoundBeforeLabel: 'Entries dated on or before cutoff: %d entries · %d animals',
  cutoffFoundDec6Label: 'Entries dated %s: %d entries · %d animals',
  cutoffExportDec6Action: 'Download Selected Date (.json)',
  cutoffExportBeforeAction: 'Download Up To Cutoff (.json)',
  cutoffCleanAfterAction: 'Remove Entries Dated After Cutoff',
  cutoffCleanConfirmMsg:
    'A full safety backup JSON will download first, then %d entries and %d animals dated after the cutoff will be deleted from Firebase and this device. Continue?',
  cutoffCleanupDoneMsg: 'Cleanup done: removed %d entries and %d animals from Firebase.',
  cutoffNothingFoundMsg: 'No entries found dated after the selected cutoff.',
  optionalIntegrationsTitle: 'Optional: Google Sheet (New Data Only) & App Update',
  googleSheetNewOnlyHint:
    'One-way append only: new approved Admin entries are added to Google Sheet without overwriting existing rows or returning back into the app. Deleting in Firebase does not erase your Google Sheet.',
  updateAvailableTitle: 'New App Update Available (%s)',
  updateDownloadButton: 'Open Release Page',
  updateSourceLabel: 'App Update Source (GitHub Repo / URL)',
  updateSourceHint: 'e.g. alambaba/flockledger-1 or version.json URL',
  checkUpdateNow: 'Check for App Update',
  noUpdateAvailableMsg: 'You already have the latest version.',
  dismissAction: 'Got It',
  emptyEntriesTitle: 'No entries recorded yet',
  emptyEntriesBody: 'Click + or any quick action button to record your first entry.',
  searchPlaceholder: 'Search description or name...',
  recentEntries: 'Recent Entries',
  viewReceipt: 'View Bill',
  loggedByPrefix: 'By:',
  errorInvalidAmount: 'Please enter a valid positive amount',
  errorFutureDate: 'Date cannot be in the future',
  errorMissingTitle: 'Description is required',
  errorMissingShepherd: 'Please enter or select shepherd name',
  errorMissingParty: 'Please enter person or party name',
  errorMissingSheepCount: 'Please enter number of sheep',
  entrySavedMessage: 'Entry saved successfully',
  entryDeletedMessage: 'Entry deleted successfully',
  autoBackupTriggeredMsg: '5 entries reached! Auto-backup triggered.',
  loadingText: 'Loading farm ledger...',
  retry: 'Retry',
  monthlyBudgetsTitle: 'Monthly Budgets',
  monthlyBudgetsMenu: 'Monthly Budgets',
  setBudgetCapsAction: 'Set Caps',
  feedMonthlyCapLabel: 'Feed Monthly Cap (PKR)',
  medVetMonthlyCapLabel: 'Medicine & Vet Monthly Cap (PKR)',
  alertThresholdLabel: 'Alert Warning Threshold',
  budgetNoCapSetHint: 'No cap set yet — set monthly limits to receive spending alerts.',
  budgetSpentOfCap: '%s spent of %s',
  budgetRemainingLabel: 'Left: %s',
  budgetOverByLabel: 'Over by: %s',
  budgetApproachingBadge: 'Approaching Limit',
  budgetExceededBadge: 'Limit Exceeded',
  budgetOnTrackBadge: 'On Track',
  budgetSavedMsg: 'Monthly budget caps saved',
  budgetCapHelperText: 'Leave blank or 0 to disable a category cap.',
  budgetApproachingAlertMsg: 'Alert: %s spending reached %d%% of your monthly cap!',
  budgetExceededAlertMsg: 'Alert: %s spending (%s) exceeded your monthly cap!',
  budgetPageHint:
    'Track monthly spending caps for Feed and Medicine & Vet. Alerts trigger automatically as expenses approach your limit.',
  budgetThisMonthExpenses: 'This Month Feed & Medicine Entries',
  reportsPageTitle: 'Reports & Date-Wise Data',
  openReportsBoldBtn: 'Reports & Date-Wise Data',
  filterDaily: 'By Date',
  filterMonthly: 'Monthly',
  filterYearly: 'Yearly',
  filterCategories: 'Categories',
  filterCustom: 'Custom',
  selectedDateLabel: 'Select Date',
  previousDayAction: 'Prev Day',
  nextDayAction: 'Next Day',
  previousMonthAction: 'Prev',
  nextMonthAction: 'Next',
  startDateLabel: 'From Date',
  endDateLabel: 'To Date',
  dateWiseBreakdownHeading: 'Date-Wise Summary from Firebase (%d days)',
  exportJsonLabel: 'Export JSON',
  printA4Action: 'Print A4',
  runningBalanceLabel: 'Cash Bal.',
  filteredCountLabel: '%d entries',
  reportCommentsHeading: 'Report Comments & Corrections',
  sendCommentAction: 'Send Comment to Admin',
  commentPlaceholder: 'Describe the error or edit needed...',
  selectEntryOptional: 'Linked Entry (optional)',
  generalReportComment: 'General Report Note',
  commentSubmittedMsg: 'Comment sent to Admin for correction!',
  markResolvedAction: 'Mark Resolved',
  editFlaggedEntryAction: 'Edit Entry',
  adminReplyHint: 'Admin response (optional)',
  commentResolvedMsg: 'Comment marked resolved',
  openCommentsCountLabel: '%d open',
  noCommentsYet: 'No correction comments yet.',
  commentResolvedBadge: 'Resolved',
  firebaseSignInTitle: 'Sign In to Firebase Cloud',
  firebaseSignInSubtitle:
    'Sign in with your Google account to save and sync your sheep farm ledger on Firebase. All existing local records stay preserved.',
  continueWithGoogleAction: 'Continue with Google',
  signingInLabel: 'Signing in...',
  firebaseSyncMenu: 'Sync to Firebase Now',
  firebaseSignOutAction: 'Sign Out Google',
  cloudSyncedStatus: 'Saved on Firebase',
  cloudSyncingStatus: 'Syncing with Firebase...',
  cloudSyncDoneMsg: 'Firebase sync complete (%d uploaded, %d downloaded).',
  cloudSyncErrorPrefix: 'Firebase sync error:',
  googleAccountConnected: 'Google Account:',
  continueOfflineAction: 'Continue Offline on This Browser',
  offlineModeSubtitle:
    'All farm records stay saved locally in this browser. You can connect Google Cloud Sync anytime from the menu.',
  offlineCloudBadge: 'Offline Mode (Local Storage)',
  signInCloudAction: 'Sign In with Google Cloud',
  navCounter: 'Counter',
  counterPageTitle: 'Sheep Counter & Photo',
  counterCountLabel: 'Counted Sheep',
  counterExpectedFlock: 'Book Flock Count',
  counterVarianceLabel: 'Difference:',
  counterMatchedLabel: 'Exact Match',
  counterResetBtn: 'Reset',
  counterCameraBtn: 'Upload / Take Flock Photo',
  counterTapPhotoHint: 'Click each sheep on the photo to drop numbered count markers',
  counterUndoMarker: 'Undo Marker',
  counterClearMarkers: 'Clear',
  counterNoteHint: 'Pen / location or note (optional)',
  counterSaveToFileBtn: 'Save Results in File (Date & Time)',
  counterSavedToast: 'Count saved to file with date & time!',
  counterSaveErrorToast: 'Could not save count result file',
  counterHistoryHeading: 'Saved Count Result Files',
  counterNoHistoryYet: 'No saved sheep count files yet.',
  counterShareFileAction: 'Download File',
  counterPhotoAttachedLabel: 'Flock photo attached',
  counterFlockBreakdown: 'Opening: {o} · Bought: {b} · Born: +{n} · Sold: {s} · Died: {d}',
  counterMatchBookBtn: 'Match Book',
  counterUpdateFlockTitle: 'Update Book Flock (Add / Delete Sheep)',
  counterUpdateFlockHint:
    'Add newborn lambs or extra sheep to increase Book Flock Count, or manage sales, deaths, and deletions.',
  counterAddBornHeading: 'Add Born Lambs / Extra Sheep',
  counterAddBornAction: 'Add to Flock',
  counterOpeningFlockTitle: 'Opening / Starting Flock (Admin Only)',
  counterSaveOpeningAction: 'Save Count',
  openingFlockUpdatedMsg: 'Opening flock count updated',
  counterAdminOpeningHint:
    'Add newborn/extra sheep above to increase the flock count, or switch to Admin Side to edit Opening Flock Count.',
  counterBornBatchesTitle: 'Recorded Farm Births & Additions',
  counterManageAnimalsBtn: 'Open Animal Register (Sold / Dead / Delete)',
  counterOpenTradeBtn: 'Open Trade (Buy / Sell / Death)',
  counterVideoTitle: 'Video Flock Counter (Morning Exit & Return)',
  counterVideoHint:
    'Record or pick a short video (up to 24 MB, 20–45 sec) as the flock leaves in the morning or returns, and the app will count the sheep automatically.',
  counterVideoMorningLabel: 'Morning Going Out Video',
  counterVideoReturnLabel: 'Evening Return Video',
  counterVideoPickBtn: 'Pick Video',
  counterVideoRecordBtn: 'Record Video',
  counterVideoAnalyzing: 'Counting sheep from video...',
  counterVideoUseCountBtn: 'Use This Count',
  counterVideoClearBtn: 'Clear',
  counterVideoDiffAllReturned: 'All Returned: Matches morning count (0 missing)',
  counterVideoDiffMissing: 'Alert: %d sheep missing compared to morning!',
  counterVideoDiffExtra: '+%d extra sheep counted compared to morning',
  counterVideoCountedDoneMsg: 'Counted %d sheep from video',
  adminSideTitle: 'Admin Side (Admin Only)',
  userSideTitle: 'User Side (Entry Mode)',
  adminOnlyRestrictedMsg: 'Admin Side is restricted to the Farm Admin only. This account is locked to User Side.',
  userWorkspaceSubtitle: 'User Side: Add farm entries for Admin approval and view Approved, Rejected, or Question alerts.',
  userAccountInvitedNotice: 'Connected as an authorized Farm User (User-Only access).',
  authorizedUsersLabel: 'Authorized User Emails (for separate User login)',
  authorizedUsersHint: 'Comma-separated emails (e.g. user@gmail.com)',
  adminEmailLabel: 'Admin Email',
  questionBadge: 'Question',
  askQuestionAction: 'Ask Question',
  askQuestionTitle: 'Ask User a Question',
  askQuestionPlaceholder: 'Write your question or clarification request...',
  rejectWithReasonTitle: 'Reject Entry',
  rejectReasonPlaceholder: 'Reason for rejection (optional)...',
  approveWithNoteTitle: 'Approve Entry',
  approveNotePlaceholder: 'Approval note (optional)...',
  adminQuestionLabel: 'Admin Question:',
  adminRejectionLabel: 'Rejection Reason:',
  adminNoteLabel: 'Admin Note:',
  userReplyLabel: 'User Reply:',
  replyAndResubmitAction: 'Reply & Resubmit',
  replyModalTitle: 'Reply to Admin Question',
  replyPlaceholder: 'Write your reply or clarification...',
  entryQuestionSentMsg: 'Question sent to user with notification',
  entryResubmittedMsg: 'Your reply & entry were resubmitted for Admin approval',
  notificationsTitle: 'Notifications',
  noNotificationsYet: 'No notifications yet.',
  markAllReadAction: 'Mark all read',
  notifApprovedTitle: 'Entry Approved',
  notifRejectedTitle: 'Entry Rejected',
  notifQuestionTitle: 'Admin Asked a Question',
  notifNewEntryTitle: 'New Entry from User',
  notifUserReplyTitle: 'User Replied to Question',
  userAddDataHeading: 'Add New Entry (For Approval)',
  userMyEntriesHeading: 'Submitted Entries & Status',
  adminPendingSectionHint: 'Approve, reject, or ask a question on user entries. The user is notified automatically.',
  userCannotAccessAdminMsg: 'Admin section is restricted to Admin only.',
  questionRequiredError: 'Please enter a question for the user',
  enterPinLoginAction: 'Enter PIN',
  userChangePinTitle: 'Change Your User PIN',
  userChangePinSubtitle:
    'You are signing in for the second time. Please set your own personal PIN code to continue.',
  newUserPinLabel: 'New User PIN (4+ digits)',
  confirmPinLabel: 'Confirm New PIN',
  pinMismatchError: 'PIN codes do not match',
  changeMyPinMenu: 'Change My PIN',
  adminSetsUserPinHint:
    'Admin sets the initial User PIN. User logs in once with it, and on the 2nd login changes to their own PIN.',
  userCreatePinPrompt: 'Enter any 4+ digit PIN of your choice to set your PIN',
  resetUserPinAction: 'Reset User PIN',
  userPinResetMsg: 'User PIN reset! The user can now enter a new PIN of their choice.',
  clientUserEmailMenu: 'Client User (Abdullah) Email',
  clientUserAbdullahEmailLabel: 'Client User (Abdullah) Google Email',
  clientUserAbdullahEmailHint: 'abdullahnizamanitalhar@gmail.com',
  extraAuthorizedEmailsLabel: 'Other Authorized User Emails (optional)',
  clientEmailSyncedNotice: 'Synced with client user email:',
  clientEmailSavedSyncMsg: 'Client user email saved & all farm records synced!',
  userSignInEmailToSyncPrompt: 'Sign in with your Google email to keep your data synced with Admin',
  userDashboardReadOnlyHint:
    'View & Add only — you can view records and add new entries, while only Admin can edit, delete, or approve.',
  flockPhotosTitle: 'Sheep Photos',
  flockPhotosEmpty: 'Tap Camera to add sheep photos',
  photoSavedMsg: 'Sheep photo saved',
  photoDeletedMsg: 'Photo removed',
  changeDashboardBg: 'Change Background',
  resetDashboardBg: 'Default',
  dashboardBgSavedMsg: 'Dashboard background updated',
  dashboardBgResetMsg: 'Default dashboard background restored',
  offlineNotSyncedUserWarning:
    'Offline Mode: Your entries are staying on this phone only and are NOT reaching Admin! Sign in with Google to sync with Admin.',
  offlineNotSyncedAdminWarning:
    'Offline Mode: Sign in with Google to receive User entries and sync across devices.',
  signInAndSyncNowAction: 'Sign in with Google & Sync Now',
  offlinePinSyncWarning:
    'To sync data with Admin from another city, tap "Continue with Google" above first. Without Google sign-in, entries stay local only.',
  googleSheetConnectedBadge: 'Google Sheet Admin Backup Active (Approved Only)',
  googleSheetMissingBadge: 'Google Sheet URL Not Set',
  googleSheetMissingToast: 'Please paste your Google Apps Script Web App URL in Backup Settings.',
  googleSheetSetupHint:
    'Live device sync runs solely through Firebase (Gmail). Google Sheet saves only Admin-approved entries. Copy the new script above into Google Sheet (Extensions > Apps Script), choose Deploy > Manage deployments > Edit > New version > Deploy, then tap "Backup Now" once to remove old duplicate rows.',
  googleSheetInvalidUrlWarning:
    'Warning: Paste the Apps Script Web App URL ending in /exec, not the regular Google Spreadsheet URL.',
  emailLoginHeading: 'Sign in with Email & Password',
  emailInputLabel: 'Email',
  passwordInputLabel: 'Password',
  signInWithEmailAction: 'Login with Password',
  forgotPasswordAction: 'Forgot Password? Send Reset Email',
  passwordResetSentMsg: 'Password reset link sent to your email.',
  emailVerificationNeededMsg:
    'Your email address is not verified yet. Please open the verification link sent to your inbox, then tap Refresh.',
  resendVerificationAction: 'Resend Verification Email',
  verificationEmailSentMsg: 'Verification email sent — check your inbox then tap Refresh.',
  refreshVerificationAction: 'I Verified — Refresh',
  emailAuthDisabledMsg:
    'Email/Password sign-in is disabled in Firebase Console (auth/operation-not-allowed). Enable Email/Password under Firebase Console > Authentication > Sign-in method, or use "Continue with Google" above.',
  invalidEmailCredentialMsg:
    'Incorrect email or password, or no password is set for this user (check spelling, e.g. alamnizamani@gmail.com).',
  googleLoginEasyHint:
    'Both Admin and Caretaker sign in directly using the Google button above with their Gmail — all user entries sync straight to Admin.',
  emailLoginOptionalToggle: 'Email & Password Login (Optional)',
  signUpWithEmailAction: 'Create Account (Sign Up)',
  emailSignInTabLabel: 'Sign In',
  emailSignUpTabLabel: 'Create Account',
  emailAlreadyInUseMsg: 'This email is already registered — switch to Sign In with your password.',
  weakPasswordMsg: 'Password must be at least 6 characters long.',
  googleSignInAndroidSha1Hint:
    'Add this Android App SHA-1 fingerprint to Firebase Console (Project Settings > Android app: site.rawbyte.flockledger), OR sign in immediately using Email & Password below:',
  androidSha1CopyLabel: 'Copy SHA-1',
  androidAppSignatureLabel: 'Android App ID & SHA-1 Certificate',
  googlePopupBlockedMsg: 'Popup was blocked — redirecting to Google Sign-In...',
  googleAuthNetworkErrorMsg: 'Network error reaching Firebase. Check your connection and try again.',
  googleAuthUnauthorizedDomainMsg:
    'This domain is not added in Firebase Authentication. Use the Android app (Play Store AAB) directly, or add the domain in Firebase Console > Authorized domains, or sign in with Email & Password below:',
  copyDomainAction: 'Copy Domain',
  cloudSyncRetryAction: 'Retry Sync',
  testFirebaseConnectionAction: 'Check Firebase Connection',
  firebaseConnectionOkMsg: 'Connected to Firebase Firestore server.',
  firebaseConnectionFailMsg: 'Could not reach Firebase server:',
  connectSyncTitle: 'Connect, Sync & Data Safety',
  connectSyncMenuLabel: 'Connect, Sync & Backup',
  connectedAdminStatus: 'Admin Account Connected & Live',
  connectedUserStatus: 'User Account Linked & Synced with Admin',
  waitingInviteTitle: 'Not Linked to Admin Farm Yet',
  waitingInviteBody:
    'Send your Gmail below to the Admin so they can add it in Farm Settings, then tap Check Admin Link & Sync.',
  checkAdminInviteAction: 'Check Admin Link & Sync',
  copyMyGmailAction: 'Copy My Gmail',
  quickConnectUserTitle: 'Connect & Sync User Account',
  connectUserAndSyncAction: 'Link User & Sync Now',
  copyUserGuideAction: 'Copy User Setup Guide',
  userInviteGuideCopiedMsg: 'User setup message copied — paste and send it on WhatsApp!',
  userInviteGuideTemplate:
    'Open the FlockLedger Android app (site.rawbyte.flockledger), tap "Continue with Google", and sign in with: %s — you can view records and add new entries live with Admin.',
  pendingUploadsLabel: 'Pending Cloud Uploads',
  allDataSafeSyncedLabel: 'All records are safely backed up in Cloud & Local Snapshots',
  lastSyncedLabel: 'Last synced',
  notSyncedYetLabel: 'Not yet',
  uploadPendingNowAction: 'Upload %d Pending Item(s) Now',
  dualAccountStepAdmin: 'Admin (alamnizamani@gmail.com): Sign in on the FlockLedger Android app.',
  dualAccountStepUser: 'User (Abdullah): Sign in with abdullahnizamanitalhar@gmail.com — view & add entries only.',
  keepSingleFarmTitle: 'Keep One Farm & Remove Extra Farms',
  keepSingleFarmHint:
    'Saves a full JSON backup file first, then deletes confusing extra farms on Firebase so only one clean farm remains.',
  todayEntriesCountLabel: '%d today',
  keepOnlyThisFarmAction: 'Save Backup & Keep Only This Farm',
  keepSingleFarmConfirmMsg:
    'A full JSON backup will download first, then %d other farm(s) will be removed from Firebase, keeping "%s". Continue?',
  singleFarmKeptMsg: 'Backup saved — only "%s" is now active.',
  installAndroidAppAction: 'Install Android App',
  installAppGuideTitle: 'Install FlockLedger on Phone',
  installAppAndroidSteps:
    '1. Open the app in Android Chrome.\n2. Tap the 3-dot menu (⋮) in the top corner.\n3. Tap "Install app" or "Add to Home screen" — FlockLedger will install on your Android home screen like a native app.',
  installAppIOSSteps:
    '1. Tap the Share button in Safari.\n2. Scroll down and tap "Add to Home Screen".',
  offlineBannerMsg: 'Offline Mode — Using cached data.',
  bsAssetsHeading: 'ASSETS',
  bsLiabilitiesHeading: 'LIABILITIES',
  bsOwnerEquityHeading: "OWNER'S EQUITY",
  bsLivestockInventory: 'Livestock Inventory',
  bsCashInHand: 'Cash in Hand',
  bsLoansReceivable: 'Loans Receivable',
  bsMachineryEquipment: 'Machinery and Equipment',
  bsOtherReceivables: 'Credit Sales & Shepherd Advances',
  bsLoansTaken: 'Loans Taken',
  bsOutstandingPayables: 'Outstanding Payables',
  bsOwnerCapital: 'Owner Capital',
  bsCurrentYearProfitLoss: 'Current Year Profit/Loss',
  bsRetainedEarnings: 'Retained Earnings',
  bsEquationLabel: "Assets = Liabilities + Owner's Equity",
  showEntriesAction: 'Show Entries',
  hideEntriesAction: 'Hide Entries',
  filterWeekly: 'Weekly',
  filterAllDates: 'All Dates',
  previousWeekAction: 'Prev Week',
  nextWeekAction: 'Next Week',
  clientApprovedBannerTitle: 'Your Entry Has Been Accepted by Admin',
  userOnlineLabel: 'User Active in App',
  userOfflineLabel: 'User Inactive / Logged Out',
  navAnimals: 'Animal Register',
  animalRegisterTitle: 'Complete Animal Register',
  animalRegisterSubtitle: 'Track bought sheep, farm births, adult rams & ewes, young lambs, growth, sales, deaths, and animal photos',
  addAnimalAction: 'Add Animal / Birth',
  editAnimalTitle: 'Edit Animal Record',
  tradeLedgerTab: 'Trade Ledger',
  animalRegisterTab: 'Animal Register',
  stockManagerTab: 'Stock & Sales',
  stockSectionTitle: 'Farm Stock & Sales Management',
  stockSectionSubtitle: 'Track leftover stock, record stock sales, and reinvest in new items',
  stockAddAction: 'Add New Stock',
  stockSaleAction: 'Stock Sale',
  stockExchangeAction: 'Stock Sale & Replacement',
  stockItemName: 'Stock Item Name',
  stockCategory: 'Category',
  stockUnit: 'Unit (Bags, Kg, Head, etc.)',
  stockTotalQty: 'Total Initial Stock',
  stockUsedQty: 'Used / Consumed',
  stockSoldQty: 'Sold from Stock',
  stockRemainingQty: 'Remaining Leftover Stock',
  stockUnitCost: 'Unit Purchase Cost',
  stockTotalCost: 'Total Investment',
  stockUnitSalePrice: 'Sale Price per Unit',
  stockTotalRevenue: 'Total Sale Revenue',
  stockLeftoverBadge: 'Leftover Stock',
  stockReinvestAction: 'Buy Replacement Item',
  stockReinvestTitle: 'Buy New Item with Sale Proceeds',
  stockReinvestSubtitle: 'Reinvest stock sale revenue into new livestock, feed, or supplies',
  stockExchangeTitle: 'Sell Stock & Buy Replacement',
  stockExchangeSubtitle: 'Sell leftover stock and immediately purchase another item',
  stockSurplusCash: 'Surplus Cash (Added to Farm Funds)',
  stockDeficitCash: 'Deficit / Extra Cash Needed',
  stockEvenExchange: 'Exact Even Value Trade',
  stockNoItems: 'No stock items recorded yet',
  animalOriginLabel: 'Origin (How Added)',
  originBoughtLabel: 'Bought with Money',
  originBornLabel: 'Born on Farm',
  originOpeningLabel: 'Opening Flock',
  animalSexLabel: 'Gender',
  sexMaleLabel: 'Male (Ram / Buck Lamb)',
  sexFemaleLabel: 'Female (Ewe / Ewe Lamb)',
  animalStageLabel: 'Age Stage',
  stageAdultLabel: 'Adult (Ram / Ewe)',
  stageLambLabel: 'Young Lamb (Phar)',
  adultRamsLabel: 'Adult Rams (Male)',
  adultEwesLabel: 'Adult Ewes (Female)',
  totalLambsLabel: 'Total Lambs',
  maleLambsLabel: 'Male Lambs',
  femaleLambsLabel: 'Female Lambs',
  bornTotalLabel: 'Born on Farm',
  bornMalesLabel: 'Born Male',
  bornFemalesLabel: 'Born Female',
  boughtAnimalsLabel: 'Bought (Paid)',
  soldAnimalsLabel: 'Total Sold',
  diedAnimalsLabel: 'Total Died',
  activeHerdLabel: 'Active Animals',
  activeMalesLabel: 'Total Males',
  activeFemalesLabel: 'Total Females',
  animalTagLabel: 'Tag / ID Number (optional)',
  animalTagHint: 'e.g. G-01 or Lamb-12',
  animalNameLabel: 'Animal Name / Description',
  animalNameHint: 'e.g. White Ram or Twin Lamb',
  animalCountLabel: 'Headcount',
  motherTagLabel: 'Mother Tag / Name (optional)',
  motherTagHint: 'e.g. Ewe #5',
  breedColorLabel: 'Breed / Color / Markings (optional)',
  breedColorHint: 'e.g. White, Brown face',
  purchasePriceOptionalLabel: 'Purchase Price PKR (optional)',
  salePriceOptionalLabel: 'Sale Price PKR (optional)',
  animalDateLabel: 'Birth / Entry Date',
  animalPhotoHeading: 'Animal Photo (Camera / Gallery)',
  cameraButtonAction: 'Camera (Take Photo)',
  promoteToAdultAction: 'Grow to Adult Flock',
  markSoldAction: 'Mark Sold',
  markDeadAction: 'Mark Died',
  animalStatusActive: 'In Flock',
  animalStatusSold: 'Sold',
  animalStatusDead: 'Died',
  animalFilterAll: 'All',
  animalSearchPlaceholder: 'Search by tag, name, mother, or color...',
  animalEmptyTitle: 'No animals registered yet',
  animalEmptyBody: 'Add newborn lambs, adult rams, ewes, or purchased sheep with camera photos.',
  importFromTradeAction: 'Import Existing Bought / Opening Flock from Trade',
  importedAnimalsMsg: 'Imported %d livestock records into Animal Register!',
  animalSavedMsg: 'Animal record saved',
  animalPromotedMsg: 'Lamb promoted to adult flock!',
  animalOutcomeSavedMsg: 'Animal status updated',
  animalDeletedMsg: 'Animal record removed',
  outcomeCountLabel: 'Number of animals',
  confirmOutcomeAction: 'Confirm Update',
  tradeSummaryCompareHint: 'Trade Ledger Flock Count',
  biometricSectionTitle: 'Shepherd Payment Biometric Verification (Thumb / Face / Camera)',
  biometricSectionSubtitle:
    'Verify salary or advance handover with phone Thumb/Face biometric or live Camera Face / Thumb photo proof.',
  biometricThumbFaceBtn: 'Thumb / Face Biometric',
  biometricCameraFaceBtn: 'Live Camera Face',
  biometricThumbPhotoBtn: 'Thumb / Cash Photo',
  biometricVerifiedBadge: 'Biometric Verified',
  biometricMethodAndroidLabel: 'Phone Thumb / Face Biometric',
  biometricMethodWebAuthnLabel: 'Device Biometric',
  biometricMethodCameraFaceLabel: 'Camera Face Verification',
  biometricMethodThumbPhotoLabel: 'Thumb / Cash Photo Proof',
  biometricViewPhotoBtn: 'Biometric Photo',
  biometricClearBtn: 'Clear',
  biometricEnterShepherdFirst: 'Enter or select the shepherd name above first.',
  biometricCaptureBtn: 'Capture & Verify',
  biometricFlipCameraBtn: 'Switch Camera',
  biometricNotAvailableFallback:
    'Thumb/Face biometric is not enrolled on this device — use Live Camera Face or Thumb/Cash Photo instead.',
  biometricCancelledMsg: 'Biometric verification was cancelled.',
  biometricCameraErrorMsg: 'Live preview unavailable — opening device camera instead.',
  biometricUnverifiedHint: 'Optional, recommended when handing over salary or advance cash.',
  manageShepherdsMenu: 'Manage Shepherds (CNIC / Phone)',
  manageShepherdsTitle: 'Shepherd Directory & Management',
  manageShepherdsSubtitle: 'Admin can register new shepherds, edit name, CNIC & phone number, or delete shepherds.',
  registerShepherdAction: 'Register New Shepherd',
  registerShepherdTitle: 'Register New Shepherd',
  editShepherdTitle: 'Edit Shepherd Details',
  editShepherdAction: 'Edit',
  deleteShepherdTitle: 'Delete Shepherd',
  deleteShepherdAction: 'Delete',
  deleteShepherdConfirmMsg: 'Are you sure you want to delete shepherd "%s" from the active roster?',
  deleteShepherdLedgerKeepNote: 'Note: %d existing salary/advance ledger entries for this shepherd will stay intact in farm accounts.',
  shepherdCnicLabel: 'CNIC Number',
  shepherdCnicHint: 'e.g. 41304-1234567-1',
  shepherdPhoneLabel: 'Phone Number',
  shepherdFatherNameLabel: "Father's Name",
  shepherdFatherNameHint: "Enter father's name",
  shepherdFixedSalaryLabel: 'Fixed Salary',
  shepherdFixedSalaryHint: 'Monthly salary',
  shepherdPhoneHint: 'e.g. 0300-1234567',
  shepherdTakenLabel: 'Advance Taken',
  shepherdBalanceLabel: 'Balance',
  shepherdCountLabel: '%d registered shepherds',
  shepherdDirectorySearchHint: 'Search shepherd by name, CNIC, or phone...',
  shepherdNoDetailsHint: 'CNIC & phone not added yet',
  shepherdAlreadyExistsMsg: 'A shepherd with this name already exists',
  shepherdRegisteredMsg: 'New shepherd registered successfully',
  shepherdUpdatedMsg: 'Shepherd details updated',
  shepherdDeletedMsg: 'Shepherd deleted from active roster',
  shepherdFormerLedgerHeading: 'Former / Unlisted Shepherds (Ledger History)',
  shepherdReRegisterAction: 'Re-register',
  shepherdPhotoHeading: 'Shepherd Photo',
  shepherdPhotoAddCamera: 'Take Photo (Camera)',
  shepherdPhotoAddGallery: 'Upload from Gallery',
  shepherdPhotoRemove: 'Remove Photo',
  shepherdPhotoNone: 'No photo uploaded',
  salaryAdviceTitle: 'Salary Advice / Payslip',
  salaryAdviceAction: 'Salary Advice',
  salaryAdvicePrintA4: 'Print / Save PDF (A4)',
  salaryAdviceSlipNo: 'Slip No',
  salaryAdviceDate: 'Date',
  salaryAdvicePeriod: 'Month / Period',
  shepherdFixedSalary: 'Fixed Salary',
  shepherdBonus: 'Bonus',
  shepherdAdvanceTaken: 'Advance Taken',
  shepherdDeductions: 'Deductions (Advance Recovery)',
  shepherdNetSalary: 'Net Payable',
  salaryAdviceGross: 'Gross Earnings',
  salaryAdviceNetPayable: 'Net Payable Salary',
  salaryAdviceOutstandingAdvance: 'Remaining Advance Balance',
  salaryAdviceRecentEntries: 'Recent Ledger Transactions',
  salaryAdviceShepherdSignature: 'Shepherd Signature / Thumbprint',
  salaryAdviceAdminSignature: 'Farm Admin / Manager Signature',
  salaryAdviceShareWhatsApp: 'Share via WhatsApp',
  salaryAdviceCopied: 'Salary Advice copied to clipboard',
  shepherdFatherPrefix: 's/o',
  shepherdAdminOnlyEditNote: 'Only Admin can register, edit, or delete shepherds.',
};

export function getStrings(lang: AppLanguage): AppStrings {
  return lang === AppLanguage.SINDHI ? sindhiStrings : englishStrings;
}

export function getCategoryLabel(cat: EntryCategory, s: AppStrings): string {
  switch (cat) {
    case EntryCategory.EXPENSE:
      return s.catExpense;
    case EntryCategory.LAND_EXPENSE:
      return s.catLandExpense;
    case EntryCategory.MEDICINE_VET:
      return s.catMedicineVet;
    case EntryCategory.LIVESTOCK_BUY:
      return s.catLivestockBuy;
    case EntryCategory.LIVESTOCK_SELL:
      return s.catLivestockSell;
    case EntryCategory.LIVESTOCK_DEATH:
      return s.catLivestockDeath;
    case EntryCategory.SHEPHERD_ADVANCE:
      return s.catShepherdAdvance;
    case EntryCategory.SHEPHERD_ADVANCE_RECOVERY:
      return s.catAdvanceRecovery;
    case EntryCategory.SHEPHERD_SALARY:
      return s.catShepherdSalary;
    case EntryCategory.OWNER_FUNDS:
      return s.catOwnerFunds;
    case EntryCategory.OTHER_INCOME:
      return s.catOtherIncome;
    case EntryCategory.LAND_INCOME:
      return s.catLandIncome;
    case EntryCategory.LOAN_TAKEN:
      return s.catLoanTaken;
    case EntryCategory.LOAN_GIVEN:
      return s.catLoanGiven;
    case EntryCategory.LOAN_REPAY:
      return s.catLoanRepay;
    case EntryCategory.LOAN_RECOVER:
      return s.catLoanRecover;
    case EntryCategory.SUPPLIER_PAYMENT:
      return s.catSupplierPayment;
    case EntryCategory.JOURNAL_VOUCHER:
      return s.catJournalVoucher;
  }
}

export function getSubCategoryLabel(sub: ExpenseSubCategory, s: AppStrings): string {
  switch (sub) {
    case ExpenseSubCategory.TREATMENT:
      return s.subTreatment;
    case ExpenseSubCategory.FEED:
      return s.subFeed;
    case ExpenseSubCategory.FOOD:
      return s.subFood;
    case ExpenseSubCategory.FUEL:
      return s.subFuel;
    case ExpenseSubCategory.SHEPHERD_BONUS:
      return s.subShepherdBonus;
    case ExpenseSubCategory.FARM_MAINTENANCE:
      return s.subMaintenance;
    case ExpenseSubCategory.MACHINERY:
      return s.subMachinery;
    case ExpenseSubCategory.OTHER:
      return s.subOther;
  }
}

export function getLandSubCategoryLabel(
  sub: LandExpenseSubCategory,
  s: AppStrings,
): string {
  switch (sub) {
    case LandExpenseSubCategory.TRACTOR:
      return s.landSubTractor;
    case LandExpenseSubCategory.LABOR:
      return s.landSubLabor;
    case LandExpenseSubCategory.WATER:
      return s.landSubWater;
    case LandExpenseSubCategory.FERTILIZER:
      return s.landSubFertilizer;
    case LandExpenseSubCategory.SEED:
      return s.landSubSeed;
    case LandExpenseSubCategory.SPRAY:
      return s.landSubSpray;
  }
}

export function getAnySubCategoryLabel(
  category: EntryCategory,
  rawSub: string | null | undefined,
  s: AppStrings,
): string | null {
  if (!rawSub) return null;
  if (
    category === EntryCategory.EXPENSE &&
    Object.values(ExpenseSubCategory).includes(rawSub as ExpenseSubCategory)
  ) {
    return getSubCategoryLabel(rawSub as ExpenseSubCategory, s);
  }
  if (
    category === EntryCategory.LAND_EXPENSE &&
    Object.values(LandExpenseSubCategory).includes(rawSub as LandExpenseSubCategory)
  ) {
    return getLandSubCategoryLabel(rawSub as LandExpenseSubCategory, s);
  }
  return null;
}

export function getCategoryColor(cat: EntryCategory): string {
  switch (cat) {
    case EntryCategory.EXPENSE:
      return '#C04235';
    case EntryCategory.LAND_EXPENSE:
      return '#B45309';
    case EntryCategory.MEDICINE_VET:
      return '#1B6B8A';
    case EntryCategory.LIVESTOCK_BUY:
      return '#0E7466';
    case EntryCategory.LIVESTOCK_SELL:
      return '#237A3F';
    case EntryCategory.LIVESTOCK_DEATH:
      return '#C04235';
    case EntryCategory.SHEPHERD_ADVANCE:
      return '#6C4B9E';
    case EntryCategory.SHEPHERD_ADVANCE_RECOVERY:
      return '#0E7466';
    case EntryCategory.SHEPHERD_SALARY:
      return '#3B5998';
    case EntryCategory.OWNER_FUNDS:
      return '#B57214';
    case EntryCategory.OTHER_INCOME:
      return '#237A3F';
    case EntryCategory.LAND_INCOME:
      return '#15803D';
    case EntryCategory.LOAN_TAKEN:
      return '#B45309';
    case EntryCategory.LOAN_REPAY:
      return '#C04235';
    case EntryCategory.LOAN_GIVEN:
      return '#0F766E';
    case EntryCategory.LOAN_RECOVER:
      return '#237A3F';
    case EntryCategory.SUPPLIER_PAYMENT:
      return '#C04235';
    case EntryCategory.JOURNAL_VOUCHER:
      return '#8B5CF6';
  }
}
