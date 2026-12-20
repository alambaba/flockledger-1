import React, { useMemo } from 'react';
import { CreditCard, Phone, Users } from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { formatPKR } from '../utils/farmCalculations';
import { buildMergedShepherdRows, MergedShepherdRow } from './ShepherdModals';

interface ShepherdCardProps {
  row: MergedShepherdRow;
  taken: number;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = Array.from(parts[0])[0] ?? '?';
  const second = parts.length > 1 ? (Array.from(parts[1])[0] ?? '') : '';
  return `${first}${second}`;
}

export const ShepherdCard: React.FC<ShepherdCardProps> = ({ row, taken }) => {
  const { s } = useFlock();
  const fixedSalary = row.fixedSalary ?? 0;
  const balance = fixedSalary - taken;

  return (
    <div className="w-[82%] sm:w-[300px] shrink-0 snap-start rounded-2xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3 shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-12 h-12 shrink-0 rounded-full bg-[var(--emerald-container)] text-[var(--on-emerald-container)] border border-[var(--hero-line)] flex items-center justify-center text-base font-extrabold"
          aria-hidden="true"
        >
          {initialsOf(row.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-base truncate" dir="auto">
            {row.name}
          </h3>
          {row.fatherName ? (
            <p className="text-xs text-[var(--muted)] truncate" dir="auto">
              {s.shepherdFatherNameLabel}: {row.fatherName}
            </p>
          ) : null}
        </div>
        {row.phoneNumber ? (
          <a
            href={`tel:${row.phoneNumber.replace(/\s+/g, '')}`}
            aria-label={row.phoneNumber}
            title={row.phoneNumber}
            className="w-10 h-10 shrink-0 rounded-full border border-[var(--outline)] bg-[var(--surface)] flex items-center justify-center hover:bg-[var(--card-hi)]"
          >
            <Phone className="w-4 h-4 text-[var(--emerald)]" />
          </a>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface)] border border-[var(--outline)] p-2.5 text-center">
        <div className="min-w-0">
          <p className="text-[11px] text-[var(--muted)] truncate">{s.shepherdFixedSalaryLabel}</p>
          <p className="text-sm font-bold tabular-nums break-words">
            {formatPKR(fixedSalary, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-[var(--muted)] truncate">{s.shepherdTakenLabel}</p>
          <p className="text-sm font-bold tabular-nums break-words">
            {formatPKR(taken, s.currencyPrefix)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[11px] text-[var(--muted)] truncate">{s.shepherdBalanceLabel}</p>
          <p
            className={`text-sm font-bold tabular-nums break-words ${
              balance < 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--emerald)]'
            }`}
          >
            {formatPKR(balance, s.currencyPrefix)}
          </p>
        </div>
      </div>

      {row.cnic ? (
        <p
          className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] font-mono"
          dir="ltr"
        >
          <CreditCard className="w-3.5 h-3.5 text-[var(--emerald)]" />
          <span>{row.cnic}</span>
        </p>
      ) : null}
    </div>
  );
};

/** Horizontally scrollable strip of shepherd cards for the dashboard. */
export const ShepherdCardsStrip: React.FC = () => {
  const { s, activeFarm, shepherds, summary } = useFlock();

  const rows = useMemo(
    () => buildMergedShepherdRows(shepherds, activeFarm.shepherds),
    [shepherds, activeFarm.shepherds],
  );

  const takenByName = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of summary.shepherdBreakdown) {
      map.set(item.shepherdName.trim().toLowerCase(), item.outstandingAdvance ?? 0);
    }
    return map;
  }, [summary.shepherdBreakdown]);

  if (rows.length === 0) return null;

  return (
    <section className="space-y-2.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold inline-flex items-center gap-2">
          <Users className="w-4 h-4 text-[var(--emerald)]" />
          <span>{s.manageShepherdsTitle}</span>
        </h3>
        <span className="text-xs font-semibold text-[var(--muted)]">
          {s.shepherdCountLabel.replace('%d', String(rows.length))}
        </span>
      </div>
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-1 px-1">
        {rows.map((row) => (
          <ShepherdCard
            key={row.id}
            row={row}
            taken={takenByName.get(row.name.trim().toLowerCase()) ?? 0}
          />
        ))}
      </div>
    </section>
  );
};
