import appletConfig from '../../firebase-applet-config.json';

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export function getFirebaseConfig(): FirebaseConfig {
  const env = (import.meta as any).env || {};

  return {
    apiKey: env.VITE_FIREBASE_API_KEY || appletConfig.apiKey || '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain || '',
    projectId: env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'rava-a2298',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket || '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig.messagingSenderId || '',
    appId: env.VITE_FIREBASE_APP_ID || appletConfig.appId || '',
    firestoreDatabaseId: env.VITE_FIREBASE_DATABASE_ID || appletConfig.firestoreDatabaseId || '(default)',
  };
}
