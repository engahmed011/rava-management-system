import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { BranchInfo, GameDevice } from '../types';
import { INITIAL_BRANCHES, INITIAL_GAMES_PER_BRANCH } from './initialData';
import appletConfig from '../../firebase-applet-config.json';

const firebaseConfig = {
  apiKey: appletConfig.apiKey,
  authDomain: appletConfig.authDomain,
  projectId: appletConfig.projectId || 'rava-a2298',
  storageBucket: appletConfig.storageBucket,
  messagingSenderId: appletConfig.messagingSenderId,
  appId: appletConfig.appId,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);

export const DEFAULT_DEVICES: GameDevice[] = INITIAL_GAMES_PER_BRANCH['branch_1'];
export const DEFAULT_BRANCHES: BranchInfo[] = INITIAL_BRANCHES;
