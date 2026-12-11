import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativeGoogleSignInResult {
  idToken: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
}

export interface AppSignatureInfo {
  packageName: string;
  sha1: string;
  sha256: string;
}

interface NativeGoogleAuthPluginInterface {
  signIn(options: { serverClientId: string }): Promise<NativeGoogleSignInResult>;
  signOut(): Promise<void>;
  getAppSignatures(): Promise<AppSignatureInfo>;
}

const NativeGoogleAuth = registerPlugin<NativeGoogleAuthPluginInterface>('NativeGoogleAuth');

export function isNativeAndroidApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function nativeGoogleSignIn(
  serverClientId: string,
): Promise<NativeGoogleSignInResult> {
  return NativeGoogleAuth.signIn({ serverClientId });
}

export async function nativeGoogleSignOut(): Promise<void> {
  if (!isNativeAndroidApp()) return;
  try {
    await NativeGoogleAuth.signOut();
  } catch {
    // ignore native sign-out errors
  }
}

export async function getNativeAppSignatures(): Promise<AppSignatureInfo | null> {
  if (!isNativeAndroidApp()) return null;
  try {
    return await NativeGoogleAuth.getAppSignatures();
  } catch {
    return null;
  }
}
