import React, { useRef, useState } from 'react';
import { useFlock } from '../../context/FlockContext';
import { EntryCategory, PaymentMethod } from '../../types/farm';
import { formatPKR, fromDateInputValue, toDateInputValue } from '../../utils/farmCalculations';
import { sanitizeDecimalInput } from '../../utils/numberInput';
import { bookCashBalance, CASH_SOURCES, withCashNote } from './data';
import { LedgerDef, tagLine } from './ledgers';

const line = '1px solid #9db6d0';
const field: React.CSSProperties = {
  minWidth: 0,
  width: '100%',
  minHeight: 44,
  background: 'transparent',
  border: 'none',
  borderInlineStart: '1px solid #d79a96',
  color: 'inherit',
  fontSize: 16, // smaller text makes phones zoom in on focus
  padding: '0 6px',
};

/** The next empty line of the register: tap it, write the detail and amount. */
export const EntryLine: React.FC<{ ledger: LedgerDef; shepherd?: string; autoFocus?: boolean }> = ({
  ledger,
  shepherd = '',
  autoFocus = true,
}) => {
  const { s, entries, saveEntry, showToast } = useFlock();
  const [date, setDate] = useState('');
  const [detail, setDetail] = useState('');
  const [amount, setAmount] = useState('');
  const [received, setReceived] = useState(false);
  const [party, setParty] = useState('');
  const [count, setCount] = useState('');
  const [sellOnCredit, setSellOnCredit] = useState(false);
  const [source, setSource] = useState(CASH_SOURCES[0].id);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const detailRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const value = Number(amount) || 0;
  const cash = bookCashBalance(entries);
  const isCash = ledger.kind === 'cash';
  const isSalary = ledger.kind === 'salary';
  const isIncome = ledger.kind === 'income' || (isCash && received);
  // Spending comes out of cash when there is enough, otherwise it is on credit.
  // For a sale the writer says whether the buyer has paid.
  const onCredit = isIncome
    ? ledger.kind === 'income' && sellOnCredit
    : value > Math.max(0, cash);
  const today = () => toDateInputValue(Date.now());
  const stamp = () => setDate(today());
  const [y, m, d] = (date || '--').split('-');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving.current) return;
    if (isSalary && !shepherd) return showToast('ڌراڙ چونڊيو · Choose a shepherd');
    if (!detail.trim()) {
      detailRef.current?.focus();
      return showToast('تفصيل لکو · Write the detail');
    }
    if (!(value > 0) || value > 100_000_000) {
      amountRef.current?.focus();
      return showToast('رقم لکو · Enter the amount');
    }
    const animals = Number(count);
    if (ledger.counted && !(Number.isInteger(animals) && animals > 0 && animals <= 100_000)) {
      return showToast('جانورن جو تعداد لکو · Enter the number of animals');
    }
    let { category, subCategory } = ledger;
    if (isCash && received) {
      // Blank or "owner" is the owner's capital, not farm income.
      const fromOwner = /^(|مالڪ|owner)$/i.test(party.trim());
      category = fromOwner ? EntryCategory.OWNER_FUNDS : EntryCategory.OTHER_INCOME;
      subCategory = '';
    }

    saving.current = true;
    setBusy(true);
    try {
      const ok = await saveEntry({
        category,
        subCategory,
        amount: value,
        livestockCount: ledger.counted ? animals : 0,
        shepherdName: isSalary ? shepherd : onCredit ? party.trim() || (isIncome ? 'خريدار' : 'دڪاندار') : '',
        title: detail.trim().slice(0, 120),
        note: onCredit
          ? tagLine(ledger.tag)
          : withCashNote(tagLine(ledger.tag), source, isIncome ? party.trim() || (isCash ? 'مالڪ' : '') : ''),
        receiptBase64: null,
        entryDateMillis: fromDateInputValue(date || today()),
        paymentMethod: onCredit ? PaymentMethod.CREDIT : PaymentMethod.CASH,
      });
      if (!ok) return showToast('محفوظ نه ٿيو · Could not save');
      showToast(onCredit && !isIncome ? 'ڪيش ڪافي ناهي، اوڌر ۾ لکيو ويو · Written as credit' : 'محفوظ ٿيو · Saved');
      setDetail('');
      setAmount('');
      setParty('');
      setCount('');
      setDate('');
      detailRef.current?.focus();
    } catch {
      showToast('محفوظ نه ٿيو · Could not save');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const pick = (active: boolean, label: string, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="min-h-[36px] px-2 rounded-lg border font-bold cursor-pointer"
      style={active ? { background: '#1d2a44', color: '#fff', borderColor: '#1d2a44' } : { borderColor: '#9db6d0' }}
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={save} onFocus={() => !date && stamp()} noValidate style={{ background: '#fff6c9', borderBottom: line }}>
      <div style={{ display: 'grid', gridTemplateColumns: '52px minmax(0,1fr) 88px 46px' }}>
        <button
          type="button"
          onClick={() => {
            stamp();
            detailRef.current?.focus();
          }}
          className="text-center cursor-pointer"
          style={{ fontSize: 12, lineHeight: 1.3 }}
        >
          {date ? (
            <bdi>
              {d}-{m}
              <br />
              {y}
            </bdi>
          ) : (
            'تاريخ'
          )}
        </button>
        <input
          ref={detailRef}
          autoFocus={autoFocus}
          enterKeyHint="next"
          maxLength={120}
          aria-label="تفصيل · Detail"
          placeholder="تفصيل لکو…"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              amountRef.current?.focus();
            }
          }}
          style={field}
        />
        <input
          ref={amountRef}
          inputMode="decimal"
          enterKeyHint="done"
          dir="ltr"
          aria-label="رقم · Amount"
          placeholder="رقم"
          value={amount}
          onChange={(e) => setAmount(sanitizeDecimalInput(e.target.value))}
          style={{ ...field, textAlign: 'center', fontWeight: 700 }}
        />
        <button
          type="submit"
          disabled={busy}
          aria-label="محفوظ · Save"
          className="cursor-pointer font-bold text-xl disabled:opacity-50"
          style={{ background: '#2e7d4f', color: '#fff' }}
        >
          ✔
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 p-1.5">
        {ledger.counted && (
          <input
            inputMode="numeric"
            dir="ltr"
            aria-label="ڪيترا جانور · Animals"
            placeholder="ڪيترا جانور؟"
            value={count}
            onChange={(e) => setCount(sanitizeDecimalInput(e.target.value).split('.')[0])}
            className="w-32 min-h-[36px] rounded-lg border px-2 text-center bg-transparent"
            style={{ borderColor: '#9db6d0', fontSize: 16 }}
          />
        )}
        {ledger.kind === 'income' && (
          <>
            {pick(!sellOnCredit, 'ڪيش مليا', () => setSellOnCredit(false))}
            {pick(sellOnCredit, 'اوڌر', () => setSellOnCredit(true))}
          </>
        )}
        {isCash && (
          <>
            {pick(!received, 'خرچ · Out', () => setReceived(false))}
            {pick(received, 'مليا · In', () => setReceived(true))}
          </>
        )}
        {!onCredit && CASH_SOURCES.map((c) => pick(source === c.id, c.id, () => setSource(c.id)))}
        {(isIncome || (onCredit && !isSalary)) && (
          <input
            maxLength={60}
            aria-label="ڪنھن کان · From whom"
            placeholder={isIncome ? (isCash ? 'ڪنھن کان؟ (خالي = مالڪ)' : 'خريدار جو نالو') : 'ڪنھن کان اوڌر؟'}
            value={party}
            onChange={(e) => setParty(e.target.value)}
            className="flex-1 min-w-[140px] min-h-[36px] rounded-lg border px-2 bg-transparent"
            style={{ borderColor: '#9db6d0', fontSize: 16 }}
          />
        )}
        <span className="w-full font-bold" style={{ color: onCredit ? '#a8302c' : '#2e7d4f' }}>
          ڪيش بيلينس: <bdi dir="ltr">{formatPKR(cash, s.currencyPrefix)}</bdi>
          {value > 0 &&
            (isIncome
              ? onCredit ? ' ← اوڌر وڪرو' : ' ← ڪيش ۾ جمع'
              : onCredit ? ' ← ڪيش ناهي، اوڌر ۾ لکبو' : ' ← ڪيش مان ڪٽبو')}
        </span>
      </div>
    </form>
  );
};
