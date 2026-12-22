import React, { useState } from 'react';
import { useFlock } from '../context/FlockContext';
import { AppLanguage, EntryCategory, ExpenseSubCategory, LedgerEntry, PaymentMethod } from '../types/farm';
import { formatPKR } from '../utils/farmCalculations';
import { sanitizeDecimalInput } from '../utils/numberInput';
import { QuantityPicker } from './QuantityPicker';
import { parseStockNote, STOCK_ITEMS, STOCK_UNITS, stockBalances, stockNote } from './stock';
import { userText } from './text';
import { Chip } from './ui';
import { UserEntryList } from './UserEntryList';

type Action = 'sell' | 'swap' | 'use' | 'opening';
type Extra = 'none' | 'paid' | 'received';

export const UserStock: React.FC<{
  onBuy: () => void;
  onViewReceipt: (base64: string) => void;
  onReply: (entry: LedgerEntry) => void;
}> = ({ onBuy, onViewReceipt, onReply }) => {
  const { s, prefs, entries, saveEntry } = useFlock();
  const t = userText(prefs.language);
  const isSd = prefs.language === AppLanguage.SINDHI;

  const [action, setAction] = useState<Action>('sell');
  const [item, setItem] = useState('');
  const [unit, setUnit] = useState(STOCK_UNITS[0].word);
  const [qty, setQty] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(PaymentMethod.CASH);
  const [buyer, setBuyer] = useState('');
  const [gotItem, setGotItem] = useState('');
  const [gotUnit, setGotUnit] = useState(STOCK_UNITS[0].word);
  const [gotQty, setGotQty] = useState('');
  const [extra, setExtra] = useState<Extra>('none');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const balances = stockBalances(entries);
  const itemLabel = (word: string) => {
    const found = STOCK_ITEMS.find((i) => i.word === word);
    return found ? `${found.icon} ${isSd ? found.word : found.en}` : word;
  };
  const unitLabel = (word: string) => (isSd ? word : (STOCK_UNITS.find((u) => u.word === word)?.en ?? word));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const quantity = Number(qty);
    const money = Number(amount);
    if (!item) return setError(t.needType);
    if (!(quantity > 0)) return setError(t.needQuantity);
    if (action === 'sell' && !(money > 0 && money <= 100_000_000)) return setError(t.needAmount);
    if (action === 'sell' && method === PaymentMethod.CREDIT && !buyer.trim()) return setError(t.needName);

    const isSwap = action === 'swap';
    const received = Number(gotQty);
    if (isSwap && !gotItem) return setError(t.needType);
    if (isSwap && !(received > 0)) return setError(t.needQuantity);
    if (isSwap && extra !== 'none' && !(money > 0 && money <= 100_000_000)) return setError(t.needAmount);

    const isSell = action === 'sell';
    // Only a sale, or money received on top of an exchange, is income.
    const isIncome = isSell || (isSwap && extra === 'received');
    const hasMoney = isSell || (isSwap && extra !== 'none');
    const actionText = isSell ? t.sell : action === 'use' ? t.used : t.opening;
    setError('');
    setBusy(true);
    try {
      const ok = await saveEntry({
        category: isIncome ? EntryCategory.OTHER_INCOME : EntryCategory.EXPENSE,
        subCategory: isIncome ? '' : ExpenseSubCategory.FEED,
        amount: hasMoney ? money : 0,
        livestockCount: 0,
        shepherdName: isSell && method === PaymentMethod.CREDIT ? buyer.trim() : '',
        title: (isSwap
          ? `${t.swap}: ${quantity} ${unitLabel(unit)} ${itemLabel(item)} ⇄ ${received} ${unitLabel(gotUnit)} ${itemLabel(gotItem)}`
          : `${actionText}: ${quantity} ${unitLabel(unit)} ${itemLabel(item)}`
        ).slice(0, 120),
        note: isSwap
          ? `${stockNote('gave', quantity, unit, item)}\n${stockNote('got', received, gotUnit, gotItem)}`
          : stockNote(action, quantity, unit, item),
        receiptBase64: null,
        entryDateMillis: Date.now(),
        paymentMethod: isSell ? method : PaymentMethod.CASH,
      });
      if (!ok) return setError(t.saveFailed);
      setQty('');
      setAmount('');
      setBuyer('');
      setItem('');
      setGotItem('');
      setGotQty('');
      setExtra('none');
    } catch {
      setError(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full min-h-[52px] rounded-2xl border-2 border-[var(--outline)] bg-[var(--card)] px-4 text-base';

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h3 className="font-extrabold text-lg">📦 {t.left}</h3>
        {balances.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[var(--outline)] p-4 text-center text-sm">{t.noStock}</p>
        )}
        {balances.map((b) => (
          <div key={`${b.item}-${b.unit}`} className="rounded-2xl border-2 border-[var(--outline)] bg-[var(--card)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-extrabold">{itemLabel(b.item)}</span>
              <span className={`text-2xl font-extrabold tabular-nums ${b.left < 0 ? 'text-[var(--clay)]' : ''}`}>
                <bdi>{b.left}</bdi> {unitLabel(b.unit)}
              </span>
            </div>
            <p className="text-sm text-[var(--muted)]">
              {t.added}: {b.buy + b.opening} · {t.sell}: {b.sell} · {t.used}: {b.use}
              {(b.gave > 0 || b.got > 0) && ` · ${t.swap}: −${b.gave} / +${b.got}`}
            </p>
          </div>
        ))}
      </div>

      <Chip active={false} onClick={onBuy} className="w-full">⬇️ {t.buy} ({t.feed})</Chip>

      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <Chip active={action === 'sell'} onClick={() => setAction('sell')} className="!px-1">⬆️ {t.sell}</Chip>
          <Chip active={action === 'swap'} onClick={() => setAction('swap')} className="!px-1">🔄 {t.swap}</Chip>
          <Chip active={action === 'use'} onClick={() => setAction('use')} className="!px-1">🐑 {t.used}</Chip>
          <Chip active={action === 'opening'} onClick={() => setAction('opening')} className="!px-1 !text-sm">📦 {t.opening}</Chip>
        </div>
        {action === 'swap' && <p className="text-lg font-extrabold">⬆️ {t.gave}</p>}
        <div className="grid grid-cols-2 gap-2">
          {STOCK_ITEMS.map((i) => (
            <Chip key={i.id} active={item === i.word} onClick={() => setItem(i.word)}>{itemLabel(i.word)}</Chip>
          ))}
        </div>
        <QuantityPicker qty={qty} unit={unit} onQty={setQty} onUnit={setUnit} />

        {action === 'swap' && (
          <div className="space-y-4 rounded-3xl border-2 border-[#0f6a70] p-3">
            <p className="text-lg font-extrabold">⬇️ {t.got}</p>
            <div className="grid grid-cols-2 gap-2">
              {STOCK_ITEMS.map((i) => (
                <Chip key={i.id} active={gotItem === i.word} onClick={() => setGotItem(i.word)}>{itemLabel(i.word)}</Chip>
              ))}
            </div>
            <QuantityPicker qty={gotQty} unit={gotUnit} onQty={setGotQty} onUnit={setGotUnit} />
            <div className="grid grid-cols-3 gap-2">
              <Chip active={extra === 'none'} onClick={() => setExtra('none')} className="!px-1 !text-sm">{t.extraNone}</Chip>
              <Chip active={extra === 'paid'} onClick={() => setExtra('paid')} className="!px-1 !text-sm">{t.extraPaid}</Chip>
              <Chip active={extra === 'received'} onClick={() => setExtra('received')} className="!px-1 !text-sm">{t.extraReceived}</Chip>
            </div>
            {extra !== 'none' && (
              <input
                type="text"
                inputMode="decimal"
                aria-label={t.amount}
                value={amount}
                onChange={(e) => setAmount(sanitizeDecimalInput(e.target.value))}
                placeholder={t.amount}
                dir="ltr"
                className={`${input} !text-3xl font-extrabold text-center`}
              />
            )}
          </div>
        )}

        {action === 'sell' && (
          <>
            <div>
              <span className="block text-base font-extrabold mb-2">💰 {t.amount}</span>
              <input
                type="text"
                inputMode="decimal"
                aria-label={t.amount}
                value={amount}
                onChange={(e) => setAmount(sanitizeDecimalInput(e.target.value))}
                placeholder="0"
                dir="ltr"
                className={`${input} !min-h-[72px] !text-4xl font-extrabold text-center`}
              />
              {Number(amount) > 0 && (
                <p className="text-center font-bold mt-1">{formatPKR(Number(amount), s.currencyPrefix)}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Chip active={method === PaymentMethod.CASH} onClick={() => setMethod(PaymentMethod.CASH)}>💵 {t.cash}</Chip>
              <Chip active={method === PaymentMethod.CREDIT} onClick={() => setMethod(PaymentMethod.CREDIT)}>📒 {t.credit}</Chip>
            </div>
            {method === PaymentMethod.CREDIT && (
              <input type="text" maxLength={80} value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder={t.buyer} aria-label={t.buyer} className={input} />
            )}
          </>
        )}

        {error && (
          <p role="alert" className="rounded-2xl bg-red-500/10 border-2 border-red-500/40 p-3 text-center font-bold">⚠️ {error}</p>
        )}
        <button type="submit" disabled={busy} className="w-full min-h-[64px] rounded-2xl bg-[#0f6a70] text-white text-xl font-extrabold cursor-pointer disabled:opacity-60">
          ✔ {t.save}
        </button>
      </form>

      <div className="space-y-2">
        <h3 className="font-extrabold text-lg">{t.recent}</h3>
        <UserEntryList entries={entries.filter((e) => parseStockNote(e.note))} limit={8} onViewReceipt={onViewReceipt} onReply={onReply} />
      </div>
    </div>
  );
};
