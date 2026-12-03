import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_CONTACTS_SCOPES = [
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.other.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/directory.readonly',
  'https://www.googleapis.com/auth/user.addresses.read',
  'https://www.googleapis.com/auth/user.birthday.read',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.gender.read',
  'https://www.googleapis.com/auth/user.organization.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
] as const;

export class GoogleAuthDomainError extends Error {
  readonly domain: string;
  readonly authDomain: string;

  constructor(domain: string, authDomain: string) {
    super(
      `This domain (${domain}) is not yet authorized in Firebase Authentication. Add "${domain}" under Firebase Console → Authentication → Settings → Authorized domains, or import phone contacts directly below.`
    );
    this.name = 'GoogleAuthDomainError';
    this.domain = domain;
    this.authDomain = authDomain;
  }
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let redirectResultChecked = false;

// Strictly in-memory OAuth access token cache (never persisted in localStorage/sessionStorage)
let inMemoryAccessToken: string | null = null;
let tokenExpiresAt = 0;

export interface GoogleAuthState {
  user: User | null;
  hasAccessToken: boolean;
  ready: boolean;
}

const listeners = new Set<(state: GoogleAuthState) => void>();
let currentAuthState: GoogleAuthState = {
  user: null,
  hasAccessToken: false,
  ready: false,
};

function notifyListeners(): void {
  const snapshot: GoogleAuthState = { ...currentAuthState };
  listeners.forEach((cb) => cb(snapshot));
}

function cacheAuthSession(user: User, accessToken: string): void {
  // Google OAuth access tokens typically last 3600s; refresh after 50 minutes
  inMemoryAccessToken = accessToken;
  tokenExpiresAt = Date.now() + 50 * 60 * 1000;
  currentAuthState = {
    user,
    hasAccessToken: true,
    ready: true,
  };
  notifyListeners();
}

export async function handleGoogleRedirectResult(): Promise<boolean> {
  const auth = getFirebaseAuth();
  try {
    const result = await getRedirectResult(auth);
    if (!result) return false;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;
    if (result.user && accessToken) {
      cacheAuthSession(result.user, accessToken);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function getFirebaseAuth(): Auth {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!authInstance) {
    authInstance = getAuth(appInstance);
    onAuthStateChanged(authInstance, (user) => {
      if (!user) {
        inMemoryAccessToken = null;
        tokenExpiresAt = 0;
      }
      currentAuthState = {
        user,
        hasAccessToken: Boolean(user && inMemoryAccessToken && Date.now() < tokenExpiresAt),
        ready: true,
      };
      notifyListeners();
    });

    if (!redirectResultChecked) {
      redirectResultChecked = true;
      void handleGoogleRedirectResult();
    }
  }
  return authInstance;
}

export function subscribeGoogleAuth(listener: (state: GoogleAuthState) => void): () => void {
  getFirebaseAuth();
  listeners.add(listener);
  listener({ ...currentAuthState });
  return () => {
    listeners.delete(listener);
  };
}

export function getGoogleAccessToken(): string | null {
  if (!inMemoryAccessToken) return null;
  if (Date.now() >= tokenExpiresAt) {
    inMemoryAccessToken = null;
    tokenExpiresAt = 0;
    currentAuthState = {
      ...currentAuthState,
      hasAccessToken: false,
    };
    notifyListeners();
    return null;
  }
  return inMemoryAccessToken;
}

export function clearGoogleAccessToken(): void {
  inMemoryAccessToken = null;
  tokenExpiresAt = 0;
  currentAuthState = {
    ...currentAuthState,
    hasAccessToken: false,
  };
  notifyListeners();
}

export async function signInWithGoogleContacts(): Promise<
  | { user: User; accessToken: string; redirected?: false }
  | { redirected: true }
> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_CONTACTS_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;

    if (!accessToken) {
      throw new Error('Google sign-in completed, but no Contacts access token was returned.');
    }

    cacheAuthSession(result.user, accessToken);
    return { user: result.user, accessToken, redirected: false };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';

    if (code === 'auth/unauthorized-domain') {
      const currentHost =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : 'this domain';
      throw new GoogleAuthDomainError(
        currentHost,
        (firebaseConfig as { authDomain?: string }).authDomain || ''
      );
    }

    // Mobile PWA / Chrome WebView popup blockers -> fall back gracefully to OAuth redirect flow
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return { redirected: true };
    }

    if (code === 'auth/popup-closed-by-user') {
      throw new Error('Google sign-in window was closed before completing.');
    }

    throw err;
  }
}

export async function signOutGoogleContacts(): Promise<void> {
  const auth = getFirebaseAuth();
  inMemoryAccessToken = null;
  tokenExpiresAt = 0;
  await signOut(auth);
  currentAuthState = {
    user: null,
    hasAccessToken: false,
    ready: true,
  };
  notifyListeners();
}
