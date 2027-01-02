import { EntryCategory, ExpenseSubCategory, LedgerEntry } from '../../types/farm';
import { isCashInflowCategory } from '../../utils/farmCalculations';
import { inSection } from '../sections';

export interface LedgerDef {
  id: string;
  sd: string;
  en: string;
  kind: 'cash' | 'salary' | 'expense' | 'income';
  /** Livestock ledgers also write the number of animals. */
  counted?: boolean;
  custom?: boolean;
  /** What a new line written in this ledger is saved as. */
  category: EntryCategory;
  subCategory: string;
  /** Written in the note when the category alone cannot tell the ledger. */
  tag?: string;
  /** Which untagged entries belong here. */
  owns?: (e: LedgerEntry) => boolean;
}

const TAG = '📖 کاتو: ';

export const ledgerTag = (note: string): string =>
  (note ?? '').split('\n').find((l) => l.startsWith(TAG))?.slice(TAG.length) ?? '';

export const tagLine = (tag?: string): string => (tag ? TAG + tag : '');

const expense = (e: LedgerEntry, sub: ExpenseSubCategory) =>
  e.category === EntryCategory.EXPENSE && e.subCategory === sub;

const { EXPENSE } = EntryCategory;

export const BUILTIN_LEDGERS: LedgerDef[] = [
  { id: 'cash', sd: 'ڪيش بڪ', en: 'Cash Book', kind: 'cash', category: EXPENSE, subCategory: ExpenseSubCategory.OTHER },
  { id: 'fodder', sd: 'گاھ خرچ ليجر', en: 'Fodder Expense', kind: 'expense', category: EXPENSE, subCategory: ExpenseSubCategory.FEED, owns: (e) => inSection(e, 'feed') },
  { id: 'salary', sd: 'ڌراڙ پگھار ليجر', en: 'Shepherd Salary', kind: 'salary', category: EntryCategory.SHEPHERD_SALARY, subCategory: '' },
  { id: 'buy', sd: 'مال خريد ليجر', en: 'Livestock Purchase', kind: 'expense', counted: true, category: EntryCategory.LIVESTOCK_BUY, subCategory: '', owns: (e) => e.category === EntryCategory.LIVESTOCK_BUY },
  { id: 'sell', sd: 'مال وڪرو ليجر', en: 'Livestock Sale', kind: 'income', counted: true, category: EntryCategory.LIVESTOCK_SELL, subCategory: '', owns: (e) => e.category === EntryCategory.LIVESTOCK_SELL },
  { id: 'treatment', sd: 'مال علاج ليجر', en: 'Animal Treatment', kind: 'expense', category: EntryCategory.MEDICINE_VET, subCategory: '', owns: (e) => inSection(e, 'medical') },
  { id: 'machineBuy', sd: 'مشين خريد ليجر', en: 'Machine Purchase', kind: 'expense', category: EXPENSE, subCategory: ExpenseSubCategory.MACHINERY, tag: 'مشين خريد' },
  { id: 'machineRepair', sd: 'مشين مرمت ليجر', en: 'Machine Repair', kind: 'expense', category: EXPENSE, subCategory: ExpenseSubCategory.MACHINERY, tag: 'مشين مرمت', owns: (e) => expense(e, ExpenseSubCategory.MACHINERY) },
  { id: 'shed', sd: 'واڙي جو خرچ', en: 'Shed Expense', kind: 'expense', category: EXPENSE, subCategory: ExpenseSubCategory.FARM_MAINTENANCE, owns: (e) => expense(e, ExpenseSubCategory.FARM_MAINTENANCE) },
  {
    id: 'general', sd: 'عام خرچ ليجر', en: 'General Expense', kind: 'expense', category: EXPENSE, subCategory: ExpenseSubCategory.OTHER,
    owns: (e) =>
      inSection(e, 'general') && !expense(e, ExpenseSubCategory.MACHINERY) && !expense(e, ExpenseSubCategory.FARM_MAINTENANCE),
  },
];

export function inLedger(e: LedgerEntry, def: LedgerDef): boolean {
  const tag = ledgerTag(e.note);
  if (tag) return tag === (def.tag ?? '');
  return def.owns?.(e) ?? false;
}

export const customLedger = (name: string, kind: 'expense' | 'income'): LedgerDef => ({
  id: `c:${name}`,
  sd: name,
  en: kind === 'income' ? 'Income Ledger' : 'Expense Ledger',
  kind,
  custom: true,
  category: kind === 'income' ? EntryCategory.OTHER_INCOME : EXPENSE,
  subCategory: kind === 'income' ? '' : ExpenseSubCategory.OTHER,
  tag: name,
});

const key = (farmId: string) => `kapi_ledgers_${farmId}`;
export type StoredLedger = { name: string; kind: 'expense' | 'income' };

export function loadStored(farmId: string): StoredLedger[] {
  try {
    const list = JSON.parse(localStorage.getItem(key(farmId)) ?? '[]');
    return Array.isArray(list) ? list.filter((l) => typeof l?.name === 'string') : [];
  } catch {
    return [];
  }
}

export function saveStored(farmId: string, list: StoredLedger[]): void {
  try {
    localStorage.setItem(key(farmId), JSON.stringify(list));
  } catch {
    // Storage is full or blocked; the ledger still appears once it has an entry.
  }
}

/** Built-in ledgers, ones made on this phone, and ones found in synced entries. */
export function allLedgers(entries: LedgerEntry[], farmId: string): LedgerDef[] {
  const defs = [...BUILTIN_LEDGERS];
  const known = new Set(defs.flatMap((d) => (d.tag ? [d.tag] : [])));
  const add = (name: string, kind: 'expense' | 'income') => {
    if (!name || known.has(name)) return;
    known.add(name);
    defs.push(customLedger(name, kind));
  };
  for (const l of loadStored(farmId)) add(l.name, l.kind);
  for (const e of entries) add(ledgerTag(e.note), isCashInflowCategory(e.category) ? 'income' : 'expense');
  return defs;
}
