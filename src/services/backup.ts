import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  AnimalRecord,
  ApprovalStatus,
  AvailableAppUpdate,
  BackupExecutionResult,
  Farm,
  FarmSummary,
  LedgerEntry,
  PaymentMethod,
  ShepherdProfile,
  UserPreferences,
} from '../types/farm';
import {
  makeCleanId,
  parseApprovalStatus,
  parseEntryCategory,
  parsePaymentMethod,
} from '../utils/farmCalculations';
import { buildXlsxBlob, XlsxCellValue } from '../utils/xlsxExport';

const LEGACY_SNAPSHOTS_KEY = 'flockledger_backup_snapshots_v1';
const DAILY_SNAPSHOTS_KEY = 'flockledger_daily_snapshots_v1';

export interface SavedBackupSnapshot {
  id: string;
  timestamp: number;
  dateKey: string;
  farmName: string;
  entryCount: number;
  json: string;
  isLegacy: boolean;
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `const SPREADSHEET_ID = "1lG8pY2FmgXDw4TOUyegGF2wy8-2yiJ6ZgmCHP90GgKg";
const SHEET_NAME = "FlockLedger";
const SCRIPT_VERSION = 5;

function doGet() {
  return ContentService
    .createTextOutput("FlockLedger Google Sheets Backup v" + SCRIPT_VERSION + " is working!")
    .setMimeType(ContentService.MimeType.TEXT);
}

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu("FlockLedger")
      .addItem("Clean Duplicate & Extra Rows", "cleanDuplicateRowsNow")
      .addToUi();
  } catch (err) {}
}

function formatSheetDate_(val, dateOnly) {
  var tz = Session.getScriptTimeZone() || "Asia/Karachi";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, dateOnly ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm:ss");
  }
  var s = String(val || "").trim();
  if (!s) return "";
  if (dateOnly) {
    var isoMatch = /^(\\d{4}-\\d{2}-\\d{2})/.exec(s);
    if (isoMatch) return isoMatch[1];
    var parsed = new Date(s);
    if (!isNaN(parsed.getTime())) {
      return Utilities.formatDate(parsed, tz, "yyyy-MM-dd");
    }
  }
  return s;
}

function buildNormalizedSig_(row) {
  return [
    formatSheetDate_(row[4], true),
    String(row[5] || "").trim().toUpperCase(),
    String(row[6] || "").trim().toUpperCase(),
    String(row[7] || "").trim(),
    Number(row[8] || 0),
    Number(row[9] || 0),
    String(row[10] || "").trim(),
    String(row[11] || "").trim()
  ].join("|");
}

function isValidEntryId_(rowId, firstCell) {
  if (firstCell instanceof Date) return false;
  if (!rowId || rowId === "Entry ID") return false;
  if (/^\\d{4}-\\d{2}-\\d{2}/.test(rowId)) return false;
  return true;
}

function trimBlankRows_(sheet, usedDataRows) {
  var targetMaxRows = Math.max(usedDataRows + 5, 25);
  var currentMax = sheet.getMaxRows();
  if (currentMax > targetMaxRows) {
    try {
      sheet.deleteRows(targetMaxRows + 1, currentMax - targetMaxRows);
    } catch (err) {}
  }
}

function cleanDuplicateRowsNow() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.getActiveSheet();
  if (!sheet || sheet.getLastRow() <= 1) return;
  var lastRow = sheet.getLastRow();
  var headersLen = 16;
  var rows = sheet.getRange(2, 1, lastRow - 1, headersLen).getValues();
  var seenIds = {};
  var seenSigs = {};
  var cleaned = [];

  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var eid = String(row[0] || "").trim();
    var farmId = String(row[2] || "").trim();
    var approval = String(row[15] || "").trim().toUpperCase();
    if (!isValidEntryId_(eid, row[0]) || !farmId) continue;
    if (approval !== "APPROVED") continue;
    var sig = farmId + "::" + buildNormalizedSig_(row);
    if (seenIds[eid] || seenSigs[sig]) continue;
    seenIds[eid] = true;
    seenSigs[sig] = true;
    row[4] = formatSheetDate_(row[4], false);
    row[1] = formatSheetDate_(row[1], false);
    cleaned.push(row);
  }

  cleaned.sort(function(a, b) {
    return formatSheetDate_(b[4], false).localeCompare(formatSheetDate_(a[4], false));
  });

  sheet.getRange(2, 1, lastRow - 1, Math.max(headersLen, sheet.getLastColumn())).clearContent();
  if (cleaned.length > 0) {
    sheet.getRange(2, 1, cleaned.length, headersLen).setValues(cleaned);
  }
  trimBlankRows_(sheet, cleaned.length);
  SpreadsheetApp.flush();
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);

    if (!data || !Array.isArray(data.entries)) {
      throw new Error("Invalid backup data: entries array missing.");
    }

    const appName = String(data.app || "").trim();
    const sourceRole = String(data.sourceRole || "").trim().toUpperCase();
    if (appName !== "FlockLedger" || sourceRole !== "ADMIN") {
      return ContentService
        .createTextOutput(JSON.stringify({
          status: "ignored",
          scriptVersion: SCRIPT_VERSION,
          rowsSaved: 0,
          action: data.action || "SYNC",
          message: "Ignored: Google Sheet only accepts Admin-side FlockLedger backups."
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }

    const headers = [
      "Entry ID",
      "Backup Date",
      "Farm ID",
      "Farm Name",
      "Date",
      "Category",
      "SubCategory",
      "Title",
      "Amount (PKR)",
      "Sheep Count",
      "Shepherd",
      "Note",
      "Payment Method",
      "Logged By",
      "Has Receipt",
      "Approval Status"
    ];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.setFrozenRows(1);
    } else {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }

    const action = String(data.action || "SYNC").trim().toUpperCase();
    const farmId = String(data.farmId || "").trim();
    const farmName = String(data.farmName || "").trim();
    const deletedId = data.deletedEntryId ? String(data.deletedEntryId).trim() : "";

    const seenIncomingIds = {};
    const seenIncomingSigs = {};
    const incomingRows = [];
    const incomingIdMap = {};
    const incomingSigMap = {};

    for (var i = 0; i < data.entries.length; i++) {
      var entry = data.entries[i] || {};
      var approvalStatus = String(entry.approvalStatus || "").trim().toUpperCase();
      if (approvalStatus !== "APPROVED") continue;
      var eid = String(entry.id || "").trim();
      if (!isValidEntryId_(eid, eid)) continue;
      if (seenIncomingIds[eid]) continue;

      var rowArr = [
        eid,
        data.backupDate || "",
        farmId,
        farmName,
        entry.date || "",
        entry.category || "",
        entry.subCategory || "",
        entry.title || "",
        Number(entry.amount || 0),
        Number(entry.livestockCount || 0),
        entry.shepherdName || "",
        entry.note || "",
        entry.paymentMethod || "CASH",
        entry.loggedBy || "",
        entry.hasReceipt ? "YES" : "NO",
        "APPROVED"
      ];

      var farmSig = (farmId || farmName) + "::" + buildNormalizedSig_(rowArr);
      if (seenIncomingSigs[farmSig]) continue;

      seenIncomingIds[eid] = true;
      seenIncomingSigs[farmSig] = true;
      incomingIdMap[eid] = true;
      incomingSigMap[farmSig] = true;
      incomingRows.push(rowArr);
    }

    const lastRow = sheet.getLastRow();
    const lastCol = Math.max(headers.length, sheet.getLastColumn());
    const preservedOtherRows = [];
    const seenPreservedIds = {};
    const seenPreservedSigs = {};

    if (lastRow > 1) {
      const existingRows = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
      for (var r = 0; r < existingRows.length; r++) {
        var row = existingRows[r];
        var rowId = String(row[0] || "").trim();
        var rowFarmId = String(row[2] || "").trim();
        var rowFarmName = String(row[3] || "").trim();
        var rowApproval = String(row[15] || "").trim().toUpperCase();

        if (!isValidEntryId_(rowId, row[0])) continue;
        if (!rowFarmId) continue;
        if (rowApproval !== "APPROVED") continue;
        if (incomingIdMap[rowId]) continue;

        var existingFarmSig = (rowFarmId || rowFarmName) + "::" + buildNormalizedSig_(row);
        if (incomingSigMap[existingFarmSig]) continue;
        if (seenPreservedIds[rowId] || seenPreservedSigs[existingFarmSig]) continue;

        seenPreservedIds[rowId] = true;
        seenPreservedSigs[existingFarmSig] = true;
        row[1] = formatSheetDate_(row[1], false);
        row[4] = formatSheetDate_(row[4], false);
        preservedOtherRows.push(row);
      }
      sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
    }

    const finalRows = preservedOtherRows.concat(incomingRows);

    finalRows.sort(function(a, b) {
      return formatSheetDate_(b[4], false).localeCompare(formatSheetDate_(a[4], false));
    });

    if (finalRows.length > 0) {
      sheet.getRange(2, 1, finalRows.length, headers.length).setValues(finalRows);
    }

    trimBlankRows_(sheet, finalRows.length);
    SpreadsheetApp.flush();

    return ContentService
      .createTextOutput(JSON.stringify({
        status: "ok",
        scriptVersion: SCRIPT_VERSION,
        rowsSaved: incomingRows.length,
        totalRowsInSheet: finalRows.length,
        action: action,
        message: "FlockLedger backup synced cleanly (v" + SCRIPT_VERSION + ")"
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        status: "error",
        scriptVersion: SCRIPT_VERSION,
        message: error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}`;

function formatTimestampIso(millis: number): string {
  const d = new Date(millis);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getLocalDateKey(millis: number): string {
  return formatTimestampIso(millis).slice(0, 10);
}

function summarizeSnapshotPayload(rawJson: string): { farmName: string; entryCount: number } {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const farms = Array.isArray(parsed.farms) ? (parsed.farms as Record<string, unknown>[]) : [];
    const farmName =
      typeof parsed.farmName === 'string' && parsed.farmName.trim()
        ? parsed.farmName.trim()
        : typeof farms[0]?.name === 'string' && farms[0].name.trim()
          ? farms[0].name.trim()
          : 'Farm';
    const entryCount = Array.isArray(parsed.entries)
      ? parsed.entries.length
      : Number(parsed.entryCount ?? 0) || 0;
    return { farmName, entryCount };
  } catch {
    return { farmName: 'Farm', entryCount: 0 };
  }
}

export function listSavedSnapshots(): SavedBackupSnapshot[] {
  const results: SavedBackupSnapshot[] = [];
  const seenIds = new Set<string>();

  const readBucket = (key: string, isLegacy: boolean) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const arr = JSON.parse(raw) as { id?: string; timestamp?: number; json?: string }[];
      if (!Array.isArray(arr)) return;
      for (const item of arr) {
        if (!item || typeof item.json !== 'string' || typeof item.timestamp !== 'number') continue;
        const id = typeof item.id === 'string' && item.id ? item.id : `snap_${item.timestamp}`;
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        const { farmName, entryCount } = summarizeSnapshotPayload(item.json);
        results.push({
          id,
          timestamp: item.timestamp,
          dateKey: getLocalDateKey(item.timestamp),
          farmName,
          entryCount,
          json: item.json,
          isLegacy,
        });
      }
    } catch {
      // ignore corrupted snapshot storage
    }
  };

  readBucket(DAILY_SNAPSHOTS_KEY, false);
  readBucket(LEGACY_SNAPSHOTS_KEY, true);
  return results.sort((a, b) => b.timestamp - a.timestamp);
}

export function getSnapshotCount(): number {
  return listSavedSnapshots().length;
}

export function saveDailySnapshot(
  farms: Farm[],
  entries: LedgerEntry[],
  animals: AnimalRecord[] = [],
  timestampMillis = Date.now(),
  shepherds: ShepherdProfile[] = [],
): boolean {
  const dateKey = getLocalDateKey(timestampMillis);
  const compactEntries = entries.map((e) =>
    e.receiptBase64 || e.biometricPhotoBase64
      ? { ...e, receiptBase64: null, biometricPhotoBase64: null }
      : e,
  );
  const compactAnimals = animals.map((a) => (a.photoBase64 ? { ...a, photoBase64: null } : a));
  const json = buildFullSafetyBackupJson(
    farms,
    compactEntries,
    compactAnimals,
    timestampMillis,
    shepherds,
  );
  try {
    const raw = localStorage.getItem(DAILY_SNAPSHOTS_KEY);
    const list: { id: string; dateKey?: string; timestamp: number; json: string }[] = raw
      ? JSON.parse(raw)
      : [];
    const filtered = Array.isArray(list)
      ? list.filter((item) => (item.dateKey || getLocalDateKey(item.timestamp)) !== dateKey)
      : [];
    const next = [{ id: `daily_${dateKey}`, dateKey, timestamp: timestampMillis, json }, ...filtered]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 14);
    localStorage.setItem(DAILY_SNAPSHOTS_KEY, JSON.stringify(next));
    return true;
  } catch {
    // If storage is tight, retry keeping only the latest 3 daily snapshots
    try {
      localStorage.setItem(
        DAILY_SNAPSHOTS_KEY,
        JSON.stringify([{ id: `daily_${dateKey}`, dateKey, timestamp: timestampMillis, json }]),
      );
      return true;
    } catch {
      return false;
    }
  }
}

function saveLocalSnapshot(farmId: string, timestamp: number, json: string): boolean {
  try {
    const dateKey = getLocalDateKey(timestamp);
    const raw = localStorage.getItem(DAILY_SNAPSHOTS_KEY);
    const list: { id: string; dateKey?: string; timestamp: number; json: string }[] = raw
      ? JSON.parse(raw)
      : [];
    const filtered = Array.isArray(list)
      ? list.filter((item) => (item.dateKey || getLocalDateKey(item.timestamp)) !== dateKey)
      : [];
    const next = [
      { id: `${farmId.slice(0, 10)}_${dateKey}`, dateKey, timestamp, json },
      ...filtered,
    ]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 14);
    localStorage.setItem(DAILY_SNAPSHOTS_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export interface BackupSyncMeta {
  action?: 'SYNC' | 'UPSERT' | 'DELETE';
  deletedEntryId?: string;
  updatedEntryId?: string;
  sourceRole?: 'ADMIN' | 'USER';
  skipGoogleSheet?: boolean;
}

export function buildBackupJson(
  farm: Farm,
  entries: LedgerEntry[],
  summary: FarmSummary,
  timestampMillis: number,
  syncMeta?: BackupSyncMeta,
): Record<string, unknown> {
  const byId = new Map(
    entries
      .filter((e) => e.approvalStatus === ApprovalStatus.APPROVED)
      .map((e) => [e.id, e]),
  );
  const bySignature = new Map<string, LedgerEntry>();
  for (const e of byId.values()) {
    const sig = [
      formatTimestampIso(e.entryDateMillis).slice(0, 10),
      String(e.category || '').trim().toUpperCase(),
      String(e.subCategory || '').trim().toUpperCase(),
      String(e.title || '').trim(),
      Number(e.amount || 0),
      Number(e.livestockCount || 0),
      String(e.shepherdName || '').trim(),
      String(e.note || '').trim(),
    ].join('|');
    const prev = bySignature.get(sig);
    if (!prev) {
      bySignature.set(sig, e);
    } else {
      const prevIsAdmin = prev.createdByName.trim().toLowerCase() === 'admin';
      const currIsAdmin = e.createdByName.trim().toLowerCase() === 'admin';
      if ((!prevIsAdmin && currIsAdmin) || (prevIsAdmin === currIsAdmin && e.updatedAtMillis > prev.updatedAtMillis)) {
        bySignature.set(sig, e);
      }
    }
  }
  const uniqueEntries = Array.from(bySignature.values());
  return {
    app: 'FlockLedger',
    action: syncMeta?.action ?? 'SYNC',
    sourceRole: syncMeta?.sourceRole ?? 'ADMIN',
    ...(syncMeta?.deletedEntryId ? { deletedEntryId: syncMeta.deletedEntryId } : {}),
    ...(syncMeta?.updatedEntryId ? { updatedEntryId: syncMeta.updatedEntryId } : {}),
    farmId: farm.id,
    farmName: farm.name,
    backupTimestamp: timestampMillis,
    backupDate: formatTimestampIso(timestampMillis),
    entryCount: uniqueEntries.length,
    summary: {
      ownerFundsReceived: summary.ownerFundsReceived,
      totalOutflows: summary.totalOutflows,
      livestockSalesRevenue: summary.livestockSalesRevenue,
      remainingCashBalance: summary.remainingCashBalance,
      generalExpenses: summary.generalExpenses,
      medicineVetExpenses: summary.medicineVetExpenses,
      livestockBuyCost: summary.livestockBuyCost,
      shepherdAdvancesTotal: summary.shepherdAdvancesTotal,
      shepherdSalariesTotal: summary.shepherdSalariesTotal,
      livestockBoughtCount: summary.livestockBoughtCount,
      livestockSoldCount: summary.livestockSoldCount,
      currentFlockCount: summary.currentFlockCount,
    },
    entries: uniqueEntries.map((entry) => ({
      id: entry.id,
      date: formatTimestampIso(entry.entryDateMillis),
      category: entry.category,
      subCategory: entry.subCategory,
      title: entry.title,
      amount: entry.amount,
      livestockCount: entry.livestockCount,
      shepherdName: entry.shepherdName,
      note: entry.note,
      paymentMethod: entry.paymentMethod,
      loggedBy: entry.createdByName,
      hasReceipt: Boolean(entry.receiptBase64),
      biometricVerified: Boolean(entry.biometricMethod && entry.biometricMethod !== 'NONE'),
      biometricProofNote: entry.biometricProofNote ?? '',
      approvalStatus: entry.approvalStatus,
    })),
  };
}

export function isSpreadsheetDocumentUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim().toLowerCase();
  return clean.includes('docs.google.com/spreadsheets');
}

export function isValidAppsScriptWebAppUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim();
  if (!clean) return false;
  try {
    const u = new URL(clean);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (isSpreadsheetDocumentUrl(clean)) return false;
    if (u.hostname.includes('script.google.com')) {
      return u.pathname.includes('/macros/') && u.pathname.endsWith('/exec');
    }
    return true;
  } catch {
    return false;
  }
}

export async function performBackup(
  farm: Farm,
  entries: LedgerEntry[],
  summary: FarmSummary,
  prefs: UserPreferences,
  syncMeta?: BackupSyncMeta,
): Promise<BackupExecutionResult> {
  const now = Date.now();
  const payload = buildBackupJson(farm, entries, summary, now, syncMeta);
  const jsonString = JSON.stringify(payload, null, 2);

  const localFileSaved = saveLocalSnapshot(farm.id, now, jsonString);

  let googleSheetStatus = 'Not configured (Saved locally)';

  const webhookUrl = prefs.googleSheetWebhookUrl.trim();
  const isAdminSource = syncMeta?.sourceRole === 'ADMIN';
  const payloadEntries = Array.isArray(payload.entries) ? payload.entries : [];
  const actionType = syncMeta?.action ?? 'SYNC';
  const hasSheetPayloadWork =
    actionType === 'DELETE'
      ? Boolean(syncMeta?.deletedEntryId)
      : actionType === 'UPSERT'
        ? payloadEntries.length > 0
        : true;

  if (syncMeta?.skipGoogleSheet) {
    googleSheetStatus = 'Local/Sia snapshot saved';
  } else if (webhookUrl && !isAdminSource) {
    googleSheetStatus = 'Skipped (Admin only)';
  } else if (webhookUrl && !hasSheetPayloadWork) {
    googleSheetStatus = 'Skipped (Approved entries only)';
  } else if (webhookUrl) {
    if (isSpreadsheetDocumentUrl(webhookUrl)) {
      googleSheetStatus = 'Error: Paste Webhook / Apps Script URL, not Sheet URL';
    } else if (!/^https?:\/\//i.test(webhookUrl)) {
      googleSheetStatus = 'Error: Invalid Webhook URL';
    } else {
      const isAppsScript = webhookUrl.toLowerCase().includes('script.google.com');
      try {
        const resp = await fetch(webhookUrl, {
          method: 'POST',
          redirect: 'follow',
          credentials: 'omit',
          headers: {
            'Content-Type': isAppsScript ? 'text/plain;charset=utf-8' : 'application/json',
          },
          body: jsonString,
        });

        const rawText = await resp.text();
        const trimmed = rawText.trim();
        if (trimmed.startsWith('<')) {
          googleSheetStatus = 'Error: Apps Script access must be set to "Anyone"';
        } else {
          try {
            const parsed = JSON.parse(trimmed) as {
              status?: string;
              rowsSaved?: number;
              totalRowsInSheet?: number;
              scriptVersion?: number;
              message?: string;
            };
            if (parsed.status === 'ok') {
              if (isAppsScript && Number(parsed.scriptVersion || 0) < 4) {
                googleSheetStatus =
                  'Warning: Old Apps Script deployed — Copy new script & Deploy > New version';
              } else {
                const totalPart =
                  typeof parsed.totalRowsInSheet === 'number'
                    ? `, ${parsed.totalRowsInSheet} total`
                    : '';
                googleSheetStatus = `Synced (${parsed.rowsSaved ?? payloadEntries.length} rows${totalPart})`;
              }
            } else if (parsed.status === 'ignored') {
              googleSheetStatus = parsed.message || 'Skipped (Admin only)';
            } else if (parsed.status === 'error') {
              googleSheetStatus = `Error: ${parsed.message || 'Apps Script rejected payload'}`;
            } else {
              googleSheetStatus = resp.ok ? `Synced (${resp.status})` : `Error: HTTP ${resp.status}`;
            }
          } catch {
            googleSheetStatus = resp.ok ? `Synced (${resp.status})` : `Error: HTTP ${resp.status}`;
          }
        }
      } catch (err) {
        if (!isAppsScript) {
          try {
            const fallbackResp = await fetch(webhookUrl, {
              method: 'POST',
              mode: 'no-cors',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: jsonString,
            });
            googleSheetStatus =
              fallbackResp.type === 'opaque'
                ? 'Request sent (Verify endpoint)'
                : fallbackResp.ok
                  ? `Synced (${fallbackResp.status})`
                  : `Error: HTTP ${fallbackResp.status}`;
          } catch (fallbackErr) {
            googleSheetStatus = `Error: ${
              fallbackErr instanceof Error ? fallbackErr.message : 'Network failed'
            }`;
          }
        } else {
          googleSheetStatus = `Error: ${
            err instanceof Error
              ? `${err.message} (Check Apps Script "Anyone" permission & /exec URL)`
              : 'Network failed'
          }`;
        }
      }
    }
  }

  let siaStorageStatus = '';
  if (prefs.siaEndpointUrl.trim()) {
    try {
      const cleanBase = prefs.siaEndpointUrl.trim().replace(/\/+$/, '');
      const objectKey = `flock_${farm.id.slice(0, 12)}_${now}.json`;
      const bucket = prefs.siaBucket.trim() || 'flockledger';
      const targetUrl = cleanBase.includes('/api/worker/objects')
        ? `${cleanBase}/${objectKey}?bucket=${encodeURIComponent(bucket)}`
        : `${cleanBase}/${bucket}/${objectKey}`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const token = prefs.siaAuthToken.trim();
      if (token) {
        headers.Authorization =
          /^bearer\s+/i.test(token) || /^basic\s+/i.test(token)
            ? token
            : `Basic ${btoa(`:${token}`)}`;
      }
      const resp = await fetch(targetUrl, {
        method: 'PUT',
        headers,
        body: jsonString,
      });
      siaStorageStatus = resp.ok ? `Synced (${resp.status})` : `HTTP ${resp.status}`;
    } catch (err) {
      siaStorageStatus = `Error: ${err instanceof Error ? err.message : 'Network failed'}`;
    }
  }

  const timeText = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(now));

  const parts = [`${timeText}`, `Daily Backup: ${localFileSaved ? 'OK' : 'Fail'}`];
  if (webhookUrl) {
    parts.push(`Sheet: ${googleSheetStatus}`);
  }
  if (siaStorageStatus) {
    parts.push(`Sia: ${siaStorageStatus}`);
  }

  return {
    timestampMillis: now,
    localFileSaved,
    googleSheetStatus,
    siaStorageStatus,
    overallSummary: parts.join(' · '),
  };
}

async function shareNativeFile(filename: string, blob: Blob): Promise<void> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, '_');
  const written = await Filesystem.writeFile({
    path: safeName,
    data: dataUrl.slice(dataUrl.indexOf(',') + 1),
    directory: Directory.Cache,
  });
  await Share.share({ title: safeName, url: written.uri, dialogTitle: safeName });
}

export function triggerDownload(
  filename: string,
  content: string | Blob,
  mimeType: string,
): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  // The Android WebView ignores <a download>, so the app shares the file instead.
  if (Capacitor.isNativePlatform()) {
    shareNativeFile(filename, blob).catch((error) => console.warn('Export failed', error));
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCsvFile(
  farm: Farm,
  entries: LedgerEntry[],
  filenameOverride?: string,
): void {
  const headers: XlsxCellValue[] = [
    'ID',
    'Date',
    'Category',
    'Sub_Category',
    'Title',
    'Amount_PKR',
    'Sheep_Count',
    'Shepherd',
    'Note',
    'Payment_Method',
    'Logged_By',
    'Has_Receipt',
    'Approval_Status',
  ];
  const rows: XlsxCellValue[][] = entries.map((e) => [
    e.id,
    formatTimestampIso(e.entryDateMillis).slice(0, 16),
    e.category,
    e.subCategory,
    e.title,
    Number(e.amount || 0),
    Number(e.livestockCount || 0),
    e.shepherdName,
    e.note,
    e.paymentMethod,
    e.createdByName,
    e.receiptBase64 ? 'YES' : 'NO',
    e.approvalStatus,
  ]);
  const blob = buildXlsxBlob(farm.name || 'FlockLedger', [headers, ...rows]);
  triggerDownload(
    filenameOverride || `flockledger-1_${farm.id.slice(0, 12)}.xlsx`,
    blob,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

export function buildFullSafetyBackupJson(
  farms: Farm[],
  entries: LedgerEntry[],
  animals: AnimalRecord[] = [],
  timestampMillis = Date.now(),
  shepherds: ShepherdProfile[] = [],
): string {
  return JSON.stringify(
    {
      app: 'FlockLedger',
      backupFormatVersion: 4,
      backupTimestamp: timestampMillis,
      backupDate: formatTimestampIso(timestampMillis),
      farmCount: farms.length,
      entryCount: entries.length,
      animalCount: animals.length,
      shepherdCount: shepherds.length,
      farms: farms.map((f) => ({
        id: f.id,
        ownerId: f.ownerId,
        name: f.name,
        shepherds: f.shepherds,
        initialFlockCount: f.initialFlockCount,
        adminEmail: f.adminEmail,
        caretakerEmails: f.caretakerEmails,
        ...(f.feedMonthlyBudget !== undefined ? { feedMonthlyBudget: f.feedMonthlyBudget } : {}),
        ...(f.medVetMonthlyBudget !== undefined
          ? { medVetMonthlyBudget: f.medVetMonthlyBudget }
          : {}),
        ...(f.budgetAlertThresholdPercent !== undefined
          ? { budgetAlertThresholdPercent: f.budgetAlertThresholdPercent }
          : {}),
        createdAtMillis: f.createdAtMillis,
        updatedAtMillis: f.updatedAtMillis,
      })),
      entries: entries.map((e) => ({
        id: e.id,
        farmId: e.farmId,
        createdByUid: e.createdByUid,
        createdByName: e.createdByName,
        category: e.category,
        subCategory: e.subCategory,
        amount: e.amount,
        livestockCount: e.livestockCount,
        shepherdName: e.shepherdName,
        title: e.title,
        note: e.note,
        ...(e.receiptBase64 ? { receiptBase64: e.receiptBase64 } : {}),
        entryDateMillis: e.entryDateMillis,
        createdAtMillis: e.createdAtMillis,
        updatedAtMillis: e.updatedAtMillis,
        approvalStatus: e.approvalStatus,
        adminNote: e.adminNote,
        userReply: e.userReply,
        allowedEmails: e.allowedEmails,
        paymentMethod: e.paymentMethod,
        ...(e.biometricMethod && e.biometricMethod !== 'NONE'
          ? {
              biometricMethod: e.biometricMethod,
              biometricVerifiedAtMillis: e.biometricVerifiedAtMillis ?? 0,
              biometricProofNote: e.biometricProofNote ?? '',
            }
          : {}),
        ...(e.biometricPhotoBase64 ? { biometricPhotoBase64: e.biometricPhotoBase64 } : {}),
      })),
      animals: animals.map((a) => ({
        id: a.id,
        farmId: a.farmId,
        tagNumber: a.tagNumber,
        name: a.name,
        sex: a.sex,
        stage: a.stage,
        origin: a.origin,
        status: a.status,
        count: a.count,
        soldCount: a.soldCount,
        deadCount: a.deadCount,
        motherTag: a.motherTag,
        breedOrColor: a.breedOrColor,
        purchasePrice: a.purchasePrice,
        salePrice: a.salePrice,
        eventDateMillis: a.eventDateMillis,
        statusDateMillis: a.statusDateMillis,
        promotedToAdultMillis: a.promotedToAdultMillis,
        ...(a.photoBase64 ? { photoBase64: a.photoBase64 } : {}),
        note: a.note,
        createdByName: a.createdByName,
        createdByUid: a.createdByUid,
        allowedEmails: a.allowedEmails,
        createdAtMillis: a.createdAtMillis,
        updatedAtMillis: a.updatedAtMillis,
      })),
      shepherds: shepherds.map((sh) => ({
        id: sh.id,
        farmId: sh.farmId,
        name: sh.name,
        cnic: sh.cnic,
        phoneNumber: sh.phoneNumber,
        fatherName: sh.fatherName ?? '',
        fixedSalary: sh.fixedSalary ?? 0,
        createdByUid: sh.createdByUid,
        allowedEmails: sh.allowedEmails,
        createdAtMillis: sh.createdAtMillis,
        updatedAtMillis: sh.updatedAtMillis,
      })),
    },
    null,
    2,
  );
}

export function downloadFullSafetyBackup(
  farms: Farm[],
  entries: LedgerEntry[],
  animals: AnimalRecord[] = [],
  filenameOverride?: string,
  shepherds: ShepherdProfile[] = [],
): void {
  const now = Date.now();
  const dateKey = getLocalDateKey(now);
  const json = buildFullSafetyBackupJson(farms, entries, animals, now, shepherds);
  triggerDownload(
    filenameOverride || `flockledger-1_Daily_Backup_${dateKey}.json`,
    json,
    'application/json;charset=utf-8;',
  );
}

function parseFlexibleDateMillis(rawMillis: unknown, rawDateStr: unknown, fallback: number): number {
  if (typeof rawMillis === 'number' && Number.isFinite(rawMillis) && rawMillis > 0) {
    return Math.round(rawMillis);
  }
  if (typeof rawDateStr === 'string' && rawDateStr.trim()) {
    const normalized = rawDateStr.trim().replace(' ', 'T');
    const parsed = Date.parse(normalized);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return fallback;
}

export function parseFullSafetyBackupJson(rawJson: string): {
  farms: Farm[];
  entries: LedgerEntry[];
  animals: AnimalRecord[];
  shepherds: ShepherdProfile[];
} {
  const root = JSON.parse(rawJson) as Record<string, unknown>;
  const now = Date.now();
  const snapshotTime = parseFlexibleDateMillis(root.backupTimestamp, root.backupDate, now);

  const farms: Farm[] = [];
  if (Array.isArray(root.farms)) {
    for (const item of root.farms) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const shepherds = Array.isArray(obj.shepherds)
        ? obj.shepherds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];
      const caretakerEmails = Array.isArray(obj.caretakerEmails)
        ? obj.caretakerEmails
            .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
            .map((e) => e.trim().toLowerCase())
        : [];
      farms.push({
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : 'farm_default',
        ownerId:
          typeof obj.ownerId === 'string' && obj.ownerId.trim()
            ? obj.ownerId.trim()
            : 'local_admin',
        name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'My Sheep Farm',
        shepherds,
        initialFlockCount: Number(obj.initialFlockCount ?? 0),
        adminEmail: typeof obj.adminEmail === 'string' ? obj.adminEmail.trim().toLowerCase() : '',
        caretakerEmails,
        ...(typeof obj.feedMonthlyBudget === 'number'
          ? { feedMonthlyBudget: obj.feedMonthlyBudget }
          : {}),
        ...(typeof obj.medVetMonthlyBudget === 'number'
          ? { medVetMonthlyBudget: obj.medVetMonthlyBudget }
          : {}),
        ...(typeof obj.budgetAlertThresholdPercent === 'number'
          ? { budgetAlertThresholdPercent: obj.budgetAlertThresholdPercent }
          : {}),
        createdAtMillis: Number(obj.createdAtMillis ?? snapshotTime),
        updatedAtMillis: Number(obj.updatedAtMillis ?? snapshotTime),
      });
    }
  } else {
    farms.push({
      id: typeof root.farmId === 'string' && root.farmId.trim() ? root.farmId.trim() : 'farm_default',
      ownerId: 'local_admin',
      name:
        typeof root.farmName === 'string' && root.farmName.trim()
          ? root.farmName.trim()
          : 'My Sheep Farm',
      shepherds: [],
      initialFlockCount: 0,
      adminEmail: '',
      caretakerEmails: [],
      createdAtMillis: snapshotTime,
      updatedAtMillis: snapshotTime,
    });
  }

  const defaultFarmId = farms[0]?.id ?? 'farm_default';
  const entries: LedgerEntry[] = [];
  if (Array.isArray(root.entries)) {
    for (const item of root.entries) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const cat = parseEntryCategory(typeof obj.category === 'string' ? obj.category : null);
      const amount = Number(obj.amount ?? 0);
      if (!Number.isFinite(amount) || amount < 0) continue;
      const livestockCount = Number(obj.livestockCount ?? 0);
      if (amount === 0 && cat !== 'LIVESTOCK_DEATH' && livestockCount <= 0) continue;
      const entryDateMillis = parseFlexibleDateMillis(
        obj.entryDateMillis,
        obj.date,
        snapshotTime,
      );
      const allowedEmails = Array.isArray(obj.allowedEmails)
        ? obj.allowedEmails
            .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
            .map((e) => e.trim().toLowerCase())
        : [];
      entries.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : makeCleanId('e_restored'),
        farmId:
          typeof obj.farmId === 'string' && obj.farmId.trim() ? obj.farmId.trim() : defaultFarmId,
        createdByUid: typeof obj.createdByUid === 'string' ? obj.createdByUid : '',
        createdByName: String(obj.createdByName ?? obj.loggedBy ?? 'Admin'),
        category: cat,
        subCategory: typeof obj.subCategory === 'string' ? obj.subCategory : '',
        amount,
        livestockCount: Number.isFinite(livestockCount) ? livestockCount : 0,
        shepherdName: typeof obj.shepherdName === 'string' ? obj.shepherdName : '',
        title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : 'Entry',
        note: typeof obj.note === 'string' ? obj.note : '',
        receiptBase64:
          typeof obj.receiptBase64 === 'string' && obj.receiptBase64.trim()
            ? obj.receiptBase64
            : null,
        entryDateMillis,
        createdAtMillis: Number(obj.createdAtMillis ?? entryDateMillis),
        updatedAtMillis: Number(obj.updatedAtMillis ?? snapshotTime),
        approvalStatus: parseApprovalStatus(
          typeof obj.approvalStatus === 'string' ? obj.approvalStatus : ApprovalStatus.APPROVED,
        ),
        adminNote: typeof obj.adminNote === 'string' ? obj.adminNote : '',
        userReply: typeof obj.userReply === 'string' ? obj.userReply : '',
        allowedEmails,
        paymentMethod: parsePaymentMethod(
          typeof obj.paymentMethod === 'string' ? obj.paymentMethod : PaymentMethod.CASH,
        ),
        biometricMethod:
          obj.biometricMethod === 'ANDROID_BIOMETRIC' ||
          obj.biometricMethod === 'WEBAUTHN_BIOMETRIC' ||
          obj.biometricMethod === 'CAMERA_FACE' ||
          obj.biometricMethod === 'THUMB_PHOTO'
            ? obj.biometricMethod
            : 'NONE',
        biometricVerifiedAtMillis: Number(obj.biometricVerifiedAtMillis ?? 0),
        biometricProofNote:
          typeof obj.biometricProofNote === 'string' ? obj.biometricProofNote : '',
        biometricPhotoBase64:
          typeof obj.biometricPhotoBase64 === 'string' && obj.biometricPhotoBase64.trim()
            ? obj.biometricPhotoBase64
            : null,
      });
    }
  }

  const animals: AnimalRecord[] = [];
  if (Array.isArray(root.animals)) {
    for (const item of root.animals) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const rawSex = obj.sex === 'MALE' ? 'MALE' : 'FEMALE';
      const rawStage = obj.stage === 'LAMB' ? 'LAMB' : 'ADULT';
      const rawOrigin =
        obj.origin === 'BOUGHT' || obj.origin === 'OPENING' ? obj.origin : 'BORN';
      const rawStatus =
        obj.status === 'SOLD' || obj.status === 'DEAD' ? obj.status : 'ACTIVE';
      const allowedEmails = Array.isArray(obj.allowedEmails)
        ? obj.allowedEmails
            .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
            .map((e) => e.trim().toLowerCase())
        : [];
      animals.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : makeCleanId('a_restored'),
        farmId:
          typeof obj.farmId === 'string' && obj.farmId.trim() ? obj.farmId.trim() : defaultFarmId,
        tagNumber: typeof obj.tagNumber === 'string' ? obj.tagNumber : '',
        name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Animal',
        sex: rawSex,
        stage: rawStage,
        origin: rawOrigin,
        status: rawStatus,
        count: Math.max(1, Number(obj.count ?? 1)),
        soldCount: Math.max(0, Number(obj.soldCount ?? 0)),
        deadCount: Math.max(0, Number(obj.deadCount ?? 0)),
        motherTag: typeof obj.motherTag === 'string' ? obj.motherTag : '',
        breedOrColor: typeof obj.breedOrColor === 'string' ? obj.breedOrColor : '',
        purchasePrice: Math.max(0, Number(obj.purchasePrice ?? 0)),
        salePrice: Math.max(0, Number(obj.salePrice ?? 0)),
        eventDateMillis: Number(obj.eventDateMillis ?? snapshotTime),
        statusDateMillis: Number(obj.statusDateMillis ?? 0),
        promotedToAdultMillis: Number(obj.promotedToAdultMillis ?? 0),
        photoBase64:
          typeof obj.photoBase64 === 'string' && obj.photoBase64.trim() ? obj.photoBase64 : null,
        note: typeof obj.note === 'string' ? obj.note : '',
        createdByName: typeof obj.createdByName === 'string' ? obj.createdByName : 'Admin',
        createdByUid: typeof obj.createdByUid === 'string' ? obj.createdByUid : '',
        allowedEmails,
        createdAtMillis: Number(obj.createdAtMillis ?? snapshotTime),
        updatedAtMillis: Number(obj.updatedAtMillis ?? snapshotTime),
      });
    }
  }

  const shepherds: ShepherdProfile[] = [];
  if (Array.isArray(root.shepherds)) {
    for (const item of root.shepherds) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 80) : '';
      if (!name) continue;
      const allowedEmails = Array.isArray(obj.allowedEmails)
        ? obj.allowedEmails
            .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
            .map((e) => e.trim().toLowerCase())
        : [];
      shepherds.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : makeCleanId('shp_restored'),
        farmId:
          typeof obj.farmId === 'string' && obj.farmId.trim() ? obj.farmId.trim() : defaultFarmId,
        name,
        cnic: typeof obj.cnic === 'string' ? obj.cnic.trim().slice(0, 30) : '',
        phoneNumber: typeof obj.phoneNumber === 'string' ? obj.phoneNumber.trim().slice(0, 30) : '',
        fatherName: typeof obj.fatherName === 'string' ? obj.fatherName.trim().slice(0, 80) : '',
        fixedSalary: typeof obj.fixedSalary === 'number' && obj.fixedSalary >= 0 ? obj.fixedSalary : 0,
        createdByUid: typeof obj.createdByUid === 'string' ? obj.createdByUid.trim().slice(0, 128) : '',
        allowedEmails,
        createdAtMillis: Number(obj.createdAtMillis ?? snapshotTime),
        updatedAtMillis: Number(obj.updatedAtMillis ?? snapshotTime),
      });
    }
  }

  return { farms, entries, animals, shepherds };
}

function normalizeUpdateUrl(repoOrUrl: string): string | null {
  const clean = repoOrUrl.trim().replace(/\/+$/, '');
  if (!clean) return null;
  const ghMatch = /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/releases.*)?$/i.exec(
    clean,
  );
  if (ghMatch) {
    return `https://api.github.com/repos/${ghMatch[1]}/${ghMatch[2]}/releases/latest`;
  }
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.split('/').length === 2 && !clean.includes(' ')) {
    return `https://api.github.com/repos/${clean.replace(/\.git$/, '')}/releases/latest`;
  }
  return null;
}

function isVersionNewer(candidateRaw: string, currentRaw: string): boolean {
  const parse = (raw: string) =>
    raw
      .trim()
      .replace(/^v/i, '')
      .split('.')
      .map((part) => parseInt(part.replace(/\D.*$/, ''), 10))
      .filter((n) => !Number.isNaN(n));
  const cand = parse(candidateRaw);
  const curr = parse(currentRaw);
  if (cand.length === 0 || curr.length === 0) return false;
  const len = Math.max(cand.length, curr.length);
  for (let i = 0; i < len; i++) {
    const a = cand[i] ?? 0;
    const b = curr[i] ?? 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
}

export async function checkAppUpdate(
  repoOrUrl: string,
  currentVersionCode = 2,
  currentVersionName = '1.1',
): Promise<AvailableAppUpdate | null> {
  const target = normalizeUpdateUrl(repoOrUrl);
  if (!target) return null;
  try {
    const resp = await fetch(target, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!resp.ok) return null;
    const obj = (await resp.json()) as Record<string, unknown>;
    if (obj.versionCode !== undefined || obj.apkUrl !== undefined) {
      const remoteCode = Number(obj.versionCode ?? 0);
      const remoteName = String(obj.versionName ?? '');
      const downloadUrl = String(obj.apkUrl ?? '');
      const notes = String(obj.notes ?? '');
      if (downloadUrl && (remoteCode > currentVersionCode || isVersionNewer(remoteName, currentVersionName))) {
        return {
          versionName: remoteName || `v${remoteCode}`,
          versionCode: remoteCode,
          downloadUrl,
          releaseNotes: notes,
        };
      }
      return null;
    }

    const tagName = String(obj.tag_name ?? '').trim();
    const htmlUrl = String(obj.html_url ?? '');
    const notes = String(obj.body ?? '');
    if (htmlUrl && isVersionNewer(tagName, currentVersionName)) {
      return {
        versionName: tagName,
        versionCode: currentVersionCode + 1,
        downloadUrl: htmlUrl,
        releaseNotes: notes.slice(0, 180),
      };
    }
    return null;
  } catch {
    return null;
  }
}