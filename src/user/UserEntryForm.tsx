import React, { useRef, useState } from 'react';
import { ShepherdBiometricPanel, BiometricDraftState } from '../components/ShepherdBiometricPanel';
import { ShepherdCardsStrip } from '../components/ShepherdCards';
import { buildMergedShepherdRows } from '../components/ShepherdModals';
import { useFlock } from '../context/FlockContext';
import { compressImageFileToBase64, toImageSrc } from '../services/imageHelper';
import {
  AppLanguage,
  EntryCategory,
  ExpenseSubCategory,
  PaymentMethod,
} from '../types/farm';
import { formatPKR, fromDateInputValue, toDateInputValue } from '../utils/farmCalculations';
import { sanitizeDecimalInput } from '../utils/numberInput';
import { CASH_SOURCES, withCashNote } from './kapi/data';
import { DETAIL_CHOICES, SECTION_STYLE, SectionId } from './sections';
import { QuantityPicker } from './QuantityPicker';
import { STOCK_ITEMS, STOCK_UNITS, stockNote } from './stock';
import { userText } from './text';
import { Chip } from './ui';

const emptyProof: BiometricDraftState = {
  biometricMethod: 'NONE',
  biometricVerifiedAtMillis: 0,
  biometricProofNote: '',
  biometricPhotoBase64: null,
};

const MAX_AMOUNT = 100_000_000; // matches the Firestore rule

export const UserEntryForm: React.FC<{ section: SectionId }> = ({ section }) => {
  const { s, prefs, activeFarm, shepherds, entries, saveEntry } = useFlock();
  const t = userText(prefs.language);
  const isSd = prefs.language === AppLanguage.SINDHI;
  const color = SECTION_STYLE[section].color;

  const today = toDateInputValue(Date.now());
  const yesterday = toDateInputValue(Date.now() - 86_400_000);

  const [date, setDate] = useState(today);
  const [choice, setChoice] = useState('');
  const [detail, setDetail] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(PaymentMethod.CASH);
  const [party, setParty] = useState('');
  const [source, setSource] = useState(CASH_SOURCES[0].id);
  const [receivedFrom, setReceivedFrom] = useState('');
  const [shepherd, setShepherd] = useState('');
  const [isBonus, setIsBonus] = useState(false);
  const [isSell, setIsSell] = useState(false);
  const [count, setCount] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState(STOCK_UNITS[0].word);
  const [photo, setPhoto] = useState<string | null>(null);
  const [proof, setProof] = useState(emptyProof);
  const [showProof, setShowProof] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);

  const isShepherd = section === 'shepherd';
  const isTrade = section === 'trade';
  const needsParty =
    method === PaymentMethod.CREDIT &&
    !isShepherd &&
    section !== 'landIncome' &&
    !(isTrade && isSell);

  const isIncome = section === 'landIncome' || (isTrade && isSell);

  const shepherdRows = buildMergedShepherdRows(shepherds, activeFarm.shepherds);
  const knownParties = Array.from(
    new Set(
      entries
        .filter(
          (e) =>
            (e.paymentMethod === PaymentMethod.CREDIT &&
              (e.category === EntryCategory.EXPENSE ||
                e.category === EntryCategory.LAND_EXPENSE ||
                e.category === EntryCategory.MEDICINE_VET ||
                e.category === EntryCategory.LIVESTOCK_BUY)) ||
            e.category === EntryCategory.SUPPLIER_PAYMENT,
        )
        .map((e) => e.shepherdName.trim())
        .filter(Boolean),
    ),
  ).slice(0, 6);
  const partyChips = knownParties.length ? knownParties : [t.shopkeeper];

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhoto(await compressImageFileToBase64(file));
    } catch {
      setError(t.saveFailed);
    }
  };

  const reset = () => {
    setDate(toDateInputValue(Date.now()));
    setChoice('');
    setDetail('');
    setAmount('');
    setMethod(PaymentMethod.CASH);
    setParty('');
    setSource(CASH_SOURCES[0].id);
    setReceivedFrom('');
    setShepherd('');
    setIsBonus(false);
    setIsSell(false);
    setCount('');
    setQty('');
    setPhoto(null);
    setProof(emptyProof);
    setShowProof(false);
    setDone(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const value = Number(amount);
    if (!(value > 0) || value > MAX_AMOUNT) return setError(t.needAmount);
    const animals = Number(count);
    if (isTrade && !(animals > 0 && animals <= 100_000)) return setError(t.needCount);
    if (!date || date > toDateInputValue(Date.now())) return setError(s.errorFutureDate);
    if (isShepherd && !shepherd.trim()) return setError(t.needName);
    if (needsParty && !party.trim()) return setError(t.needName);
    if (section === 'landExpense' && !choice) return setError(t.needType);

    let category = EntryCategory.EXPENSE;
    let subCategory = '';
    switch (section) {
      case 'trade':
        category = isSell ? EntryCategory.LIVESTOCK_SELL : EntryCategory.LIVESTOCK_BUY;
        break;
      case 'general':
        subCategory = choice || ExpenseSubCategory.OTHER;
        break;
      case 'feed':
        subCategory = ExpenseSubCategory.FEED;
        break;
      case 'medical':
        category = EntryCategory.MEDICINE_VET;
        break;
      case 'shepherd':
        if (isBonus) subCategory = ExpenseSubCategory.SHEPHERD_BONUS;
        else category = EntryCategory.SHEPHERD_SALARY;
        break;
      case 'landExpense':
        category = EntryCategory.LAND_EXPENSE;
        subCategory = choice;
        break;
      case 'landIncome':
        category = EntryCategory.LAND_INCOME;
        break;
    }

    const picked = DETAIL_CHOICES[section].find((c) => c.value === choice);
    const fallback = isTrade
      ? `${isSell ? t.sell : t.buy} - ${animals}`
      : isShepherd
      ? `${isBonus ? t.bonus : t.salary} - ${shepherd.trim()}`
      : picked
        ? isSd
          ? picked.sd
          : picked.en
        : t[section];

    const stockItem = section === 'feed' ? STOCK_ITEMS.find((i) => i.id === choice) : undefined;
    if (section === 'feed' && Number(qty) > 0 && !stockItem) return setError(t.needType);

    setError('');
    setBusy(true);
    try {
      const ok = await saveEntry({
        category,
        subCategory,
        amount: value,
        livestockCount: isTrade ? Math.round(animals) : 0,
        shepherdName: isShepherd ? shepherd.trim() : needsParty ? party.trim() : '',
        title: (detail.trim() || fallback).slice(0, 120),
        note: (() => {
          const stockLine =
            stockItem && Number(qty) > 0 ? stockNote('buy', Number(qty), unit, stockItem.word) : '';
          return method === PaymentMethod.CASH
            ? withCashNote(stockLine, source, isIncome ? receivedFrom : '')
            : stockLine;
        })(),
        receiptBase64: photo,
        entryDateMillis: fromDateInputValue(date),
        paymentMethod: method,
        ...(isShepherd ? proof : emptyProof),
      });
      if (ok) setDone(true);
      else setError(t.saveFailed);
    } catch {
      setError(t.saveFailed);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-3xl border-2 border-emerald-600 bg-emerald-500/10 p-6 text-center space-y-3">
        <p className="text-6xl" aria-hidden="true">✅</p>
        <p className="text-2xl font-extrabold">{t.saved}</p>
        <p className="text-sm text-[var(--muted)]">{t.savedHint}</p>
        <button
          type="button"
          onClick={reset}
          className="w-full min-h-[56px] rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] text-lg font-extrabold cursor-pointer"
        >
          ➕ {t.addMore}
        </button>
      </div>
    );
  }

  const label = 'block text-base font-extrabold mb-2';
  const input =
    'w-full min-h-[52px] rounded-2xl border-2 border-[var(--outline)] bg-[var(--card)] px-4 text-base';
  const choices = DETAIL_CHOICES[section];
  const photoSrc = toImageSrc(photo);
  const animals0 = Number(count) || 0;

  return (
    <div className="space-y-5">
      {isShepherd && <ShepherdCardsStrip />}

      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <span className={label}>📅 {t.date}</span>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <Chip active={date === today} onClick={() => setDate(today)}>{t.today}</Chip>
            <Chip active={date === yesterday} onClick={() => setDate(yesterday)}>{t.yesterday}</Chip>
          </div>
          <input
            type="date"
            aria-label={t.date}
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={input}
          />
        </div>

        {isShepherd && (
          <div>
            <span className={label}>👳 {t.who}</span>
            <div className="grid grid-cols-2 gap-2">
              {shepherdRows.map((row) => (
                <Chip
                  key={row.id}
                  active={shepherd === row.name}
                  onClick={() => {
                    setShepherd(row.name);
                    if (!isBonus && !amount && row.fixedSalary) setAmount(String(row.fixedSalary));
                  }}
                >
                  {row.name}
                </Chip>
              ))}
            </div>
            {shepherdRows.length === 0 && (
              <input
                type="text"
                maxLength={80}
                value={shepherd}
                onChange={(e) => setShepherd(e.target.value)}
                placeholder={t.shepherdName}
                className={input}
              />
            )}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <Chip active={!isBonus} onClick={() => setIsBonus(false)}>💵 {t.salary}</Chip>
              <Chip active={isBonus} onClick={() => setIsBonus(true)}>🎁 {t.bonus}</Chip>
            </div>
          </div>
        )}

        {isTrade && (
          <div>
            <div className="grid grid-cols-2 gap-2 mb-3">
              <Chip active={!isSell} onClick={() => setIsSell(false)}>⬇️ {t.buy}</Chip>
              <Chip active={isSell} onClick={() => setIsSell(true)}>⬆️ {t.sell}</Chip>
            </div>
            <span className={label}>🐏 {t.count}</span>
            <div className="grid grid-cols-[64px_1fr_64px] gap-2" dir="ltr">
              <Chip active={false} onClick={() => setCount(String(Math.max(0, animals0 - 1) || ''))}>−</Chip>
              <input
                type="text"
                inputMode="numeric"
                aria-label={t.count}
                value={count}
                onChange={(e) => setCount(sanitizeDecimalInput(e.target.value).split('.')[0])}
                placeholder="0"
                className={`${input} text-center !text-3xl font-extrabold`}
              />
              <Chip active={false} onClick={() => setCount(String(animals0 + 1))}>+</Chip>
            </div>
          </div>
        )}

        <div>
          <span className={label}>📝 {t.detail}</span>
          {choices.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mb-2">
              {choices.map((c) => (
                <Chip
                  key={c.value}
                  active={choice === c.value}
                  onClick={() => setChoice(choice === c.value ? '' : c.value)}
                  className="flex-col !gap-0.5 !text-sm"
                >
                  <span className="text-2xl" aria-hidden="true">{c.icon}</span>
                  <span>{isSd ? c.sd : c.en}</span>
                </Chip>
              ))}
            </div>
          )}
          <input
            type="text"
            maxLength={120}
            aria-label={t.detail}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder={t.detailHint}
            className={input}
          />
        </div>

        {section === 'feed' && <QuantityPicker qty={qty} unit={unit} onQty={setQty} onUnit={setUnit} />}

        <div>
          <span className={label}>💰 {t.amount}</span>
          <input
            type="text"
            inputMode="decimal"
            aria-label={t.amount}
            value={amount}
            onChange={(e) => setAmount(sanitizeDecimalInput(e.target.value))}
            placeholder="0"
            dir="ltr"
            className="w-full min-h-[72px] rounded-2xl border-2 bg-[var(--card)] px-4 text-4xl font-extrabold text-center tabular-nums"
            style={{ borderColor: color }}
          />
          {Number(amount) > 0 && (
            <p className="text-center text-base font-bold mt-1 tabular-nums">
              {formatPKR(Number(amount), s.currencyPrefix)}
            </p>
          )}
          <div className="grid grid-cols-4 gap-2 mt-2" dir="ltr">
            {[100, 500, 1000, 5000].map((step) => (
              <Chip
                key={step}
                active={false}
                onClick={() => setAmount(String((Number(amount) || 0) + step))}
                className="!px-1 tabular-nums"
              >
                +{step}
              </Chip>
            ))}
          </div>
          {amount && (
            <button
              type="button"
              onClick={() => setAmount('')}
              className="mt-2 w-full min-h-[40px] text-sm font-bold text-[var(--clay)] cursor-pointer"
            >
              ⌫ 0
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Chip active={method === PaymentMethod.CASH} onClick={() => setMethod(PaymentMethod.CASH)}>
            💵 {t.cash}
          </Chip>
          <Chip active={method === PaymentMethod.CREDIT} onClick={() => setMethod(PaymentMethod.CREDIT)}>
            📒 {t.credit}
          </Chip>
        </div>

        {method === PaymentMethod.CASH && (
          <div>
            <span className={label}>💳 {isSd ? 'پئسا ڪٿان؟' : 'Money source'}</span>
            <div className="grid grid-cols-2 gap-2">
              {CASH_SOURCES.map((c) => (
                <Chip key={c.id} active={source === c.id} onClick={() => setSource(c.id)}>
                  {isSd ? c.id : c.en}
                </Chip>
              ))}
            </div>
            {isIncome && (
              <input
                type="text"
                maxLength={60}
                aria-label={isSd ? 'ڪنھن کان مليا' : 'Received from'}
                placeholder={isSd ? 'ڪنھن کان مليا' : 'Received from'}
                value={receivedFrom}
                onChange={(e) => setReceivedFrom(e.target.value)}
                className={`${input} mt-2`}
              />
            )}
          </div>
        )}

        {needsParty && (
          <div>
            <span className={label}>🏪 {t.fromWhom}</span>
            <div className="grid grid-cols-2 gap-2 mb-2">
              {partyChips.map((name) => (
                <Chip key={name} active={party === name} onClick={() => setParty(name)}>{name}</Chip>
              ))}
            </div>
            <input
              type="text"
              maxLength={80}
              aria-label={t.fromWhom}
              value={party}
              onChange={(e) => setParty(e.target.value)}
              className={input}
            />
          </div>
        )}

        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={pickPhoto} />
        <div className={`grid gap-2 ${photoSrc ? 'grid-cols-2' : ''}`}>
          <Chip active={false} onClick={() => cameraRef.current?.click()}>📷 {t.photo}</Chip>
          {photoSrc && <Chip active={false} onClick={() => setPhoto(null)}>🗑️ {t.removePhoto}</Chip>}
        </div>
        {photoSrc && <img src={photoSrc} alt={t.photo} className="max-h-44 mx-auto rounded-2xl" />}

        {isShepherd && (
          <>
            <Chip active={showProof} onClick={() => setShowProof((v) => !v)} className="w-full">
              👆 {t.proof}
            </Chip>
            {showProof && (
              <ShepherdBiometricPanel
                s={s}
                shepherdName={shepherd}
                amount={Number(amount) || 0}
                paymentLabel={isBonus ? t.bonus : t.salary}
                value={proof}
                onChange={setProof}
              />
            )}
          </>
        )}

        {error && (
          <p role="alert" className="rounded-2xl bg-red-500/10 border-2 border-red-500/40 p-3 text-center font-bold">
            ⚠️ {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[64px] rounded-2xl text-white text-xl font-extrabold shadow-lg cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: color }}
        >
          ✔ {t.save}
        </button>
      </form>
    </div>
  );
};
