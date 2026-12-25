import type { FarmSummary, LedgerEntry } from '../types/farm';

const SENSITIVE_KEY_REGEX = /(pin|hash|salt|token|secret|password)/i;

/**
 * Recursively strips any object properties that might contain security credentials
 * (PINs, PIN hashes, salts, tokens, passwords, secrets).
 */
export function sanitizeWebhookPayload<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeWebhookPayload(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_REGEX.test(k)) {
        continue;
      }
      clean[k] = sanitizeWebhookPayload(v);
    }
    return clean as T;
  }
  return value;
}

export interface WebhookSendResult {
  ok: boolean;
  status?: number;
  message?: string;
  error?: string;
}

/**
 * Sends a JSON payload to the specified webhook URL.
 * Uses the server proxy /api/send-webhook when available to bypass browser CORS,
 * with direct client-side fetch fallback.
 */
export async function sendJsonToWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>,
): Promise<WebhookSendResult> {
  const cleanUrl = (webhookUrl || '').trim();
  if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
    return {
      ok: false,
      error: 'Invalid webhook URL. Must start with http:// or https://',
    };
  }

  const sanitized = sanitizeWebhookPayload(payload);

  // 1. Try sending via backend proxy to prevent browser CORS blocks
  try {
    const proxyRes = await fetch('/api/send-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        webhookUrl: cleanUrl,
        payload: sanitized,
      }),
    });

    if (proxyRes.ok) {
      const data = await proxyRes.json().catch(() => ({}));
      return {
        ok: true,
        status: proxyRes.status,
        message: data.message || 'Webhook delivered successfully.',
      };
    }

    // If proxy returned a 502 with error details, parse it
    if (proxyRes.status === 502 || proxyRes.status === 400) {
      const errData = await proxyRes.json().catch(() => ({}));
      const errMsg = errData.error || `Proxy error: HTTP ${proxyRes.status}`;
      // Also try direct fetch in case proxy failed due to network isolation
      console.warn('Backend proxy reported webhook error, attempting direct fetch fallback:', errMsg);
    }
  } catch {
    // Backend proxy not reachable (e.g. static/standalone client), continue to direct fetch
  }

  // 2. Fallback: Direct client-side fetch
  try {
    const directRes = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sanitized),
    });

    if (!directRes.ok) {
      const errText = await directRes.text().catch(() => '');
      return {
        ok: false,
        status: directRes.status,
        error: `Server responded with HTTP ${directRes.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`,
      };
    }

    return {
      ok: true,
      status: directRes.status,
      message: 'Webhook delivered directly.',
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      error: `Failed to deliver webhook: ${msg}`,
    };
  }
}

export interface EntryWebhookParams {
  webhookUrl?: string;
  action: 'add' | 'edit' | 'delete';
  entry: LedgerEntry;
  farmName: string;
  enteredBy: string;
}

/**
 * Fires an entry change webhook event. NEVER throws; failures are silently logged.
 */
export async function triggerEntryWebhook(params: EntryWebhookParams): Promise<void> {
  const { webhookUrl, action, entry, farmName, enteredBy } = params;
  if (!webhookUrl || !webhookUrl.trim()) return;

  const now = new Date();
  const sanitizedEntry = sanitizeWebhookPayload({
    id: entry.id,
    farmId: entry.farmId,
    category: entry.category,
    subCategory: entry.subCategory,
    amount: entry.amount,
    livestockCount: entry.livestockCount,
    shepherdName: entry.shepherdName,
    title: entry.title,
    note: entry.note,
    receiptBase64: entry.receiptBase64,
    entryDateMillis: entry.entryDateMillis,
    createdAtMillis: entry.createdAtMillis,
    updatedAtMillis: entry.updatedAtMillis,
    approvalStatus: entry.approvalStatus,
    adminNote: entry.adminNote,
    userReply: entry.userReply,
    paymentMethod: entry.paymentMethod,
    createdByName: entry.createdByName,
    createdByUid: entry.createdByUid,
  });

  const payload: Record<string, unknown> = {
    action,
    entryId: entry.id,
    farmName,
    farm_name: farmName,
    enteredBy,
    entered_by: enteredBy,
    timestamp: now.toISOString(),
    timestampMillis: now.getTime(),
    entry: sanitizedEntry,
    ...sanitizedEntry,
  };

  try {
    await sendJsonToWebhook(webhookUrl, payload);
  } catch (err) {
    console.warn('Entry webhook dispatch failed:', err);
  }
}

export interface AllDataWebhookParams {
  webhookUrl: string;
  farmName: string;
  farmId: string;
  enteredBy: string;
  entries: LedgerEntry[];
  summary: FarmSummary;
}

/**
 * Sends all current entries and dashboard totals to the webhook URL.
 * Returns the result so the caller can display success or error feedback.
 */
export async function triggerAllDataWebhook(
  params: AllDataWebhookParams,
): Promise<WebhookSendResult> {
  const { webhookUrl, farmName, farmId, enteredBy, entries, summary } = params;
  if (!webhookUrl || !webhookUrl.trim()) {
    return {
      ok: false,
      error: 'Webhook URL is not configured.',
    };
  }

  const now = new Date();
  const dashboardTotals = {
    fromOwner: summary.ownerFundsReceived,
    totalSpent: summary.totalOutflows,
    sales: summary.livestockSalesRevenue,
    cashInHand: summary.remainingCashBalance,
    credit: summary.otherPayablesBalance,
  };

  const sanitizedEntries = entries.map((entry) =>
    sanitizeWebhookPayload({
      id: entry.id,
      farmId: entry.farmId,
      category: entry.category,
      subCategory: entry.subCategory,
      amount: entry.amount,
      livestockCount: entry.livestockCount,
      shepherdName: entry.shepherdName,
      title: entry.title,
      note: entry.note,
      receiptBase64: entry.receiptBase64,
      entryDateMillis: entry.entryDateMillis,
      createdAtMillis: entry.createdAtMillis,
      updatedAtMillis: entry.updatedAtMillis,
      approvalStatus: entry.approvalStatus,
      adminNote: entry.adminNote,
      userReply: entry.userReply,
      paymentMethod: entry.paymentMethod,
      createdByName: entry.createdByName,
    }),
  );

  const payload: Record<string, unknown> = {
    action: 'all_data',
    farmName,
    farm_name: farmName,
    farmId,
    enteredBy,
    entered_by: enteredBy,
    timestamp: now.toISOString(),
    timestampMillis: now.getTime(),
    dashboardTotals,
    totals: dashboardTotals,
    entriesCount: sanitizedEntries.length,
    entries: sanitizedEntries,
  };

  return sendJsonToWebhook(webhookUrl, payload);
}
