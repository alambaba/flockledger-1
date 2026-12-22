import React from 'react';
import { useFlock } from '../context/FlockContext';
import { toImageSrc } from '../services/imageHelper';
import { formatPKR } from '../utils/farmCalculations';

/** Top money/flock dashboard. Identical on the admin and user sides. */
export const DashboardHero: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { s, prefs, activeFarm, summary } = useFlock();
  const customHeroBg = toImageSrc(prefs.dashboardHeroImage);

  return (
    <>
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

          {children}
        </div>
      </div>
    </>
  );
};
