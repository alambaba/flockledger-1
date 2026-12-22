import React from 'react';

export const Tile: React.FC<{
  icon: string;
  label: string;
  color: string;
  onClick: () => void;
  wide?: boolean;
}> = ({ icon, label, color, onClick, wide }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group w-full rounded-3xl border-2 bg-[var(--card)] shadow-sm cursor-pointer active:scale-[0.97] transition flex items-center justify-center text-center gap-3 p-4 ${
      wide ? 'min-h-[132px] flex-row' : 'min-h-[128px] flex-col'
    }`}
    style={{ borderColor: color }}
  >
    <span
      aria-hidden="true"
      className={`rounded-full flex items-center justify-center shrink-0 ${
        wide ? 'w-20 h-20 text-5xl' : 'w-16 h-16 text-4xl'
      }`}
      style={{ backgroundColor: `${color}22` }}
    >
      {icon}
    </span>
    <span className={`font-extrabold leading-snug ${wide ? 'text-2xl' : 'text-base'}`}>{label}</span>
  </button>
);

export const Chip: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ active, onClick, children, className = '' }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`min-h-[52px] px-3 py-2 rounded-2xl border-2 text-base font-bold cursor-pointer flex items-center justify-center gap-2 text-center ${
      active
        ? 'bg-[var(--emerald)] text-[var(--on-emerald)] border-[var(--emerald)]'
        : 'bg-[var(--card)] border-[var(--outline)]'
    } ${className}`}
  >
    {children}
  </button>
);
