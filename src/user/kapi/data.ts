import { ApprovalStatus, EntryCategory, LedgerEntry, PaymentMethod } from '../../types/farm';
import { isCashInflowCategory, toDateInputValue } from '../../utils/farmCalculations';
import { inLedger, LedgerDef } from './ledgers';

/*
 * Where cash came from is kept as extra lines in the entry note (like feed stock),
 * so no database or security-rule change is needed and the admin can read it.
 */
export const CASH_SOURCES = [
  { id: 'ڪيش', en: 'Cash' },
  { id: 'جاز ڪيش', en: 'JazzCash' },
  { id: 'ايزي پيسا', en: 'Easypaisa' },
  { id: 'بئنڪ', en: 'Bank' },
];

const SOURCE = '💳 سورس: ';
const FROM = '👤 کان: ';

export function withCashNote(note: string, source: string, from = ''): string {
  return [note, SOURCE + source, from.trim() ? FROM + from.trim() : '']
    .filter(Boolean)
    .join('\n');
}

export function parseCashNote(note: string) {
  const lines = (note ?? '').split('\n');
  const read = (prefix: string) => lines.find((l) => l.startsWith(prefix))?.slice(prefix.length) ?? '';
  return { source: read(SOURCE), from: read(FROM) };
}

export interface BookRow {
  id: string;
  cells: string[];
  pending: boolean;
}

export interface BookPage {
  rows: BookRow[];
  foot: string[];
}

const num = (n: number) => (n ? n.toLocaleString('en-US') : '');
const total = (n: number) => n.toLocaleString('en-US');
const advance = (n: number) => (n < 0 ? `${total(-n)}\nپگھار باقي` : total(n));
const day = (ms: number) => {
  const [y, m, d] = toDateInputValue(ms).split('-');
  return `${d}-${m}\n${y}`;
};
const approved = (e: LedgerEntry) => e.approvalStatus === ApprovalStatus.APPROVED;
const visible = (entries: LedgerEntry[]) =>
  entries
    .filter((e) => e.approvalStatus !== ApprovalStatus.REJECTED)
    .sort(
      (a, b) =>
        toDateInputValue(a.entryDateMillis).localeCompare(toDateInputValue(b.entryDateMillis)) ||
        a.createdAtMillis - b.createdAtMillis,
    );

const chunk = <T,>(list: T[], size: number): T[][] =>
  Array.from({ length: Math.max(1, Math.ceil(list.length / size)) }, (_, i) =>
    list.slice(i * size, (i + 1) * size),
  );

export const ROWS_PER_PAGE = 18;

// The carried-forward line and the writing line take two of the rows. A full
// last page is followed by a new one, so there is always a line to write on.
const pagesWithRoom = <T,>(list: T[]): T[][] => {
  const size = ROWS_PER_PAGE - 2;
  return Array.from({ length: Math.floor(list.length / size) + 1 }, (_, i) =>
    list.slice(i * size, (i + 1) * size),
  );
};

/*
 * The book counts an entry as soon as it is written, including ones still
 * waiting for the admin; a rejected entry drops out and balances recalculate.
 */
const isCashEntry = (e: LedgerEntry) =>
  e.paymentMethod === PaymentMethod.CASH && e.category !== EntryCategory.LIVESTOCK_DEATH && e.amount > 0;

export function bookCashBalance(entries: LedgerEntry[]): number {
  return visible(entries)
    .filter(isCashEntry)
    .reduce((sum, e) => sum + (isCashInflowCategory(e.category) ? e.amount : -e.amount), 0);
}

/** Columns: date, detail, (animals,) cash, credit, balance (running total of the ledger). */
export function bookPages(entries: LedgerEntry[], def: LedgerDef): BookPage[] {
  let cash = 0;
  let credit = 0;
  let animals = 0;
  const withCount = (cells: string[], count: string) =>
    def.counted ? [...cells.slice(0, 2), count, ...cells.slice(2)] : cells;
  return pagesWithRoom(visible(entries).filter((e) => inLedger(e, def))).map((list) => {
    const opening: BookRow = {
      id: 'open',
      pending: false,
      cells: withCount(['', 'اڳيون بقايا', '', '', total(cash + credit)], num(animals)),
    };
    const rows = list.map((e) => {
      const isCredit = e.paymentMethod === PaymentMethod.CREDIT;
      if (isCredit) credit += e.amount;
      else cash += e.amount;
      animals += e.livestockCount;
      const party = isCredit && e.shepherdName ? ` - ${e.shepherdName}` : '';
      return {
        id: e.id,
        pending: !approved(e),
        cells: withCount(
          [
            day(e.entryDateMillis),
            e.title + party,
            isCredit ? '' : num(e.amount),
            isCredit ? num(e.amount) : '',
            total(cash + credit),
          ],
          num(e.livestockCount),
        ),
      };
    });
    return {
      rows: [opening, ...rows],
      foot: withCount(['', 'ڪل · Total', total(cash), total(credit), total(cash + credit)], num(animals)),
    };
  });
}

/**
 * Columns: date, detail, source, from whom, received, spent, balance.
 * Purchases on credit are listed in brackets and leave the balance unchanged.
 */
export function cashPages(entries: LedgerEntry[]): BookPage[] {
  let received = 0;
  let spent = 0;
  let balance = 0;
  const list = visible(entries).filter(
    (e) =>
      isCashEntry(e) ||
      (e.paymentMethod === PaymentMethod.CREDIT && !isCashInflowCategory(e.category) && e.amount > 0),
  );
  return pagesWithRoom(list).map((page) => {
    const opening: BookRow = { id: 'open', pending: false, cells: ['', 'اڳيون بقايا', '', '', '', '', total(balance)] };
    const rows = page.map((e) => {
      const inflow = isCashInflowCategory(e.category);
      const isCredit = e.paymentMethod === PaymentMethod.CREDIT;
      const note = parseCashNote(e.note);
      if (!isCredit) {
        if (inflow) received += e.amount;
        else spent += e.amount;
        balance += inflow ? e.amount : -e.amount;
      }
      return {
        id: e.id,
        pending: !approved(e),
        cells: [
          day(e.entryDateMillis),
          e.title,
          isCredit ? 'اوڌر' : note.source,
          (isCredit ? e.shepherdName : note.from) || (e.category === EntryCategory.OWNER_FUNDS ? 'مالڪ' : ''),
          inflow ? num(e.amount) : '',
          inflow ? '' : isCredit ? `(${num(e.amount)})` : num(e.amount),
          total(balance),
        ],
      };
    });
    return { rows: [opening, ...rows], foot: ['', 'ڪل', '', '', total(received), total(spent), total(balance)] };
  });
}

const SHEPHERD_MONEY = [
  EntryCategory.SHEPHERD_SALARY,
  EntryCategory.SHEPHERD_ADVANCE,
  EntryCategory.SHEPHERD_ADVANCE_RECOVERY,
];

const MONTHS = ['جنوري', 'فيبروري', 'مارچ', 'اپريل', 'مئي', 'جون', 'جولاءِ', 'آگسٽ', 'سيپٽمبر', 'آڪٽوبر', 'نومبر', 'ڊسمبر'];
const monthIndex = (ms: number) => new Date(ms).getFullYear() * 12 + new Date(ms).getMonth();

/**
 * Columns: month, fixed salary, drawn, advance balance.
 * Balance = previous + drawn - fixed salary. The salary of the running month is
 * not deducted until the month ends. A negative balance is pay still owed.
 */
export function salaryPages(entries: LedgerEntry[], name: string, fixed: number, now = Date.now()): BookPage[] {
  const key = name.trim().toLowerCase();
  const mine = visible(entries).filter(
    (e) => SHEPHERD_MONEY.includes(e.category) && e.shepherdName.trim().toLowerCase() === key,
  );
  const current = monthIndex(now);
  const first = mine.length ? Math.min(current, monthIndex(mine[0].entryDateMillis)) : current;
  const signed = (e: LedgerEntry) =>
    e.category === EntryCategory.SHEPHERD_ADVANCE_RECOVERY ? -e.amount : e.amount;

  let balance = 0;
  let salaryTotal = 0;
  let drawnTotal = 0;
  const months = Array.from({ length: current - first + 1 }, (_, i) => first + i);
  return chunk(months, 12).map((page) => {
    const opening: BookRow = { id: 'open', pending: false, cells: ['اڳيون بقايا', '', '', advance(balance)] };
    const rows = page.map((m) => {
      const inMonth = mine.filter((e) => monthIndex(e.entryDateMillis) === m);
      const drawn = inMonth.reduce((sum, e) => sum + signed(e), 0);
      const due = m < current ? fixed : 0;
      salaryTotal += due;
      drawnTotal += drawn;
      balance += drawn - due;
      return {
        id: String(m),
        pending: inMonth.some((e) => !approved(e)),
        cells: [
          `${MONTHS[m % 12]} ${Math.floor(m / 12)}${m === current ? ' (جاري)' : ''}`,
          due ? total(due) : '—',
          total(drawn),
          advance(balance),
        ],
      };
    });
    return { rows: [opening, ...rows], foot: ['ڪل', total(salaryTotal), total(drawnTotal), advance(balance)] };
  });
}
