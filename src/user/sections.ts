import { EntryCategory, ExpenseSubCategory, LandExpenseSubCategory, LedgerEntry } from '../types/farm';
import { parseStockNote } from './stock';
import { UserText } from './text';

export type SectionId = 'trade' | 'stock' | 'general' | 'medical' | 'feed' | 'shepherd' | 'landExpense' | 'landIncome';

export const SECTION_STYLE: Record<SectionId, { icon: string; color: string }> = {
  trade: { icon: '🐏', color: '#5b3f8c' },
  stock: { icon: '📦', color: '#0f6a70' },
  general: { icon: '🧺', color: '#8a5a12' },
  medical: { icon: '💊', color: '#a8302c' },
  feed: { icon: '🌿', color: '#3f6b2a' },
  shepherd: { icon: '👳', color: '#2f4f7a' },
  landExpense: { icon: '🚜', color: '#8a3f1c' },
  landIncome: { icon: '🌾', color: '#6a6a14' },
};

export const SHEPHERD_CATEGORIES: EntryCategory[] = [
  EntryCategory.SHEPHERD_SALARY,
  EntryCategory.SHEPHERD_ADVANCE,
  EntryCategory.SHEPHERD_ADVANCE_RECOVERY,
];

export function inSection(e: LedgerEntry, id: SectionId): boolean {
  const isExpense = e.category === EntryCategory.EXPENSE;
  switch (id) {
    case 'trade':
      return (
        e.category === EntryCategory.LIVESTOCK_BUY || e.category === EntryCategory.LIVESTOCK_SELL
      );
    case 'stock':
      return parseStockNote(e.note).length > 0;
    case 'medical':
      return (
        e.category === EntryCategory.MEDICINE_VET ||
        (isExpense && e.subCategory === ExpenseSubCategory.TREATMENT)
      );
    case 'feed':
      return isExpense && e.subCategory === ExpenseSubCategory.FEED;
    case 'shepherd':
      return (
        SHEPHERD_CATEGORIES.includes(e.category) ||
        (isExpense && e.subCategory === ExpenseSubCategory.SHEPHERD_BONUS)
      );
    case 'general':
      return (
        isExpense &&
        !inSection(e, 'feed') &&
        !inSection(e, 'medical') &&
        !inSection(e, 'shepherd')
      );
    case 'landExpense':
      return e.category === EntryCategory.LAND_EXPENSE;
    case 'landIncome':
      return e.category === EntryCategory.LAND_INCOME;
  }
}

export const sectionTitle = (id: SectionId, t: UserText): string => t[id];

export interface Choice {
  value: string;
  icon: string;
  sd: string;
  en: string;
}

/** Picture buttons so the user rarely has to type the detail. */
export const DETAIL_CHOICES: Record<SectionId, Choice[]> = {
  trade: [],
  stock: [],
  general: [
    { value: ExpenseSubCategory.FOOD, icon: '🍞', sd: 'کاڌو', en: 'Food' },
    { value: ExpenseSubCategory.FUEL, icon: '⛽', sd: 'تيل', en: 'Fuel' },
    { value: ExpenseSubCategory.FARM_MAINTENANCE, icon: '🔨', sd: 'مرمت', en: 'Repair' },
    { value: ExpenseSubCategory.MACHINERY, icon: '⚙️', sd: 'مشينري', en: 'Machinery' },
    { value: ExpenseSubCategory.OTHER, icon: '📦', sd: 'ٻيو خرچ', en: 'Other' },
  ],
  medical: [
    { value: 'medicine', icon: '💊', sd: 'دوا', en: 'Medicine' },
    { value: 'injection', icon: '💉', sd: 'سئي', en: 'Injection' },
    { value: 'doctor', icon: '🩺', sd: 'ڊاڪٽر', en: 'Doctor' },
    { value: 'vaccine', icon: '🛡️', sd: 'ويڪسين', en: 'Vaccine' },
  ],
  feed: [
    { value: 'grass', icon: '🌿', sd: 'گاھ', en: 'Green fodder' },
    { value: 'straw', icon: '🌾', sd: 'پٺو', en: 'Straw' },
    { value: 'grain', icon: '🌽', sd: 'داڻو', en: 'Grain' },
    { value: 'khal', icon: '🟤', sd: 'کَڙ', en: 'Oil cake' },
  ],
  shepherd: [],
  landExpense: [
    { value: LandExpenseSubCategory.TRACTOR, icon: '🚜', sd: 'ٽريڪٽر', en: 'Tractor' },
    { value: LandExpenseSubCategory.LABOR, icon: '👷', sd: 'مزدوري', en: 'Labour' },
    { value: LandExpenseSubCategory.WATER, icon: '💧', sd: 'پاڻي', en: 'Water' },
    { value: LandExpenseSubCategory.FERTILIZER, icon: '🧪', sd: 'ڀاڻ', en: 'Fertilizer' },
    { value: LandExpenseSubCategory.SEED, icon: '🌱', sd: 'ٻج', en: 'Seed' },
    { value: LandExpenseSubCategory.SPRAY, icon: '🚿', sd: 'اسپري', en: 'Spray' },
  ],
  landIncome: [
    { value: 'wheat', icon: '🌾', sd: 'ڪڻڪ', en: 'Wheat' },
    { value: 'rice', icon: '🍚', sd: 'سارِيون', en: 'Rice' },
    { value: 'cotton', icon: '☁️', sd: 'ڪپهه', en: 'Cotton' },
    { value: 'sugarcane', icon: '🎋', sd: 'ڪمند', en: 'Sugarcane' },
    { value: 'vegetable', icon: '🥬', sd: 'ڀاڄي', en: 'Vegetables' },
    { value: 'other', icon: '📦', sd: 'ٻيو', en: 'Other' },
  ],
};
