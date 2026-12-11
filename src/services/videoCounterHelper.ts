import { AppLanguage } from '../types/farm';
import { isNativeAndroidApp } from './nativeGoogleAuth';

export type VideoCountSessionType = 'MORNING_OUT' | 'RETURN_IN';

export interface VideoFlockCountResult {
  sessionType: VideoCountSessionType;
  countedSheep: number;
  adultCount: number;
  lambCount: number;
  confidence: string;
  notes: string;
  timestampMillis: number;
  fileName: string;
}

export const MAX_VIDEO_UPLOAD_BYTES = 24 * 1024 * 1024;

const NATIVE_API_BASE_URL =
  'https://ais-pre-sb3v4dnotazgiscyqcrjj7-896564836987.asia-southeast1.run.app';

function resolveApiUrl(pathname: string): string {
  if (isNativeAndroidApp()) {
    return `${NATIVE_API_BASE_URL}${pathname}`;
  }
  return pathname;
}

export async function countFlockVideoRemote(params: {
  file: File;
  sessionType: VideoCountSessionType;
  expectedFlock: number;
  language: AppLanguage;
}): Promise<VideoFlockCountResult> {
  const { file, sessionType, expectedFlock, language } = params;

  if (file.size === 0) {
    throw new Error('Selected video file is empty.');
  }
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Video is ${sizeMb} MB (limit 24 MB). Please record or pick a shorter clip (20-45 sec).`,
    );
  }

  const mimeType =
    file.type && file.type.startsWith('video/') ? file.type : 'video/mp4';

  const query = new URLSearchParams({
    sessionType,
    expectedFlock: String(Math.max(0, Math.round(expectedFlock))),
    language,
    mimeType,
  });

  const url = resolveApiUrl(`/api/count-flock-video?${query.toString()}`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': mimeType,
    },
    body: file,
  });

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // non-JSON response (e.g. 502 HTML or unreachable backend)
  }

  if (!response.ok) {
    const errMsg =
      typeof parsed.error === 'string' && parsed.error.trim()
        ? parsed.error
        : `Video analysis failed (${response.status}).`;
    throw new Error(errMsg);
  }

  return {
    sessionType,
    countedSheep: Math.max(0, Math.round(Number(parsed.countedSheep) || 0)),
    adultCount: Math.max(0, Math.round(Number(parsed.adultCount) || 0)),
    lambCount: Math.max(0, Math.round(Number(parsed.lambCount) || 0)),
    confidence: String(parsed.confidence || 'MEDIUM'),
    notes: String(parsed.notes || ''),
    timestampMillis: Date.now(),
    fileName: file.name || 'flock_video.mp4',
  };
}
