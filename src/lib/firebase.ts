import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { toast } from 'react-hot-toast';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
console.log('Firebase initialized with Project ID:', firebaseConfig.projectId);
export const auth = getAuth(app);

// Update Auth settings for better performance in some environments
auth.useDeviceLanguage();

// Initialize Firestore with experimentalForceLongPolling to overcome some network restrictions
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  ignoreUndefinedProperties: true,
}, firebaseConfig.firestoreDatabaseId);

export const storage = getStorage(app);

// Connectivity check with retry logic
export async function checkFirebaseConnectivity(retries = 2) {
  for (let i = 0; i < retries; i++) {
    try {
      console.log(`Testing Firebase connectivity (attempt ${i + 1})...`);
      // Use a shorter timeout or just rely on the SDK's internal timeout
      await getDocFromServer(doc(db, 'test', 'connection'));
      console.log('Firebase connectivity test passed.');
      return true;
    } catch (error: any) {
      console.warn(`Attempt ${i + 1} failed:`, error.message);
      if (i === retries - 1) {
        console.error("Firebase connectivity issue detected after retries:", error.message || error);
        if (error.code === 'unavailable' || error.message?.toLowerCase().includes('offline') || error.message?.includes('Backend didn\'t respond')) {
          console.warn("This might be due to an ad-blocker, VPN, or local network restrictions. Try opening the app in a new tab.");
        }
        return false;
      }
      // Wait 1s before retry
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  return false;
}
checkFirebaseConnectivity();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const message = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: message,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  
  console.error('Firestore Error: ', JSON.stringify(errInfo));

  if (message.includes('client is offline') || message.includes('Backend didn\'t respond')) {
    toast.error('Network error: Firestore is unreachable. This is often caused by an Ad-blocker or VPN. Please disable them and refresh.', {
      duration: 6000,
      id: 'firestore-offline-error'
    });
  }

  throw new Error(JSON.stringify(errInfo));
}
