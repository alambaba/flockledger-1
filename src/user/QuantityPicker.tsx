import React from 'react';
import { useFlock } from '../context/FlockContext';
import { AppLanguage } from '../types/farm';
import { sanitizeDecimalInput } from '../utils/numberInput';
import { STOCK_UNITS } from './stock';
import { userText } from './text';
import { Chip } from './ui';

export const QuantityPicker: React.FC<{
  qty: string;
  unit: string;
  onQty: (v: string) => void;
  onUnit: (v: string) => void;
}> = ({ qty, unit, onQty, onUnit }) => {
  const { prefs } = useFlock();
  const t = userText(prefs.language);
  const isSd = prefs.language === AppLanguage.SINDHI;
  return (
    <div>
      <span className="block text-base font-extrabold mb-2">⚖️ {t.quantity}</span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={t.quantity}
        value={qty}
        onChange={(e) => onQty(sanitizeDecimalInput(e.target.value))}
        placeholder="0"
        dir="ltr"
        className="w-full min-h-[64px] rounded-2xl border-2 border-[var(--outline)] bg-[var(--card)] px-4 text-3xl font-extrabold text-center"
      />
      <div className="grid grid-cols-4 gap-2 mt-2">
        {STOCK_UNITS.map((u) => (
          <Chip key={u.word} active={unit === u.word} onClick={() => onUnit(u.word)} className="!px-1">
            {isSd ? u.word : u.en}
          </Chip>
        ))}
      </div>
    </div>
  );
};
