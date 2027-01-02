import {
  AnimalRecord,
  AnimalRegisterSummary,
  ApprovalStatus,
  BudgetAlertLevel,
  CategoryBudgetStatus,
  DashboardEntryFilterMode,
  EntryCategory,
  ExpenseSubCategory,
  Farm,
  FarmSummary,
  LandExpenseSubCategory,
  LedgerEntry,
  LoanPartySummary,
  MonthlyBudgetStatus,
  PaymentMethod,
  ReportFilterMode,
  ShepherdLedgerSummary,
} from '../types/farm';

export function parseEntryCategory(raw?: string | null): EntryCategory {
  if (raw && Object.values(EntryCategory).includes(raw as EntryCategory)) {
    return raw as EntryCategory;
  }
  return EntryCategory.EXPENSE;
}

export function parseExpenseSubCategory(raw?: string | null): ExpenseSubCategory | null {
  if (raw && Object.values(ExpenseSubCategory).includes(raw as ExpenseSubCategory)) {
    return raw as ExpenseSubCategory;
  }
  return null;
}

export function parseLandExpenseSubCategory(
  raw?: string | null,
): LandExpenseSubCategory | null {
  if (
    raw &&
    Object.values(LandExpenseSubCategory).includes(raw as LandExpenseSubCategory)
  ) {
    return raw as LandExpenseSubCategory;
  }
  return null;
}

export function parsePaymentMethod(raw?: string | null): PaymentMethod {
  return raw === PaymentMethod.CREDIT ? PaymentMethod.CREDIT : PaymentMethod.CASH;
}

export function parseApprovalStatus(raw?: string | null): ApprovalStatus {
  if (raw && Object.values(ApprovalStatus).includes(raw as ApprovalStatus)) {
    return raw as ApprovalStatus;
  }
  return ApprovalStatus.APPROVED;
}

export function computeFarmSummary(
  farm: Farm | null,
  entries: LedgerEntry[],
  animals: AnimalRecord[] = [],
): FarmSummary {
  const pendingApprovalCount = entries.filter((e) => e.approvalStatus === ApprovalStatus.PENDING).length;
  const questionPendingCount = entries.filter((e) => e.approvalStatus === ApprovalStatus.QUESTION).length;
  const approvedEntries = entries.filter((e) => e.approvalStatus === ApprovalStatus.APPROVED);

  let ownerFunds = 0;
  let ownerFundsCash = 0;
  let ownerFundsCredit = 0;
  let livestockSellRev = 0;
  let livestockSellCash = 0;
  let livestockSellCredit = 0;
  let otherIncome = 0;
  let otherIncomeCash = 0;
  let otherIncomeCredit = 0;

  let generalExpenses = 0;
  let generalExpensesCash = 0;
  let generalExpensesCredit = 0;
  let medicineVet = 0;
  let medicineVetCash = 0;
  let medicineVetCredit = 0;
  let livestockBuyCost = 0;
  let livestockBuyCash = 0;
  let livestockBuyCredit = 0;

  let advances = 0;
  let advancesCash = 0;
  let advancesCredit = 0;
  let advanceRecovery = 0;
  let advanceRecoveryCash = 0;
  let advanceRecoveryCredit = 0;
  let salaries = 0;
  let salariesPaidCash = 0;
  let salariesPayableCredit = 0;
  let supplierPaymentsCash = 0;
  let supplierPaymentsCredit = 0;

  let loansTaken = 0;
  let loansTakenCash = 0;
  let loansTakenCredit = 0;
  let loansRepaid = 0;
  let loansRepaidCash = 0;
  let loansRepaidCredit = 0;
  let loansGiven = 0;
  let loansGivenCash = 0;
  let loansGivenCredit = 0;
  let loansRecovered = 0;
  let loansRecoveredCash = 0;
  let loansRecoveredCredit = 0;

  let boughtCount = 0;
  let soldCount = 0;
  let deathCount = 0;

  const currentCalendarYear = new Date().getFullYear();
  let priorBoughtCount = 0;
  let priorSoldCount = 0;
  let priorDeathCount = 0;
  let priorLivestockBuyCost = 0;
  let priorLivestockSellRev = 0;
  let priorOtherIncome = 0;
  let priorGeneralExpenses = 0;
  let priorMachineryExpenses = 0;
  let priorMedicineVet = 0;
  let priorSalaries = 0;

  const subTotals: Partial<Record<ExpenseSubCategory, number>> = {};
  const landSubTotals: Partial<Record<LandExpenseSubCategory, number>> = {};
  const shepherdMap = new Map<string, LedgerEntry[]>();
  const loanMap = new Map<string, LedgerEntry[]>();

  const pushMap = (map: Map<string, LedgerEntry[]>, key: string, entry: LedgerEntry) => {
    const existing = map.get(key);
    if (existing) existing.push(entry);
    else map.set(key, [entry]);
  };

  for (const entry of approvedEntries) {
    const isCash = entry.paymentMethod === PaymentMethod.CASH;
    const isPriorYear = new Date(entry.entryDateMillis).getFullYear() < currentCalendarYear;
    switch (entry.category) {
      case EntryCategory.OWNER_FUNDS:
        ownerFunds += entry.amount;
        if (isCash) ownerFundsCash += entry.amount;
        else ownerFundsCredit += entry.amount;
        break;
      case EntryCategory.OTHER_INCOME:
      case EntryCategory.LAND_INCOME:
        otherIncome += entry.amount;
        if (isPriorYear) priorOtherIncome += entry.amount;
        if (isCash) otherIncomeCash += entry.amount;
        else otherIncomeCredit += entry.amount;
        break;
      case EntryCategory.EXPENSE: {
        generalExpenses += entry.amount;
        if (isPriorYear) priorGeneralExpenses += entry.amount;
        if (isCash) generalExpensesCash += entry.amount;
        else generalExpensesCredit += entry.amount;
        const sub = parseExpenseSubCategory(entry.subCategory) ?? ExpenseSubCategory.OTHER;
        subTotals[sub] = (subTotals[sub] ?? 0) + entry.amount;
        if (isPriorYear && sub === ExpenseSubCategory.MACHINERY) {
          priorMachineryExpenses += entry.amount;
        }
        // Only a bonus belongs to a shepherd; other expenses name suppliers here.
        if (sub === ExpenseSubCategory.SHEPHERD_BONUS && entry.shepherdName?.trim()) {
          pushMap(shepherdMap, entry.shepherdName.trim(), entry);
        }
        break;
      }
      case EntryCategory.LAND_EXPENSE: {
        generalExpenses += entry.amount;
        if (isPriorYear) priorGeneralExpenses += entry.amount;
        if (isCash) generalExpensesCash += entry.amount;
        else generalExpensesCredit += entry.amount;
        const landSub = parseLandExpenseSubCategory(entry.subCategory);
        if (landSub) {
          landSubTotals[landSub] = (landSubTotals[landSub] ?? 0) + entry.amount;
        }
        break;
      }
      case EntryCategory.MEDICINE_VET:
        medicineVet += entry.amount;
        if (isPriorYear) priorMedicineVet += entry.amount;
        if (isCash) medicineVetCash += entry.amount;
        else medicineVetCredit += entry.amount;
        break;
      case EntryCategory.LIVESTOCK_BUY:
        livestockBuyCost += entry.amount;
        if (isPriorYear) priorLivestockBuyCost += entry.amount;
        if (isCash) livestockBuyCash += entry.amount;
        else livestockBuyCredit += entry.amount;
        boughtCount += Math.round(entry.livestockCount);
        if (isPriorYear) priorBoughtCount += Math.round(entry.livestockCount);
        break;
      case EntryCategory.LIVESTOCK_SELL:
        livestockSellRev += entry.amount;
        if (isPriorYear) priorLivestockSellRev += entry.amount;
        if (isCash) livestockSellCash += entry.amount;
        else livestockSellCredit += entry.amount;
        soldCount += Math.round(entry.livestockCount);
        if (isPriorYear) priorSoldCount += Math.round(entry.livestockCount);
        break;
      case EntryCategory.LIVESTOCK_DEATH:
        deathCount += Math.round(entry.livestockCount);
        if (isPriorYear) priorDeathCount += Math.round(entry.livestockCount);
        break;
      case EntryCategory.SHEPHERD_ADVANCE: {
        advances += entry.amount;
        if (isCash) advancesCash += entry.amount;
        else advancesCredit += entry.amount;
        const name = entry.shepherdName.trim() || 'Unknown';
        pushMap(shepherdMap, name, entry);
        break;
      }
      case EntryCategory.SHEPHERD_ADVANCE_RECOVERY: {
        advanceRecovery += entry.amount;
        if (isCash) advanceRecoveryCash += entry.amount;
        else advanceRecoveryCredit += entry.amount;
        const name = entry.shepherdName.trim() || 'Unknown';
        pushMap(shepherdMap, name, entry);
        break;
      }
      case EntryCategory.SHEPHERD_SALARY: {
        salaries += entry.amount;
        if (isPriorYear) priorSalaries += entry.amount;
        if (isCash) salariesPaidCash += entry.amount;
        else salariesPayableCredit += entry.amount;
        const name = entry.shepherdName.trim() || 'Unknown';
        pushMap(shepherdMap, name, entry);
        break;
      }
      case EntryCategory.LOAN_TAKEN: {
        loansTaken += entry.amount;
        if (isCash) loansTakenCash += entry.amount;
        else loansTakenCredit += entry.amount;
        const party = entry.shepherdName.trim() || entry.title.trim() || 'Unknown';
        pushMap(loanMap, party, entry);
        break;
      }
      case EntryCategory.LOAN_REPAY: {
        loansRepaid += entry.amount;
        if (isCash) loansRepaidCash += entry.amount;
        else loansRepaidCredit += entry.amount;
        const party = entry.shepherdName.trim() || entry.title.trim() || 'Unknown';
        pushMap(loanMap, party, entry);
        break;
      }
      case EntryCategory.LOAN_GIVEN: {
        loansGiven += entry.amount;
        if (isCash) loansGivenCash += entry.amount;
        else loansGivenCredit += entry.amount;
        const party = entry.shepherdName.trim() || entry.title.trim() || 'Unknown';
        pushMap(loanMap, party, entry);
        break;
      }
      case EntryCategory.LOAN_RECOVER: {
        loansRecovered += entry.amount;
        if (isCash) loansRecoveredCash += entry.amount;
        else loansRecoveredCredit += entry.amount;
        const party = entry.shepherdName.trim() || entry.title.trim() || 'Unknown';
        pushMap(loanMap, party, entry);
        break;
      }
      case EntryCategory.SUPPLIER_PAYMENT:
        if (isCash) supplierPaymentsCash += entry.amount;
        else supplierPaymentsCredit += entry.amount;
        break;
      case EntryCategory.JOURNAL_VOUCHER:
        if (entry.shepherdName) {
          const name = entry.shepherdName.trim();
          pushMap(shepherdMap, name, entry);
        }
        break;
    }
  }

  for (const name of farm?.shepherds ?? []) {
    const clean = name.trim();
    if (clean && !shepherdMap.has(clean)) {
      shepherdMap.set(clean, []);
    }
  }

  const shepherdBreakdown: ShepherdLedgerSummary[] = Array.from(shepherdMap.entries())
    .map(([shepherdName, list]) => {
      const totalAdvance = list
        .filter((e) => e.category === EntryCategory.SHEPHERD_ADVANCE)
        .reduce((s, e) => s + e.amount, 0);
      const advanceRec = list
        .filter((e) => e.category === EntryCategory.SHEPHERD_ADVANCE_RECOVERY)
        .reduce((s, e) => s + e.amount, 0);
      const salList = list.filter((e) => e.category === EntryCategory.SHEPHERD_SALARY);
      const totalSalary = salList.reduce((s, e) => s + e.amount, 0);
      const salaryPaid = salList
        .filter((e) => e.paymentMethod === PaymentMethod.CASH)
        .reduce((s, e) => s + e.amount, 0);
      const salaryPayable = salList
        .filter((e) => e.paymentMethod === PaymentMethod.CREDIT)
        .reduce((s, e) => s + e.amount, 0);
      const totalBonus = list
        .filter(
          (e) =>
            e.category === EntryCategory.EXPENSE &&
            (e.subCategory === ExpenseSubCategory.SHEPHERD_BONUS ||
              e.subCategory === 'SHEPHERD_BONUS'),
        )
        .reduce((s, e) => s + e.amount, 0);
      const outstandingAdvance = Math.max(0, totalAdvance - advanceRec);
      const netPayable = salaryPayable;
      return {
        shepherdName,
        totalAdvance,
        advanceRecovery: advanceRec,
        totalSalary,
        salaryPaid,
        salaryPayable,
        totalBonus,
        entryCount: list.length,
        outstandingAdvance,
        totalPaid: salaryPaid + totalAdvance,
        netPayable,
      };
    })
    .sort((a, b) => b.totalPaid + b.salaryPayable - (a.totalPaid + a.salaryPayable));

  const loanPartyBreakdown: LoanPartySummary[] = Array.from(loanMap.entries())
    .map(([partyName, list]) => {
      const taken = list
        .filter((e) => e.category === EntryCategory.LOAN_TAKEN)
        .reduce((s, e) => s + e.amount, 0);
      const repaid = list
        .filter((e) => e.category === EntryCategory.LOAN_REPAY)
        .reduce((s, e) => s + e.amount, 0);
      const given = list
        .filter((e) => e.category === EntryCategory.LOAN_GIVEN)
        .reduce((s, e) => s + e.amount, 0);
      const recovered = list
        .filter((e) => e.category === EntryCategory.LOAN_RECOVER)
        .reduce((s, e) => s + e.amount, 0);
      return {
        partyName,
        taken,
        repaid,
        given,
        recovered,
        payableRemaining: Math.max(0, taken - repaid),
        receivableRemaining: Math.max(0, given - recovered),
      };
    })
    .sort((a, b) => b.payableRemaining + b.receivableRemaining - (a.payableRemaining + a.receivableRemaining));

  const totalCashAvailable =
    ownerFundsCash + livestockSellCash + otherIncomeCash + loansTakenCash + loansRecoveredCash + advanceRecoveryCash;
  const totalOutflows =
    livestockBuyCash +
    generalExpensesCash +
    medicineVetCash +
    salariesPaidCash +
    advancesCash +
    loansGivenCash +
    loansRepaidCash +
    supplierPaymentsCash;
  const remainingCashBalance = totalCashAvailable - totalOutflows;

  const openingFlockCount = Math.max(0, Math.round(farm?.initialFlockCount ?? 0));
  const bornFlockCount = animals.reduce(
    (sum, animal) => (animal.origin === 'BORN' ? sum + getAnimalActiveCount(animal) : sum),
    0,
  );
  const purchasedCostFlockCount = Math.max(0, openingFlockCount + boughtCount - soldCount - deathCount);
  const currentFlockCount = Math.max(
    0,
    openingFlockCount + boughtCount + bornFlockCount - soldCount - deathCount,
  );
  const avgPurchaseCostPerSheep = boughtCount > 0 ? livestockBuyCost / boughtCount : 0;
  const livestockInventoryValue = purchasedCostFlockCount * avgPurchaseCostPerSheep;
  const openingFlockEquity = openingFlockCount * avgPurchaseCostPerSheep;
  const ownerCapitalTotal = ownerFunds + openingFlockEquity;

  const feedExpenses = subTotals[ExpenseSubCategory.FEED] ?? 0;
  const machineryEquipmentValue = subTotals[ExpenseSubCategory.MACHINERY] ?? 0;
  const operatingFarmExpenses = Math.max(0, generalExpenses - machineryEquipmentValue);
  const totalOperatingExpenses = operatingFarmExpenses + medicineVet + salaries;

  // Balance Sheet Liabilities & Receivables (keep Cash vs Non-Cash & overpayments strictly balanced)
  const netLoansTakenCash = loansTakenCash - loansRepaidCash;
  const netLoansGivenCash = loansGivenCash - loansRecoveredCash;
  // A CREDIT advance was paid by someone else, so it is also owed back to them.
  const netAdvancesCash = advancesCash + advancesCredit - advanceRecoveryCash;

  const loansPayableBalance = Math.max(0, netLoansTakenCash);
  const excessLoansRepaidReceivable = Math.max(0, -netLoansTakenCash);

  const loansReceivableBalance = Math.max(0, netLoansGivenCash) + excessLoansRepaidReceivable;
  const excessLoansRecoveredPayable = Math.max(0, -netLoansGivenCash);

  const shepherdAdvancesOutstanding = Math.max(0, netAdvancesCash);
  const excessAdvanceRecoveryPayable = Math.max(0, -netAdvancesCash);

  const accountsReceivableBalance = livestockSellCredit + otherIncomeCredit + ownerFundsCredit;
  const otherReceivablesBalance = accountsReceivableBalance + shepherdAdvancesOutstanding;
  const otherPayablesBalance =
    generalExpensesCredit +
    medicineVetCredit +
    livestockBuyCredit +
    salariesPayableCredit -
    supplierPaymentsCash -
    supplierPaymentsCredit +
    excessLoansRecoveredPayable +
    excessAdvanceRecoveryPayable +
    advancesCredit;

  // Note: Any non-cash loan/advance entries (rare CREDIT tag) cancel if also counted; cash-based financing keeps Cash & Balance Sheet 100% synced
  void loansTakenCredit;
  void loansRepaidCredit;
  void loansGivenCredit;
  void loansRecoveredCredit;
  void advanceRecoveryCredit;

  const totalAssets =
    remainingCashBalance +
    livestockInventoryValue +
    loansReceivableBalance +
    otherReceivablesBalance +
    machineryEquipmentValue;
  const totalLiabilities = loansPayableBalance + Math.max(0, otherPayablesBalance);
  const netAssets = totalAssets - totalLiabilities;

  const costOfLivestockSold = openingFlockEquity + livestockBuyCost - livestockInventoryValue;
  const retainedProfitLoss = livestockSellRev + otherIncome - costOfLivestockSold - totalOperatingExpenses;

  // Split Retained Profit/Loss cleanly into Prior Years Retained Earnings + Current Year Profit/Loss
  const priorEndingFlockCount = Math.max(0, openingFlockCount + priorBoughtCount - priorSoldCount - priorDeathCount);
  const priorEndingInventoryValue = priorEndingFlockCount * avgPurchaseCostPerSheep;
  const priorOperatingExpenses =
    Math.max(0, priorGeneralExpenses - priorMachineryExpenses) + priorMedicineVet + priorSalaries;
  const priorCostOfLivestockSold = openingFlockEquity + priorLivestockBuyCost - priorEndingInventoryValue;
  const priorRetainedEarnings =
    priorLivestockSellRev + priorOtherIncome - priorCostOfLivestockSold - priorOperatingExpenses;
  const currentYearProfitLoss = retainedProfitLoss - priorRetainedEarnings;

  const totalOwnerEquity = ownerCapitalTotal + priorRetainedEarnings + currentYearProfitLoss;

  return {
    ownerFundsReceived: ownerFunds,
    livestockSalesRevenue: livestockSellRev,
    otherIncomeTotal: otherIncome,
    generalExpenses,
    feedExpenses,
    operatingFarmExpenses,
    farmExpenseSubTotals: subTotals,
    landExpenseSubTotals: landSubTotals,
    medicineVetExpenses: medicineVet,
    livestockBuyCost,
    shepherdAdvancesTotal: advances,
    shepherdAdvanceRecoveryTotal: advanceRecovery,
    shepherdAdvancesOutstanding,
    shepherdSalariesTotal: salaries,
    shepherdSalariesPaid: salariesPaidCash,
    shepherdSalariesPayable: salariesPayableCredit,
    totalOperatingExpenses,
    loansTakenTotal: loansTaken,
    loansRepaidTotal: loansRepaid,
    loansGivenTotal: loansGiven,
    loansRecoveredTotal: loansRecovered,
    loansPayableBalance,
    loansReceivableBalance,
    totalCashAvailable,
    totalOutflows,
    remainingCashBalance,
    accountsReceivableBalance,
    otherReceivablesBalance,
    otherPayablesBalance,
    machineryEquipmentValue,
    livestockInventoryValue,
    totalAssets,
    totalLiabilities,
    netAssets,
    openingFlockEquity,
    ownerCapitalTotal,
    costOfLivestockSold,
    currentYearProfitLoss,
    priorRetainedEarnings,
    retainedProfitLoss,
    totalOwnerEquity,
    openingFlockCount,
    livestockBoughtCount: boughtCount,
    bornFlockCount,
    livestockSoldCount: soldCount,
    livestockDeathCount: deathCount,
    currentFlockCount,
    avgPurchaseCostPerSheep,
    pendingApprovalCount,
    questionPendingCount,
    shepherdBreakdown,
    loanPartyBreakdown,
  };
}

export function computeMonthlyBudgetStatus(
  entries: LedgerEntry[],
  feedCap: number,
  medVetCap: number,
  alertThresholdPercent = 80,
  nowMillis = Date.now(),
): MonthlyBudgetStatus {
  const now = new Date(nowMillis);
  const targetYear = now.getFullYear();
  const targetMonth = now.getMonth();

  let feedSpent = 0;
  let medVetSpent = 0;

  for (const entry of entries) {
    if (entry.approvalStatus !== ApprovalStatus.APPROVED) continue;
    const d = new Date(entry.entryDateMillis);
    if (d.getFullYear() !== targetYear || d.getMonth() !== targetMonth) continue;
    const sub = parseExpenseSubCategory(entry.subCategory);
    if (entry.category === EntryCategory.EXPENSE && sub === ExpenseSubCategory.FEED) {
      feedSpent += entry.amount;
    } else if (
      entry.category === EntryCategory.MEDICINE_VET ||
      (entry.category === EntryCategory.EXPENSE && sub === ExpenseSubCategory.TREATMENT)
    ) {
      medVetSpent += entry.amount;
    }
  }

  const evaluate = (spent: number, cap: number): CategoryBudgetStatus => {
    if (cap <= 0) {
      return {
        spentThisMonth: spent,
        monthlyCap: 0,
        utilizationFraction: 0,
        percentUsed: 0,
        remainingAmount: 0,
        alertLevel: BudgetAlertLevel.NONE,
        isCapSet: false,
        overAmount: 0,
      };
    }
    const ratio = spent / cap;
    const percentUsed = Math.floor(ratio * 100);
    let alertLevel = BudgetAlertLevel.NONE;
    if (spent >= cap) alertLevel = BudgetAlertLevel.EXCEEDED;
    else if (ratio * 100 >= alertThresholdPercent) alertLevel = BudgetAlertLevel.APPROACHING;

    return {
      spentThisMonth: spent,
      monthlyCap: cap,
      utilizationFraction: Math.min(1, Math.max(0, ratio)),
      percentUsed,
      remainingAmount: Math.max(0, cap - spent),
      alertLevel,
      isCapSet: true,
      overAmount: spent > cap ? spent - cap : 0,
    };
  };

  const feedBudget = evaluate(feedSpent, feedCap);
  const medVetBudget = evaluate(medVetSpent, medVetCap);

  return {
    monthTimestampMillis: nowMillis,
    alertThresholdPercent,
    feedBudget,
    medVetBudget,
    hasAnyCapSet: feedBudget.isCapSet || medVetBudget.isCapSet,
    hasAnyAlert:
      feedBudget.alertLevel !== BudgetAlertLevel.NONE ||
      medVetBudget.alertLevel !== BudgetAlertLevel.NONE,
  };
}

export function isCashInflowCategory(cat: EntryCategory): boolean {
  return (
    cat === EntryCategory.OWNER_FUNDS ||
    cat === EntryCategory.LIVESTOCK_SELL ||
    cat === EntryCategory.OTHER_INCOME ||
    cat === EntryCategory.LAND_INCOME ||
    cat === EntryCategory.LOAN_TAKEN ||
    cat === EntryCategory.LOAN_RECOVER ||
    cat === EntryCategory.SHEPHERD_ADVANCE_RECOVERY
  );
}

export function computeCashRunningBalances(entries: LedgerEntry[]): Record<string, number> {
  const chronological = [...entries].sort((a, b) => {
    if (a.entryDateMillis !== b.entryDateMillis) return a.entryDateMillis - b.entryDateMillis;
    if (a.createdAtMillis !== b.createdAtMillis) return a.createdAtMillis - b.createdAtMillis;
    return a.id.localeCompare(b.id);
  });

  const result: Record<string, number> = {};
  let running = 0;
  for (const entry of chronological) {
    const approved = entry.approvalStatus === ApprovalStatus.APPROVED;
    const isCash = entry.paymentMethod === PaymentMethod.CASH;
    if (approved && isCash && entry.category !== EntryCategory.LIVESTOCK_DEATH) {
      running += isCashInflowCategory(entry.category) ? entry.amount : -entry.amount;
    }
    result[entry.id] = running;
  }
  return result;
}

export function filterLedgerEntriesForReport(params: {
  entries: LedgerEntry[];
  mode: ReportFilterMode;
  year: number;
  monthZeroBased: number;
  selectedDateMillis?: number | null;
  filterCategory?: EntryCategory | null;
  filterSubCategory?: string | null;
  customStartMillis?: number | null;
  customEndMillis?: number | null;
  includePending?: boolean;
}): LedgerEntry[] {
  const {
    entries,
    mode,
    year,
    monthZeroBased,
    selectedDateMillis = null,
    filterCategory = null,
    filterSubCategory = null,
    customStartMillis = null,
    customEndMillis = null,
    includePending = true,
  } = params;

  const startBound =
    customStartMillis != null
      ? new Date(customStartMillis).setHours(0, 0, 0, 0)
      : null;
  const endBound =
    customEndMillis != null
      ? new Date(customEndMillis).setHours(23, 59, 59, 999)
      : null;

  const targetDateObj =
    selectedDateMillis != null ? new Date(selectedDateMillis) : null;

  return entries.filter((entry) => {
    if (entry.approvalStatus === ApprovalStatus.REJECTED) return false;
    if (!includePending && entry.approvalStatus !== ApprovalStatus.APPROVED) return false;

    const d = new Date(entry.entryDateMillis);
    const ey = d.getFullYear();
    const em = d.getMonth();

    switch (mode) {
      case ReportFilterMode.DAILY: {
        if (!targetDateObj) return true;
        return (
          ey === targetDateObj.getFullYear() &&
          em === targetDateObj.getMonth() &&
          d.getDate() === targetDateObj.getDate()
        );
      }
      case ReportFilterMode.MONTHLY:
        return ey === year && em === monthZeroBased;
      case ReportFilterMode.YEARLY:
        return ey === year;
      case ReportFilterMode.CATEGORY: {
        const catOk = filterCategory == null || entry.category === filterCategory;
        const subOk =
          filterSubCategory == null ||
          (entry.category === EntryCategory.EXPENSE &&
            (parseExpenseSubCategory(entry.subCategory) ?? ExpenseSubCategory.OTHER) ===
              filterSubCategory) ||
          (entry.category === EntryCategory.LAND_EXPENSE &&
            parseLandExpenseSubCategory(entry.subCategory) === filterSubCategory);
        return catOk && subOk;
      }
      case ReportFilterMode.CUSTOM: {
        const afterStart = startBound == null || entry.entryDateMillis >= startBound;
        const beforeEnd = endBound == null || entry.entryDateMillis <= endBound;
        return afterStart && beforeEnd;
      }
    }
  });
}

export function getWeekBounds(anchorMillis: number): { startMillis: number; endMillis: number } {
  const d = new Date(anchorMillis);
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMonday, 0, 0, 0, 0);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  return { startMillis: start.getTime(), endMillis: end.getTime() };
}

export function formatWeekRange(anchorMillis: number): string {
  const { startMillis, endMillis } = getWeekBounds(anchorMillis);
  const fmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' });
  const endFmt = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return `${fmt.format(new Date(startMillis))} – ${endFmt.format(new Date(endMillis))}`;
}

export function filterEntriesByPeriod(params: {
  entries: LedgerEntry[];
  mode: DashboardEntryFilterMode;
  weekAnchorMillis: number;
  year: number;
  monthZeroBased: number;
  customStartMillis?: number | null;
  customEndMillis?: number | null;
}): LedgerEntry[] {
  const {
    entries,
    mode,
    weekAnchorMillis,
    year,
    monthZeroBased,
    customStartMillis = null,
    customEndMillis = null,
  } = params;

  if (mode === 'ALL') return entries;

  if (mode === 'WEEKLY') {
    const { startMillis, endMillis } = getWeekBounds(weekAnchorMillis);
    return entries.filter((e) => e.entryDateMillis >= startMillis && e.entryDateMillis <= endMillis);
  }

  if (mode === 'MONTHLY') {
    return entries.filter((e) => {
      const d = new Date(e.entryDateMillis);
      return d.getFullYear() === year && d.getMonth() === monthZeroBased;
    });
  }

  if (mode === 'YEARLY') {
    return entries.filter((e) => new Date(e.entryDateMillis).getFullYear() === year);
  }

  const startBound =
    customStartMillis != null ? new Date(customStartMillis).setHours(0, 0, 0, 0) : null;
  const endBound =
    customEndMillis != null ? new Date(customEndMillis).setHours(23, 59, 59, 999) : null;

  return entries.filter((e) => {
    const afterStart = startBound == null || e.entryDateMillis >= startBound;
    const beforeEnd = endBound == null || e.entryDateMillis <= endBound;
    return afterStart && beforeEnd;
  });
}

export function formatPKR(amount: number, prefix = 'PKR'): string {
  const rounded = Math.round(amount);
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(rounded);
  return `${prefix} ${formatted}`;
}

export function formatDateShort(millis: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(millis));
}

export function formatDateTime(millis: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(millis));
}

export function formatMonthYear(year: number, monthZeroBased: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, monthZeroBased, 1));
}

export function toDateInputValue(millis: number): string {
  const d = new Date(millis);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromDateInputValue(val: string): number {
  const parts = val.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0).getTime();
  }
  return Date.now();
}

export function makeCleanId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function getAnimalActiveCount(animal: AnimalRecord): number {
  const total = Math.max(1, Math.round(animal.count || 1));
  const sold = Math.max(0, Math.round(animal.soldCount || 0));
  const dead = Math.max(0, Math.round(animal.deadCount || 0));
  return Math.max(0, total - sold - dead);
}

export function computeAnimalRegisterSummary(animals: AnimalRecord[]): AnimalRegisterSummary {
  let totalActiveCount = 0;
  let activeAdultRams = 0;
  let activeAdultEwes = 0;
  let activeTotalLambs = 0;
  let activeMaleLambs = 0;
  let activeFemaleLambs = 0;
  let activeTotalMales = 0;
  let activeTotalFemales = 0;
  let totalBoughtRegistered = 0;
  let totalBoughtPurchaseValue = 0;
  let totalOpeningRegistered = 0;
  let totalBornCount = 0;
  let totalBornMales = 0;
  let totalBornFemales = 0;
  let totalSoldCount = 0;
  let totalSoldRevenue = 0;
  let totalDeadCount = 0;

  for (const animal of animals) {
    const count = Math.max(1, Math.round(animal.count || 1));
    const sold = Math.min(count, Math.max(0, Math.round(animal.soldCount || 0)));
    const dead = Math.min(count - sold, Math.max(0, Math.round(animal.deadCount || 0)));
    const active = Math.max(0, count - sold - dead);

    totalSoldCount += sold;
    totalSoldRevenue += Math.max(0, animal.salePrice || 0);
    totalDeadCount += dead;

    if (animal.origin === 'BOUGHT') {
      totalBoughtRegistered += count;
      totalBoughtPurchaseValue += Math.max(0, animal.purchasePrice || 0);
    } else if (animal.origin === 'BORN') {
      totalBornCount += count;
      if (animal.sex === 'MALE') totalBornMales += count;
      else totalBornFemales += count;
    } else {
      totalOpeningRegistered += count;
    }

    if (active > 0) {
      totalActiveCount += active;
      if (animal.sex === 'MALE') activeTotalMales += active;
      else activeTotalFemales += active;

      if (animal.stage === 'ADULT') {
        if (animal.sex === 'MALE') activeAdultRams += active;
        else activeAdultEwes += active;
      } else {
        activeTotalLambs += active;
        if (animal.sex === 'MALE') activeMaleLambs += active;
        else activeFemaleLambs += active;
      }
    }
  }

  return {
    totalActiveCount,
    activeAdultRams,
    activeAdultEwes,
    activeTotalLambs,
    activeMaleLambs,
    activeFemaleLambs,
    activeTotalMales,
    activeTotalFemales,
    totalBoughtRegistered,
    totalBoughtPurchaseValue,
    totalOpeningRegistered,
    totalBornCount,
    totalBornMales,
    totalBornFemales,
    totalSoldCount,
    totalSoldRevenue,
    totalDeadCount,
  };
}

