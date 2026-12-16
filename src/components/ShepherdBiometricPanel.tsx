import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Fingerprint,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { AppStrings } from '../i18n/strings';
import { verifyWithDeviceBiometric } from '../services/biometricVerification';
import {
  compressCanvasToBase64,
  compressImageFileToBase64,
  toImageSrc,
} from '../services/imageHelper';
import { BiometricVerificationMethod } from '../types/farm';
import { formatDateTime, formatPKR } from '../utils/farmCalculations';

export interface BiometricDraftState {
  biometricMethod: BiometricVerificationMethod;
  biometricVerifiedAtMillis: number;
  biometricProofNote: string;
  biometricPhotoBase64: string | null;
}

interface ShepherdBiometricPanelProps {
  s: AppStrings;
  shepherdName: string;
  amount: number;
  paymentLabel: string;
  value: BiometricDraftState;
  onChange: (next: BiometricDraftState) => void;
}

export function getBiometricMethodLabel(
  method: BiometricVerificationMethod | undefined,
  s: AppStrings,
): string {
  switch (method) {
    case 'ANDROID_BIOMETRIC':
      return s.biometricMethodAndroidLabel;
    case 'WEBAUTHN_BIOMETRIC':
      return s.biometricMethodWebAuthnLabel;
    case 'CAMERA_FACE':
      return s.biometricMethodCameraFaceLabel;
    case 'THUMB_PHOTO':
      return s.biometricMethodThumbPhotoLabel;
    default:
      return '';
  }
}

export const ShepherdBiometricPanel: React.FC<ShepherdBiometricPanelProps> = ({
  s,
  shepherdName,
  amount,
  paymentLabel,
  value,
  onChange,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isCheckingBio, setIsCheckingBio] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraReady, setCameraReady] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frontCameraFallbackRef = useRef<HTMLInputElement>(null);
  const thumbPhotoInputRef = useRef<HTMLInputElement>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const startLiveCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopCameraStream();
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        return false;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 720 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraReady(true);
        return true;
      } catch {
        stopCameraStream();
        return false;
      }
    },
    [stopCameraStream],
  );

  const buildProofNote = (methodLabel: string): string => {
    const cleanShepherd = shepherdName.trim() || s.fieldShepherdName;
    const amtPart = amount > 0 ? ` · ${formatPKR(amount, s.currencyPrefix)}` : '';
    return `${methodLabel} · ${cleanShepherd}${amtPart}`.slice(0, 200);
  };

  const handleDeviceBiometric = async () => {
    setStatusMsg(null);
    if (!shepherdName.trim()) {
      setStatusMsg(s.biometricEnterShepherdFirst);
      return;
    }
    setIsCheckingBio(true);
    try {
      const amtText = amount > 0 ? formatPKR(amount, s.currencyPrefix) : '';
      const res = await verifyWithDeviceBiometric({
        title: s.biometricThumbFaceBtn,
        subtitle: `${shepherdName.trim()}${amtText ? ` — ${amtText}` : ''}`,
        description: paymentLabel,
        cancelText: s.cancel,
      });
      if (res.ok && res.method) {
        const methodLabel = getBiometricMethodLabel(res.method, s);
        onChange({
          biometricMethod: res.method,
          biometricVerifiedAtMillis: res.verifiedAtMillis || Date.now(),
          biometricProofNote: buildProofNote(methodLabel),
          biometricPhotoBase64: value.biometricPhotoBase64,
        });
      } else if (res.cancelled) {
        setStatusMsg(s.biometricCancelledMsg);
      } else {
        setStatusMsg(s.biometricNotAvailableFallback);
      }
    } finally {
      setIsCheckingBio(false);
    }
  };

  const handleOpenLiveCamera = async () => {
    setStatusMsg(null);
    if (!shepherdName.trim()) {
      setStatusMsg(s.biometricEnterShepherdFirst);
      return;
    }
    setFacingMode('user');
    setCameraModalOpen(true);
    const started = await startLiveCamera('user');
    if (!started) {
      setCameraModalOpen(false);
      setStatusMsg(s.biometricCameraErrorMsg);
      frontCameraFallbackRef.current?.click();
    }
  };

  const handleFlipCamera = async () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    const ok = await startLiveCamera(next);
    if (!ok) {
      setCameraModalOpen(false);
      setStatusMsg(s.biometricCameraErrorMsg);
      frontCameraFallbackRef.current?.click();
    }
  };

  const handleCaptureLiveFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const b64 = compressCanvasToBase64(canvas, { maxChars: 140_000, maxDimension: 720 });
    stopCameraStream();
    setCameraModalOpen(false);

    onChange({
      biometricMethod: 'CAMERA_FACE',
      biometricVerifiedAtMillis: Date.now(),
      biometricProofNote: buildProofNote(s.biometricMethodCameraFaceLabel),
      biometricPhotoBase64: b64,
    });
  };

  const handleFileCapture = async (
    e: React.ChangeEvent<HTMLInputElement>,
    method: 'CAMERA_FACE' | 'THUMB_PHOTO',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusMsg(null);
    try {
      const b64 = await compressImageFileToBase64(file, {
        maxChars: 140_000,
        maxDimension: 720,
      });
      const label =
        method === 'CAMERA_FACE'
          ? s.biometricMethodCameraFaceLabel
          : s.biometricMethodThumbPhotoLabel;
      onChange({
        biometricMethod: method,
        biometricVerifiedAtMillis: Date.now(),
        biometricProofNote: buildProofNote(label),
        biometricPhotoBase64: b64,
      });
    } catch {
      setStatusMsg('Could not capture verification photo.');
    }
  };

  const isVerified = value.biometricMethod !== 'NONE' && value.biometricVerifiedAtMillis > 0;
  const photoSrc = toImageSrc(value.biometricPhotoBase64);

  return (
    <div className="space-y-2.5 rounded-2xl border border-[var(--emerald)]/35 bg-[var(--emerald-container)]/35 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[var(--emerald)] shrink-0" />
            <span>{s.biometricSectionTitle}</span>
          </p>
          <p className="text-[11px] text-[var(--muted)]">{s.biometricSectionSubtitle}</p>
        </div>
        {isVerified && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {s.biometricVerifiedBadge}
          </span>
        )}
      </div>

      <input
        ref={frontCameraFallbackRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => void handleFileCapture(e, 'CAMERA_FACE')}
      />
      <input
        ref={thumbPhotoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void handleFileCapture(e, 'THUMB_PHOTO')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => void handleDeviceBiometric()}
          disabled={isCheckingBio}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
        >
          <Fingerprint className="w-4 h-4 shrink-0" />
          <span className="truncate">{s.biometricThumbFaceBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleOpenLiveCamera()}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--emerald)]/50 bg-[var(--card)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[var(--emerald)] shrink-0" />
          <span className="truncate">{s.biometricCameraFaceBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusMsg(null);
            if (!shepherdName.trim()) {
              setStatusMsg(s.biometricEnterShepherdFirst);
              return;
            }
            thumbPhotoInputRef.current?.click();
          }}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--card-hi)] cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[var(--amber)] shrink-0" />
          <span className="truncate">{s.biometricThumbPhotoBtn}</span>
        </button>
      </div>

      {isVerified ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {photoSrc && (
              <img
                src={photoSrc}
                alt={s.biometricVerifiedBadge}
                className="w-12 h-12 rounded-xl object-cover border border-emerald-500/40 shrink-0"
              />
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200 truncate">
                {getBiometricMethodLabel(value.biometricMethod, s)}
              </p>
              <p className="text-[11px] text-[var(--ink)]/85 break-words">
                {value.biometricProofNote}
              </p>
              <p className="text-[10px] text-[var(--muted)] tabular-nums">
                {formatDateTime(value.biometricVerifiedAtMillis)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                biometricMethod: 'NONE',
                biometricVerifiedAtMillis: 0,
                biometricProofNote: '',
                biometricPhotoBase64: null,
              })
            }
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{s.biometricClearBtn}</span>
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-[var(--muted)]">{s.biometricUnverifiedHint}</p>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-800 dark:text-amber-200">
          {statusMsg}
        </div>
      )}

      {cameraModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => {
            stopCameraStream();
            setCameraModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--outline)] bg-[var(--card)] p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">{s.biometricCameraFaceBtn}</h3>
                <p className="text-xs text-[var(--muted)] truncate">
                  {shepherdName.trim()}
                  {amount > 0 ? ` · ${formatPKR(amount, s.currencyPrefix)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraModalOpen(false);
                }}
                className="p-1.5 rounded-xl hover:bg-[var(--card-hi)] cursor-pointer"
                aria-label={s.closeAction}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-48 h-60 rounded-full border-2 border-dashed border-emerald-400/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleFlipCamera()}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-sm font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>{s.biometricFlipCameraBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleCaptureLiveFrame}
                disabled={!cameraReady}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[var(--emerald)] text-[var(--on-emerald)] text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>{s.biometricCaptureBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
