import { ApprovalStatus, LedgerEntry } from '../types/farm';

/**
 * Feed stock is recorded in the entry note, e.g. "📦 خريد: 10 مڻ گاھ".
 * This needs no database or security-rule change and the admin can read it.
 * The words are always Sindhi so that both app languages read the same data.
 */
export const STOCK_ITEMS = [
  { id: 'grass', word: 'گاھ', en: 'Green fodder', icon: '🌿' },
  { id: 'straw', word: 'پٺو', en: 'Straw', icon: '🌾' },
  { id: 'grain', word: 'داڻو', en: 'Grain', icon: '🌽' },
  { id: 'khal', word: 'کَڙ', en: 'Oil cake', icon: '🟤' },
];

export const STOCK_UNITS = [
  { word: 'مڻ', en: 'Maund' },
  { word: 'ٻوري', en: 'Sack' },
  { word: 'ڪلو', en: 'Kg' },
  { word: 'ڀري', en: 'Bundle' },
];

const ACTION_WORDS = { buy: 'خريد', opening: 'موجود', sell: 'وڪرو', use: 'استعمال' };
export type StockAction = keyof typeof ACTION_WORDS;

export const stockNote = (action: StockAction, qty: number, unit: string, item: string): string =>
  `📦 ${ACTION_WORDS[action]}: ${qty} ${unit} ${item}`;

export function parseStockNote(note: string) {
  const m = /^📦 (\S+): (\d+(?:\.\d+)?) (\S+) (\S+)/.exec(note ?? '');
  if (!m) return null;
  const action = (Object.keys(ACTION_WORDS) as StockAction[]).find((k) => ACTION_WORDS[k] === m[1]);
  return action ? { action, qty: Number(m[2]), unit: m[3], item: m[4] } : null;
}

/** Remaining quantity per item and unit, from approved entries only. */
export function stockBalances(entries: LedgerEntry[]) {
  const map = new Map<string, { item: string; unit: string; added: number; sold: number; used: number }>();
  for (const e of entries) {
    if (e.approvalStatus !== ApprovalStatus.APPROVED) continue;
    const p = parseStockNote(e.note);
    if (!p) continue;
    const key = `${p.item}|${p.unit}`;
    const row = map.get(key) ?? { item: p.item, unit: p.unit, added: 0, sold: 0, used: 0 };
    if (p.action === 'sell') row.sold += p.qty;
    else if (p.action === 'use') row.used += p.qty;
    else row.added += p.qty;
    map.set(key, row);
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return Array.from(map.values()).map((r) => ({ ...r, left: round(r.added - r.sold - r.used) }));
}
