import React, { useState } from 'react';
import { buildMergedShepherdRows } from '../../components/ShepherdModals';
import { useFlock } from '../../context/FlockContext';
import { EntryCategory, PaymentMethod } from '../../types/farm';
import { sanitizeDecimalInput } from '../../utils/numberInput';
import { Chip } from '../ui';
import { BookPage, CASH_SOURCES, cashPages, fodderPages, ROWS_PER_PAGE, salaryPages, withCashNote } from './data';

export type KapiLedger = 'fodder' | 'cash' | 'salary';

const LEDGERS: { id: KapiLedger; sd: string; en: string }[] = [
  { id: 'fodder', sd: 'گاھ خرچ ليجر', en: 'Fodder Expense Ledger' },
  { id: 'cash', sd: 'ڪيش بڪ', en: 'Cash Book' },
  { id: 'salary', sd: 'ڌراڙ پگھار ليجر', en: 'Shepherd Salary Ledger' },
];

const FONT = '"Noto Naskh Arabic", "Noto Sans Arabic", serif';
const INK = '#1d2a44';
const PAPER = '#fbf7ea';
const RED = '#c0504d';
const BLUE = '#9db6d0';

export const KapiIndex: React.FC<{ onOpen: (id: KapiLedger) => void }> = ({ onOpen }) => (
  <div dir="rtl" className="rounded-2xl p-3" style={{ background: '#8e2f2a', fontFamily: FONT, color: INK }}>
    <div className="rounded-md p-4 space-y-2" style={{ background: PAPER, border: '3px double #c9a24b' }}>
      <div className="text-center pb-3" style={{ borderBottom: `3px double ${RED}` }}>
        <h2 className="text-3xl font-bold">ڪاپي تي لکت</h2>
        <p dir="ltr" className="text-xs font-bold tracking-widest">MANUAL LEDGER BOOK</p>
      </div>
      <p className="font-bold">فهرست · Index</p>
      {LEDGERS.map((l) => (
        <button
          key={l.id}
          type="button"
          onClick={() => onOpen(l.id)}
          className="w-full min-h-[72px] text-start cursor-pointer block"
          style={{ borderBottom: `1px solid ${BLUE}` }}
        >
          <b className="block text-xl">{l.sd}</b>
          <span dir="ltr" className="text-xs">{l.en}</span>
        </button>
      ))}
    </div>
  </div>
);

interface Column {
  sd: string;
  en: string;
  width: string;
}

const col = (sd: string, en: string, width: string): Column => ({ sd, en, width });

const COLUMNS: Record<KapiLedger, Column[]> = {
  fodder: [col('تاريخ', 'Date', '52px'), col('تفصيل', 'Detail', 'minmax(0,1fr)'), col('ڪيش', 'Cash', '62px'), col('اوڌر', 'Credit', '62px'), col('بيلينس', 'Balance', '68px')],
  cash: [col('تاريخ', 'Date', '44px'), col('تفصيل', 'Detail', 'minmax(0,1fr)'), col('سورس', 'Source', '46px'), col('ڪنھن کان', 'From', '46px'), col('مليا', 'In', '48px'), col('خرچ', 'Out', '46px'), col('بيلينس', 'Bal.', '56px')],
  salary: [col('مھينو', 'Month', 'minmax(0,1fr)'), col('مقرر پگھار', 'Salary', '84px'), col('کڻت', 'Drawn', '84px'), col('بقايا ايڊوانس', 'Advance bal.', '100px')],
};

/** One ruled register page. */
const Sheet: React.FC<{ columns: Column[]; page: BookPage; rows: number }> = ({ columns, page, rows }) => {
  const grid = { display: 'grid', gridTemplateColumns: columns.map((c) => c.width).join(' ') };
  // Long amounts get smaller type so that they stay on one line.
  const fit = (text: string): React.CSSProperties =>
    /^-?[\d,]{7,}$/.test(text) ? { whiteSpace: 'nowrap', fontSize: text.length >= 9 ? 9.5 : 11 } : { whiteSpace: 'pre-line' };
  const cell = (content: React.ReactNode, i: number) => (
    <div
      key={i}
      className="flex items-center justify-center text-center px-0.5 min-w-0"
      style={{ borderInlineEnd: '1px solid #d79a96', overflowWrap: 'anywhere', lineHeight: 1.3 }}
    >
      {content}
    </div>
  );
  const head = { borderBottom: `3px double ${RED}`, borderTop: `2px solid ${RED}`, background: '#f3ecd6' };
  return (
    <div style={{ borderInlineStart: '1px solid #d79a96' }}>
      <div style={{ ...grid, ...head, minHeight: 46 }}>
        {columns.map((c, i) =>
          cell(
            <span>
              <b>{c.sd}</b>
              <br />
              <span dir="ltr" style={{ fontSize: 9 }}>{c.en}</span>
            </span>,
            i,
          ),
        )}
      </div>
      {page.rows.map((r) => (
        <div
          key={r.id}
          style={{ ...grid, minHeight: 34, borderBottom: `1px solid ${BLUE}`, color: r.pending ? '#8a6d1d' : undefined }}
        >
          {r.cells.map((text, i) => cell(<bdi style={fit(text)}>{i === 0 && r.pending ? `⏳ ${text}` : text}</bdi>, i))}
        </div>
      ))}
      {Array.from({ length: Math.max(0, rows - page.rows.length) }, (_, n) => (
        <div key={n} style={{ ...grid, minHeight: 34, borderBottom: `1px solid ${BLUE}` }}>
          {columns.map((_c, i) => cell(null, i))}
        </div>
      ))}
      <div style={{ ...grid, ...head, minHeight: 40 }}>
        {page.foot.map((text, i) => cell(<b style={fit(text)}><bdi>{text}</bdi></b>, i))}
      </div>
    </div>
  );
};

const MoneyReceived: React.FC = () => {
  const { saveEntry, showToast } = useFlock();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState(CASH_SOURCES[0].id);
  const [owner, setOwner] = useState(true);
  const [from, setFrom] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (busy) return;
    if (!(value > 0) || value > 100_000_000) return showToast('رقم لکو · Enter the amount');
    if (!owner && !from.trim()) return showToast('نالو لکو · Enter the name');
    setBusy(true);
    try {
      const ok = await saveEntry({
        // Owner's money is capital, not farm income.
        category: owner ? EntryCategory.OWNER_FUNDS : EntryCategory.OTHER_INCOME,
        subCategory: '',
        amount: value,
        livestockCount: 0,
        shepherdName: '',
        title: 'پئسا مليا',
        note: withCashNote('', source, owner ? 'مالڪ' : from),
        receiptBase64: null,
        entryDateMillis: Date.now(),
        paymentMethod: PaymentMethod.CASH,
      });
      if (ok) {
        setOpen(false);
        setAmount('');
        setFrom('');
      }
      showToast(ok ? 'محفوظ ٿيو · Saved' : 'محفوظ نه ٿيو · Could not save');
    } catch {
      showToast('محفوظ نه ٿيو · Could not save');
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full min-h-[52px] rounded-2xl border-2 border-[var(--outline)] bg-[var(--card)] px-4 text-base';
  if (!open) {
    return (
      <Chip active={false} onClick={() => setOpen(true)} className="w-full">
        ➕ پئسا مليا · Money received
      </Chip>
    );
  }
  return (
    <form onSubmit={save} noValidate className="space-y-2">
      <input className={input} inputMode="decimal" dir="ltr" placeholder="رقم · Amount" aria-label="Amount" value={amount} onChange={(e) => setAmount(sanitizeDecimalInput(e.target.value))} />
      <div className="grid grid-cols-2 gap-2">
        {CASH_SOURCES.map((c) => (
          <Chip key={c.id} active={source === c.id} onClick={() => setSource(c.id)}>{c.id} · {c.en}</Chip>
        ))}
        <Chip active={owner} onClick={() => setOwner(true)}>مالڪ کان · Owner</Chip>
        <Chip active={!owner} onClick={() => setOwner(false)}>ٻئي کان · Other</Chip>
      </div>
      {!owner && (
        <input className={input} maxLength={60} placeholder="ڪنھن کان مليا · From whom" aria-label="From whom" value={from} onChange={(e) => setFrom(e.target.value)} />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Chip active={false} onClick={() => setOpen(false)}>✖</Chip>
        <button type="submit" disabled={busy} className="min-h-[52px] rounded-2xl bg-[var(--emerald)] text-[var(--on-emerald)] font-extrabold cursor-pointer disabled:opacity-60">✔ محفوظ · Save</button>
      </div>
    </form>
  );
};

export const KapiPages: React.FC<{ ledger: KapiLedger }> = ({ ledger }) => {
  const { entries, shepherds, activeFarm } = useFlock();
  const people = buildMergedShepherdRows(shepherds, activeFarm.shepherds);
  // Also list anyone who has money entries but no shepherd profile.
  for (const e of entries) {
    const name = e.shepherdName.trim();
    const isPay = e.category === EntryCategory.SHEPHERD_SALARY || e.category === EntryCategory.SHEPHERD_ADVANCE;
    if (isPay && name && !people.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      people.push({ id: name, name, cnic: '', phoneNumber: '', fatherName: '', fixedSalary: 0, photoBase64: null, hasProfileDoc: false });
    }
  }
  const [who, setWho] = useState(0);
  const person = people[who] ?? people[0];
  const pages =
    ledger === 'fodder'
      ? fodderPages(entries)
      : ledger === 'cash'
        ? cashPages(entries)
        : salaryPages(entries, person?.name ?? '', person?.fixedSalary ?? 0);
  // Opens on the latest page, like a register.
  const [picked, setPicked] = useState<number | null>(null);
  const index = Math.min(picked ?? pages.length - 1, pages.length - 1);
  const info = LEDGERS.find((l) => l.id === ledger)!;

  return (
    <div className="space-y-3">
      {ledger === 'cash' && <MoneyReceived />}
      {ledger === 'salary' && people.length > 1 && (
        <div className="grid grid-cols-2 gap-2">
          {people.map((p, i) => (
            <Chip key={p.id} active={p === person} onClick={() => { setWho(i); setPicked(null); }}>{p.name}</Chip>
          ))}
        </div>
      )}
      <div dir="rtl" className="-mx-2 px-1.5 py-2 rounded-lg" style={{ background: PAPER, color: INK, fontFamily: FONT, fontSize: 12 }}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex-1 text-center">
            <h2 className="text-2xl font-bold">{info.sd}</h2>
            <p dir="ltr" className="text-xs font-bold">{info.en}</p>
          </div>
          <div className="text-center rounded px-2 py-0.5 leading-tight" style={{ border: `2px solid ${RED}` }}>
            صفحو<br />
            <b className="text-base">{index + 1}</b>
            <br />
            <span style={{ fontSize: 9 }}>Page</span>
          </div>
        </div>
        {ledger === 'salary' && (
          <div className="flex justify-between gap-2 px-1 pb-1 text-base">
            <span>ڌراڙ نالو · Name: <b>{person?.name ?? '—'}</b></span>
            <span>مقرر پگھار: <b>{person?.fixedSalary ? person.fixedSalary.toLocaleString('en-US') : '—'}</b></span>
          </div>
        )}
        <Sheet columns={COLUMNS[ledger]} page={pages[index]} rows={ledger === 'salary' ? 13 : ROWS_PER_PAGE} />
      </div>
      <div className="flex items-center justify-between gap-2" dir="rtl">
        <Chip active={false} onClick={() => setPicked(Math.max(0, index - 1))} className="flex-1">پويون · Prev</Chip>
        <b dir="ltr">{index + 1} / {pages.length}</b>
        <Chip active={false} onClick={() => setPicked(Math.min(pages.length - 1, index + 1))} className="flex-1">اڳيون · Next</Chip>
      </div>
      <p className="text-center text-sm text-[var(--muted)]">⏳ = منظوري باقي، ٽوٽل ۾ شامل ناهي · Waiting for approval</p>
    </div>
  );
};
