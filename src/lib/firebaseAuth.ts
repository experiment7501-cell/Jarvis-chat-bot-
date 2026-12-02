import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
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

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;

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

export async function signInWithGoogleContacts(): Promise<{
  user: User;
  accessToken: string;
}> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_CONTACTS_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken;

  if (!accessToken) {
    throw new Error('Google sign-in completed, but no Contacts access token was returned.');
  }

  // Google OAuth access tokens typically last 3600s; refresh after 50 minutes
  inMemoryAccessToken = accessToken;
  tokenExpiresAt = Date.now() + 50 * 60 * 1000;
  currentAuthState = {
    user: result.user,
    hasAccessToken: true,
    ready: true,
  };
  notifyListeners();

  return { user: result.user, accessToken };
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
