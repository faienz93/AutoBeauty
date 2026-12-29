import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getEnv } from './services/env';

const envVar = getEnv();

if (!envVar) {
  throw new Error('Environment variables are not set correctly.');
}

const firebaseConfig = {
  apiKey: envVar.apiKey,
  authDomain: envVar.authDomain,
  projectId: envVar.projectId,
  storageBucket: envVar.storageBucket,
  messagingSenderId: envVar.messagingSenderId,
  appId: envVar.appId,
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const firestore = getFirestore(firebaseApp);
