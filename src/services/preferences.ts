import { AppLanguage, UserPreferences } from '../types/farm';

const PREFS_STORAGE_KEY = 'flockledger_prefs_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  language: AppLanguage.SINDHI,
  isDarkTheme: false,
  selectedFarmId: 'farm_default',
  adminPinHash: '',
  caretakerPinHash: '',
  pinSalt: '',
  userPinLoginCount: 0,
  userPinChangedByUser: false,
  boundAdminEmail: '',
  googleSheetWebhookUrl: '',
  siaEndpointUrl: '',
  siaBucket: 'flockledger',
  siaAuthToken: '',
  approvedEntriesSinceBackup: 0,
  lastBackupStatus: '',
  feedMonthlyBudget: 0,
  medVetMonthlyBudget: 0,
  budgetAlertThresholdPercent: 80,
  updateSourceUrl: 'alambaba/flockledger-1',
  offlineContinueEnabled: false,
  dashboardHeroImage: null,
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const rawUpdateUrl =
      typeof parsed.updateSourceUrl === 'string' ? parsed.updateSourceUrl.trim() : '';
    const normalizedUpdateUrl =
      !rawUpdateUrl ||
      rawUpdateUrl.toLowerCase() === 'alambaba/flockledger' ||
      rawUpdateUrl.toLowerCase() === 'https://github.com/alambaba/flockledger'
        ? 'alambaba/flockledger-1'
        : rawUpdateUrl;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      updateSourceUrl: normalizedUpdateUrl,
      language:
        parsed.language === AppLanguage.ENGLISH ? AppLanguage.ENGLISH : AppLanguage.SINDHI,
      budgetAlertThresholdPercent:
        typeof parsed.budgetAlertThresholdPercent === 'number' &&
        parsed.budgetAlertThresholdPercent > 0
          ? parsed.budgetAlertThresholdPercent
          : 80,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed to save preferences:', err);
  }
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${pin.trim()}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPin(
  candidatePin: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  if (!expectedHash) return false;
  const computed = await hashPin(candidatePin, salt);
  return computed === expectedHash;
}
