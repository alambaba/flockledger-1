import { registerPlugin } from '@capacitor/core';
import { BiometricVerificationMethod } from '../types/farm';
import { isNativeAndroidApp } from './nativeGoogleAuth';

interface NativeBiometricAvailability {
  available: boolean;
  strongAvailable: boolean;
  deviceCredentialAvailable: boolean;
  statusCode: number;
  statusReason: string;
}

interface NativeBiometricAuthResult {
  verified: boolean;
  authenticationType?: number;
  verifiedAtMillis?: number;
}

interface NativeBiometricPluginInterface {
  checkAvailability(): Promise<NativeBiometricAvailability>;
  authenticate(options: {
    title: string;
    subtitle?: string;
    description?: string;
    cancelText?: string;
  }): Promise<NativeBiometricAuthResult>;
}

const NativeBiometric = registerPlugin<NativeBiometricPluginInterface>('NativeBiometric');

const WEBAUTHN_CRED_KEY = 'flockledger_shepherd_biometric_cred_v1';

export interface BiometricCapabilityStatus {
  nativeAndroid: boolean;
  biometricAvailable: boolean;
  reasonCode: string;
}

export interface BiometricVerifyResult {
  ok: boolean;
  method?: BiometricVerificationMethod;
  verifiedAtMillis?: number;
  cancelled?: boolean;
  reasonCode?: string;
  message?: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function checkBiometricCapability(): Promise<BiometricCapabilityStatus> {
  if (isNativeAndroidApp()) {
    try {
      const res = await NativeBiometric.checkAvailability();
      return {
        nativeAndroid: true,
        biometricAvailable: Boolean(res?.available),
        reasonCode: res?.statusReason || (res?.available ? 'AVAILABLE' : 'UNSUPPORTED'),
      };
    } catch {
      return {
        nativeAndroid: true,
        biometricAvailable: false,
        reasonCode: 'PLUGIN_UNAVAILABLE',
      };
    }
  }

  try {
    if (
      typeof window !== 'undefined' &&
      window.isSecureContext &&
      'PublicKeyCredential' in window &&
      typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    ) {
      const ok = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      return {
        nativeAndroid: false,
        biometricAvailable: Boolean(ok),
        reasonCode: ok ? 'AVAILABLE' : 'NOT_ENROLLED',
      };
    }
  } catch {
    // ignore WebAuthn probe failure
  }

  return {
    nativeAndroid: false,
    biometricAvailable: false,
    reasonCode: 'UNSUPPORTED',
  };
}

export async function verifyWithDeviceBiometric(options: {
  title: string;
  subtitle: string;
  description: string;
  cancelText: string;
}): Promise<BiometricVerifyResult> {
  if (isNativeAndroidApp()) {
    try {
      const res = await NativeBiometric.authenticate({
        title: options.title,
        subtitle: options.subtitle,
        description: options.description,
        cancelText: options.cancelText,
      });
      if (res?.verified) {
        return {
          ok: true,
          method: 'ANDROID_BIOMETRIC',
          verifiedAtMillis: res.verifiedAtMillis || Date.now(),
        };
      }
      return { ok: false, reasonCode: 'FAILED' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      if (msg.includes('USER_CANCELLED')) {
        return { ok: false, cancelled: true, reasonCode: 'USER_CANCELLED' };
      }
      if (msg.includes('NOT_ENROLLED')) {
        return { ok: false, reasonCode: 'NOT_ENROLLED', message: msg };
      }
      if (msg.includes('NO_HARDWARE') || msg.includes('HARDWARE_UNAVAILABLE')) {
        return { ok: false, reasonCode: 'NO_HARDWARE', message: msg };
      }
      if (msg.includes('BIOMETRIC_LOCKED_OUT')) {
        return { ok: false, reasonCode: 'LOCKED_OUT', message: msg };
      }
      return { ok: false, reasonCode: 'BIOMETRIC_ERROR', message: msg };
    }
  }

  // Web / PWA fallback using Platform Authenticator (WebAuthn Fingerprint / Face ID / Windows Hello)
  if (
    typeof window === 'undefined' ||
    !window.isSecureContext ||
    !('PublicKeyCredential' in window) ||
    !navigator.credentials
  ) {
    return { ok: false, reasonCode: 'UNSUPPORTED' };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const savedCredId = localStorage.getItem(WEBAUTHN_CRED_KEY);

    if (savedCredId) {
      try {
        const credBytes = base64UrlToBytes(savedCredId);
        const allowBuffer = credBytes.buffer.slice(
          credBytes.byteOffset,
          credBytes.byteOffset + credBytes.byteLength,
        ) as ArrayBuffer;
        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge,
            allowCredentials: [
              {
                id: allowBuffer,
                type: 'public-key',
              },
            ],
            userVerification: 'required',
            timeout: 60000,
          },
        });
        if (assertion) {
          return {
            ok: true,
            method: 'WEBAUTHN_BIOMETRIC',
            verifiedAtMillis: Date.now(),
          };
        }
      } catch (getErr) {
        if (getErr instanceof DOMException && getErr.name === 'NotAllowedError') {
          return { ok: false, cancelled: true, reasonCode: 'USER_CANCELLED' };
        }
        // If stored credential became invalid, recreate below
        localStorage.removeItem(WEBAUTHN_CRED_KEY);
      }
    }

    const userId = new Uint8Array(16);
    crypto.getRandomValues(userId);
    const created = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'FlockLedger',
        },
        user: {
          id: userId,
          name: 'flockledger-payment-verifier',
          displayName: 'FlockLedger Payment Verifier',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (created?.rawId) {
      localStorage.setItem(WEBAUTHN_CRED_KEY, bytesToBase64Url(new Uint8Array(created.rawId)));
      return {
        ok: true,
        method: 'WEBAUTHN_BIOMETRIC',
        verifiedAtMillis: Date.now(),
      };
    }
    return { ok: false, reasonCode: 'FAILED' };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotAllowedError') {
      return { ok: false, cancelled: true, reasonCode: 'USER_CANCELLED' };
    }
    return {
      ok: false,
      reasonCode: 'WEBAUTHN_ERROR',
      message: err instanceof Error ? err.message : String(err ?? ''),
    };
  }
}
