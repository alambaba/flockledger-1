import React from 'react';
import { AlertTriangle, SlidersHorizontal } from 'lucide-react';
import { AppStrings } from '../i18n/strings';
import {
  BudgetAlertLevel,
  CategoryBudgetStatus,
  MonthlyBudgetStatus,
} from '../types/farm';
import { formatPKR } from '../utils/farmCalculations';

interface MonthlyBudgetCardProps {
  status: MonthlyBudgetStatus;
  s: AppStrings;
  isAdmin: boolean;
  onEditCaps?: () => void;
}

const CategoryProgressRow: React.FC<{
  title: string;
  catStatus: CategoryBudgetStatus;
  s: AppStrings;
}> = ({ title, catStatus, s }) => {
  const barColor =
    catStatus.alertLevel === BudgetAlertLevel.EXCEEDED
      ? '#DC2626'
      : catStatus.alertLevel === BudgetAlertLevel.APPROACHING
        ? '#D97706'
        : 'var(--emerald)';

  const badgeText =
    catStatus.alertLevel === BudgetAlertLevel.EXCEEDED
      ? s.budgetExceededBadge
      : catStatus.alertLevel === BudgetAlertLevel.APPROACHING
        ? s.budgetApproachingBadge
        : s.budgetOnTrackBadge;

  return (
    <div className="space-y-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        {catStatus.isCapSet ? (
          <span
            className="text-xs font-bold tabular-nums"
            style={{ color: barColor }}
          >
            {badgeText} · {catStatus.percentUsed}%
          </span>
        ) : (
          <span className="text-xs text-[var(--muted)] tabular-nums">
            {formatPKR(catStatus.spentThisMonth, s.currencyPrefix)}
          </span>
        )}
      </div>

      {catStatus.isCapSet ? (
        <>
          <div className="h-2.5 w-full rounded-full bg-[var(--card-hi)] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.round(catStatus.utilizationFraction * 100)}%`,
                backgroundColor: barColor,
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[var(--muted)] tabular-nums">
            <span>
              {s.budgetSpentOfCap
                .replace('%s', formatPKR(catStatus.spentThisMonth, s.currencyPrefix))
                .replace('%s', formatPKR(catStatus.monthlyCap, s.currencyPrefix))}
            </span>
            <span>
              {catStatus.overAmount > 0
                ? s.budgetOverByLabel.replace(
                    '%s',
                    formatPKR(catStatus.overAmount, s.currencyPrefix),
                  )
                : s.budgetRemainingLabel.replace(
                    '%s',
                    formatPKR(catStatus.remainingAmount, s.currencyPrefix),
                  )}
            </span>
          </div>
        </>
      ) : (
        <p className="text-xs text-[var(--muted)]">{s.budgetNoCapSetHint}</p>
      )}
    </div>
  );
};

export const MonthlyBudgetCard: React.FC<MonthlyBudgetCardProps> = ({
  status,
  s,
  isAdmin,
  onEditCaps,
}) => {
  return (
    <div className="rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold">{s.monthlyBudgetsTitle}</h3>
        {isAdmin && onEditCaps && (
          <button
            type="button"
            onClick={onEditCaps}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {s.setBudgetCapsAction}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <CategoryProgressRow title={s.subFeed} catStatus={status.feedBudget} s={s} />
        <CategoryProgressRow title={s.catMedicineVet} catStatus={status.medVetBudget} s={s} />
      </div>
    </div>
  );
};

export const BudgetAlertBanner: React.FC<{
  status: MonthlyBudgetStatus;
  s: AppStrings;
  onOpenBudget?: () => void;
}> = ({ status, s, onOpenBudget }) => {
  if (!status.hasAnyAlert) return null;

  const alerts: { label: string; isExceeded: boolean; text: string }[] = [];
  if (status.feedBudget.alertLevel === BudgetAlertLevel.EXCEEDED) {
    alerts.push({
      label: s.subFeed,
      isExceeded: true,
      text: s.budgetExceededAlertMsg
        .replace('%s', s.subFeed)
        .replace('%s', formatPKR(status.feedBudget.spentThisMonth, s.currencyPrefix)),
    });
  } else if (status.feedBudget.alertLevel === BudgetAlertLevel.APPROACHING) {
    alerts.push({
      label: s.subFeed,
      isExceeded: false,
      text: s.budgetApproachingAlertMsg
        .replace('%s', s.subFeed)
        .replace('%d', String(status.feedBudget.percentUsed)),
    });
  }

  if (status.medVetBudget.alertLevel === BudgetAlertLevel.EXCEEDED) {
    alerts.push({
      label: s.catMedicineVet,
      isExceeded: true,
      text: s.budgetExceededAlertMsg
        .replace('%s', s.catMedicineVet)
        .replace('%s', formatPKR(status.medVetBudget.spentThisMonth, s.currencyPrefix)),
    });
  } else if (status.medVetBudget.alertLevel === BudgetAlertLevel.APPROACHING) {
    alerts.push({
      label: s.catMedicineVet,
      isExceeded: false,
      text: s.budgetApproachingAlertMsg
        .replace('%s', s.catMedicineVet)
        .replace('%d', String(status.medVetBudget.percentUsed)),
    });
  }

  const anyExceeded = alerts.some((a) => a.isExceeded);

  return (
    <div
      onClick={onOpenBudget}
      className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
        onOpenBudget ? 'cursor-pointer' : ''
      } ${
        anyExceeded
          ? 'border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-200'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
      }`}
    >
      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="space-y-1 text-xs font-semibold">
        {alerts.map((a) => (
          <p key={a.label}>{a.text}</p>
        ))}
      </div>
    </div>
  );
};
