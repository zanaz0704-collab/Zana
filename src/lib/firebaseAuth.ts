import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const CHAT_SCOPES = [
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.messages.create',
] as const;

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const GOOGLE_CHAT_CONSOLE_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
CHAT_SCOPES.forEach((scope) => provider.addScope(scope));

// Access token lives strictly in memory (never localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initChatAuth(
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
}

export async function signInWithGoogleForChat(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Missing Google Chat access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

// Separate identity-only Google sign-in for Owner Admin Mode (works with personal @gmail.com)
const ownerProvider = new GoogleAuthProvider();
ownerProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInOwnerWithGoogle(): Promise<{ user: User; idToken: string }> {
  const result = await signInWithPopup(auth, ownerProvider);
  const idToken = await result.user.getIdToken(true);
  return { user: result.user, idToken };
}

export function clearCachedAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogleChat(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export interface ChatSpace {
  name: string;
  displayName?: string;
  spaceType?: string;
  type?: string;
}

export interface ChatMessage {
  name: string;
  text?: string;
  formattedText?: string;
  createTime?: string;
  sender?: {
    displayName?: string;
    name?: string;
    type?: string;
  };
}

export class ChatApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function fetchChatSpaces(accessToken: string): Promise<ChatSpace[]> {
  const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=25', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || `Google Chat API error (${res.status})`;
    throw new ChatApiError(res.status, msg);
  }
  const data = await res.json();
  return Array.isArray(data?.spaces) ? data.spaces : [];
}

export async function fetchSpaceMessages(
  accessToken: string,
  spaceName: string
): Promise<ChatMessage[]> {
  const safePath = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
  const res = await fetch(
    `https://chat.googleapis.com/v1/${safePath}/messages?pageSize=25`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || `Google Chat API error (${res.status})`;
    throw new ChatApiError(res.status, msg);
  }
  const data = await res.json();
  return Array.isArray(data?.messages) ? data.messages : [];
}

export async function sendSpaceMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<ChatMessage> {
  const safePath = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
  const res = await fetch(`https://chat.googleapis.com/v1/${safePath}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message || `Google Chat API error (${res.status})`;
    throw new ChatApiError(res.status, msg);
  }
  return res.json();
}
