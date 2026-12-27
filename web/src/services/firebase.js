/**
 * Firebase Adapter Configuration (Web)
 * ------------------------------------
 * Currently runs in Demo / Local Fallback Mode (VITE_DATA_MODE=demo).
 * When connecting a live Firebase project:
 *   1. Run `npm install firebase` inside web/
 *   2. Copy .env.example to .env and set VITE_DATA_MODE=firebase + VITE_FIREBASE_* keys
 */

export const DATA_MODE = import.meta.env.VITE_DATA_MODE === 'firebase' ? 'firebase' : 'demo';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const hasValidConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export let app = null;
export let auth = null;
export let db = null;
export let storage = null;

export async function initializeFirebaseClients() {
  if (DATA_MODE !== 'firebase' || !hasValidConfig) return null;
  if (app) return { app, auth, db, storage };

  const basePkg = 'firebase';
  const [{ initializeApp, getApps }, { getAuth }, { getFirestore }, { getStorage }] =
    await Promise.all([
      import(/* @vite-ignore */ `${basePkg}/app`),
      import(/* @vite-ignore */ `${basePkg}/auth`),
      import(/* @vite-ignore */ `${basePkg}/firestore`),
      import(/* @vite-ignore */ `${basePkg}/storage`),
    ]);

  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  return { app, auth, db, storage };
}
