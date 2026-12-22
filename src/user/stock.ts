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
  { id: 'goods', word: 'سامان', en: 'Other goods', icon: '🧰' },
];

export const STOCK_UNITS = [
  { word: 'مڻ', en: 'Maund' },
  { word: 'ٻوري', en: 'Sack' },
  { word: 'ڪلو', en: 'Kg' },
  { word: 'ڀري', en: 'Bundle' },
];

const ACTION_WORDS = { buy: 'خريد', opening: 'موجود', sell: 'وڪرو', use: 'استعمال', gave: 'ڏنو', got: 'ورتو' };
export type StockAction = keyof typeof ACTION_WORDS;

export const stockNote = (action: StockAction, qty: number, unit: string, item: string): string =>
  `📦 ${ACTION_WORDS[action]}: ${qty} ${unit} ${item}`;

/** One line per movement; an exchange has two lines (given and received). */
export function parseStockNote(note: string) {
  return (note ?? '').split('\n').flatMap((line) => {
    const m = /^📦 (\S+): (\d+(?:\.\d+)?) (\S+) (\S+)/.exec(line);
    if (!m) return [];
    const action = (Object.keys(ACTION_WORDS) as StockAction[]).find((k) => ACTION_WORDS[k] === m[1]);
    return action ? [{ action, qty: Number(m[2]), unit: m[3], item: m[4] }] : [];
  });
}

/** Remaining quantity per item and unit, from approved entries only. */
export function stockBalances(entries: LedgerEntry[]) {
  type Row = { item: string; unit: string } & Record<StockAction, number>;
  const map = new Map<string, Row>();
  for (const e of entries) {
    if (e.approvalStatus !== ApprovalStatus.APPROVED) continue;
    for (const p of parseStockNote(e.note)) {
      const key = `${p.item}|${p.unit}`;
      const row: Row =
        map.get(key) ??
        { item: p.item, unit: p.unit, buy: 0, opening: 0, sell: 0, use: 0, gave: 0, got: 0 };
      row[p.action] += p.qty;
      map.set(key, row);
    }
  }
  return Array.from(map.values()).map((r) => ({
    ...r,
    left: Math.round((r.buy + r.opening + r.got - r.sell - r.use - r.gave) * 100) / 100,
  }));
}
