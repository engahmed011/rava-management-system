import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { BranchInfo, GameDevice } from '../types';
import { INITIAL_BRANCHES, INITIAL_GAMES_PER_BRANCH } from './initialData';

// Safe optional firebase init placeholder
const firebaseConfig = {
  apiKey: "AIzaSyDummyKeyForRavaGameCenterProject",
  authDomain: "rava-game-center.firebaseapp.com",
  projectId: "rava-game-center",
  storageBucket: "rava-game-center.appspot.com",
  messagingSenderId: "100200300400",
  appId: "1:100200300400:web:1234567890abcdef"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export const DEFAULT_DEVICES: GameDevice[] = INITIAL_GAMES_PER_BRANCH['branch_1'];
export const DEFAULT_BRANCHES: BranchInfo[] = INITIAL_BRANCHES;
