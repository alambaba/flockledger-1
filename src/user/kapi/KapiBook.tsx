import React, { useRef, useState } from 'react';
import { buildMergedShepherdRows } from '../../components/ShepherdModals';
import { useFlock } from '../../context/FlockContext';
import { EntryCategory } from '../../types/farm';
import { Chip } from '../ui';
import { EntryLine } from './EntryLine';
import { PageFlip, Turn } from './PageFlip';
import { allLedgers, BUILTIN_LEDGERS, LedgerDef, ledgerTag, loadStored, saveStored } from './ledgers';
import { bookPages, BookPage, cashPages, ROWS_PER_PAGE, salaryPages } from './data';

const FONT = '"Noto Naskh Arabic", "Noto Sans Arabic", serif';
const INK = '#1d2a44';
const PAPER = '#fbf7ea';
const RED = '#c0504d';
const BLUE = '#9db6d0';

export const KapiIndex: React.FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
  const { entries, activeFarm, showToast } = useFlock();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const ledgers = allLedgers(entries, activeFarm.id);
  const [, setRemoved] = useState(0); // redraws after a ledger is removed

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.replace(/\s+/g, ' ').trim();
    if (!clean) return showToast('ليجر جو نالو لکو · Write the ledger name');
    if (ledgers.some((l) => [l.sd, l.tag].includes(clean))) {
      return showToast('هي ليجر اڳ ۾ ئي آهي · Already exists');
    }
    saveStored(activeFarm.id, [...loadStored(activeFarm.id), { name: clean, kind }]);
    setName('');
    setAdding(false);
    onOpen(`c:${clean}`);
  };

  return (
    <div dir="rtl" className="rounded-2xl p-3" style={{ background: '#8e2f2a', fontFamily: FONT, color: INK }}>
      <div className="rounded-md p-4 space-y-2" style={{ background: PAPER, border: '3px double #c9a24b' }}>
        <div className="text-center pb-3" style={{ borderBottom: `3px double ${RED}` }}>
          <h2 className="text-3xl font-bold">ڪاپي تي لکت</h2>
          <p dir="ltr" className="text-xs font-bold tracking-widest">MANUAL LEDGER BOOK</p>
        </div>
        <p className="font-bold">فهرست · Index</p>
        {ledgers.map((l, i) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onOpen(l.id)}
            className="w-full min-h-[60px] flex items-center justify-between gap-2 text-start cursor-pointer"
            style={{ borderBottom: `1px solid ${BLUE}` }}
          >
            <span>
              <b className="block text-xl">{l.sd}</b>
              <span dir="ltr" className="text-xs">{l.en}</span>
            </span>
            <b className="text-lg">{i + 1}</b>
          </button>
        ))}
        {/* A ledger made by mistake can be removed while nothing is written in it. */}
        {loadStored(activeFarm.id)
          .filter((l) => !entries.some((e) => ledgerTag(e.note) === l.name))
          .map((l) => (
            <button
              key={l.name}
              type="button"
              onClick={() => {
                saveStored(activeFarm.id, loadStored(activeFarm.id).filter((x) => x.name !== l.name));
                setRemoved((n) => n + 1);
              }}
              className="w-full min-h-[40px] text-sm cursor-pointer"
              style={{ color: RED }}
            >
              🗑️ خالي ليجر هٽايو: {l.name}
            </button>
          ))}
        {adding ? (
          <form onSubmit={create} noValidate className="space-y-2 pt-2">
            <input
              autoFocus
              maxLength={40}
              aria-label="ليجر جو نالو · Ledger name"
              placeholder="ليجر جو نالو…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[52px] rounded-lg border-2 px-3 bg-transparent text-base"
              style={{ borderColor: BLUE }}
            />
            <div className="grid grid-cols-2 gap-2">
              <Chip active={kind === 'expense'} onClick={() => setKind('expense')}>خرچ · Expense</Chip>
              <Chip active={kind === 'income'} onClick={() => setKind('income')}>آمدني · Income</Chip>
              <Chip active={false} onClick={() => setAdding(false)}>✖</Chip>
              <button type="submit" className="min-h-[52px] rounded-2xl font-bold cursor-pointer" style={{ background: '#2e7d4f', color: '#fff' }}>
                ✔ ٺاهيو
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="w-full min-h-[52px] rounded-lg text-lg font-bold cursor-pointer"
            style={{ border: `2px dashed ${RED}`, color: RED }}
          >
            ➕ نئون ليجر · New ledger
          </button>
        )}
      </div>
    </div>
  );
};

interface Column {
  sd: string;
  en: string;
  width: string;
}

const col = (sd: string, en: string, width: string): Column => ({ sd, en, width });

const date = col('تاريخ', 'Date', '50px');
const detail = col('تفصيل', 'Detail', 'minmax(0,1fr)');

const columnsFor = (def: LedgerDef): Column[] => {
  if (def.kind === 'cash') {
    return [col('تاريخ', 'Date', '44px'), detail, col('سورس', 'Source', '46px'), col('ڪنھن کان', 'From', '46px'), col('مليا', 'In', '48px'), col('خرچ', 'Out', '46px'), col('بيلينس', 'Bal.', '56px')];
  }
  if (def.kind === 'salary') {
    return [col('مھينو', 'Month', 'minmax(0,1fr)'), col('مقرر پگھار', 'Salary', '84px'), col('کڻت', 'Drawn', '84px'), col('بقايا ايڊوانس', 'Advance bal.', '100px')];
  }
  const count = def.counted ? [col('تعداد', 'Qty', '34px')] : [];
  return [date, detail, ...count, col('ڪيش', 'Cash', '58px'), col('اوڌر', 'Credit', '58px'), col('بيلينس', 'Balance', '66px')];
};

/** One ruled register page. */
const Sheet: React.FC<{ columns: Column[]; page: BookPage; rows: number; writing?: React.ReactNode }> = ({
  columns,
  page,
  rows,
  writing,
}) => {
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
      {writing}
      {Array.from({ length: Math.max(0, rows - page.rows.length - (writing ? 1 : 0)) }, (_, n) => (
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

interface Person {
  name: string;
  fixedSalary?: number;
}

/** One whole leaf of the copy: heading, page number and ruled lines. */
const Leaf: React.FC<{ def: LedgerDef; page: BookPage; number: number; person?: Person; writing?: React.ReactNode }> = ({
  def,
  page,
  number,
  person,
  writing,
}) => (
  <div dir="rtl" className="min-h-full px-1.5 py-2 rounded-lg" style={{ background: PAPER, color: INK, fontFamily: FONT, fontSize: 12 }}>
    <div className="flex items-center justify-between gap-2 mb-2">
      <div className="flex-1 text-center">
        <h2 className="text-2xl font-bold">{def.sd}</h2>
        <p dir="ltr" className="text-xs font-bold">{def.en}</p>
      </div>
      <div className="text-center rounded px-2 py-0.5 leading-tight" style={{ border: `2px solid ${RED}` }}>
        صفحو<br />
        <b className="text-base">{number}</b>
        <br />
        <span style={{ fontSize: 9 }}>Page</span>
      </div>
    </div>
    {def.kind === 'salary' && (
      <div className="flex justify-between gap-2 px-1 pb-1 text-base">
        <span>ڌراڙ نالو · Name: <b>{person?.name ?? '—'}</b></span>
        <span>مقرر پگھار: <b>{person?.fixedSalary ? person.fixedSalary.toLocaleString('en-US') : '—'}</b></span>
      </div>
    )}
    <Sheet columns={columnsFor(def)} page={page} rows={def.kind === 'salary' ? 13 : ROWS_PER_PAGE} writing={writing} />
  </div>
);

export const KapiPages: React.FC<{
  ledgerId: string;
  /** Which page to open on; a register normally opens on its latest. */
  startAtFirst?: boolean;
  /** Set when the reader flipped here, so the keyboard does not pop up. */
  flipped?: boolean;
  onLedger: (id: string, startAtFirst: boolean) => void;
}> = ({ ledgerId, startAtFirst = false, flipped = false, onLedger }) => {
  const { entries, shepherds, activeFarm } = useFlock();
  const ledgers = allLedgers(entries, activeFarm.id);
  const info = ledgers.find((l) => l.id === ledgerId) ?? BUILTIN_LEDGERS[0];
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
  const pagesOf = (def: LedgerDef, p?: Person) =>
    def.kind === 'cash'
      ? cashPages(entries)
      : def.kind === 'salary'
        ? salaryPages(entries, p?.name ?? '', p?.fixedSalary ?? 0)
        : bookPages(entries, def);
  const pages = pagesOf(info, person);
  const [picked, setPicked] = useState<number | null>(startAtFirst ? 0 : null);
  const index = Math.min(picked ?? pages.length - 1, pages.length - 1);
  const [typing, setTyping] = useState(!flipped);
  const flipper = useRef<{ turn: (dir: Turn) => void }>(null);

  // Past the last page of a ledger comes the next ledger, as in a real copy.
  const neighbour = (dir: Turn) => ledgers[ledgers.findIndex((l) => l.id === info.id) + dir];
  const inside = (dir: Turn) => index + dir >= 0 && index + dir < pages.length;

  const peek = (dir: Turn) => {
    if (inside(dir)) {
      return <Leaf def={info} page={pages[index + dir]} number={index + dir + 1} person={person} />;
    }
    const def = neighbour(dir);
    if (!def) return null;
    const other = pagesOf(def, people[0]);
    const at = dir === 1 ? 0 : other.length - 1;
    return <Leaf def={def} page={other[at]} number={at + 1} person={people[0]} />;
  };

  const turned = (dir: Turn) => {
    if (!inside(dir)) {
      const def = neighbour(dir);
      if (def) onLedger(def.id, dir === 1);
      return;
    }
    setTyping(false);
    setPicked(index + dir >= pages.length - 1 ? null : index + dir);
  };

  return (
    <div className="space-y-3">
      {info.kind === 'salary' && people.length > 1 && (
        <div className="grid grid-cols-2 gap-2">
          {people.map((p, i) => (
            <Chip key={p.id} active={p === person} onClick={() => { setWho(i); setPicked(null); }}>{p.name}</Chip>
          ))}
        </div>
      )}
      <div className="-mx-2">
        <PageFlip ref={flipper} peek={peek} onTurned={turned}>
          <Leaf
            def={info}
            page={pages[index]}
            number={index + 1}
            person={person}
            // New entries are written on the latest page only.
            writing={
              index === pages.length - 1 ? (
                <EntryLine key={`${info.id}-${person?.name ?? ''}`} ledger={info} shepherd={person?.name} autoFocus={typing} />
              ) : null
            }
          />
        </PageFlip>
      </div>
      <div className="flex items-center justify-between gap-2" dir="rtl">
        <Chip active={false} onClick={() => flipper.current?.turn(-1)} className="flex-1">پويون · Prev</Chip>
        <b dir="ltr">{index + 1} / {pages.length}</b>
        <Chip active={false} onClick={() => flipper.current?.turn(1)} className="flex-1">اڳيون · Next</Chip>
      </div>
      <p className="text-center text-sm text-[var(--muted)]">👉 هٿ سان صفحو ورايو · Swipe to turn the page</p>
      <p className="text-center text-sm text-[var(--muted)]">⏳ = ايڊمن جي منظوري باقي · Waiting for approval</p>
    </div>
  );
};
