import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  getDocFromServer,
  onSnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

// CRITICAL: Initialize Firestore using the specific provisioned database ID
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Google Auth Provider configured for popups
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test initial connection to Firestore as mandated by the Firebase skill
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firebase Firestore connection verified.');
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes('the client is offline') ||
      msg.includes('unavailable') ||
      msg.includes('Could not reach Cloud Firestore')
    ) {
      console.warn('Firebase Firestore: client operates in offline mode until backend connection is established.');
    } else {
      // Permission-denied on /test/connection is normal if default deny rule is in effect
      console.log('Firebase Firestore reachable (server responded).');
    }
    return false;
  }
}

// Automatically verify connection on module load
testConnection();

// Sign In with Google popup
export async function loginWithGoogle(): Promise<FirebaseUser | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    if (result.user) {
      // Upsert user profile to Firestore
      const userRef = doc(db, 'users', result.user.uid);
      const now = new Date().toISOString();
      await setDoc(
        userRef,
        {
          uid: result.user.uid,
          displayName: result.user.displayName || 'Beach Explorer',
          email: result.user.email || '',
          photoURL: result.user.photoURL || '',
          lastActive: now,
        },
        { merge: true }
      ).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `users/${result.user.uid}`);
      });
    }
    return result.user;
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
}

// Sign Out
export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}

// Save collection progress to Firestore for the authenticated user
export async function saveCollectionToFirestore(
  userId: string,
  collectedItemIds: string[]
): Promise<void> {
  if (!userId) return;
  const path = `collections/${userId}`;
  try {
    const colRef = doc(db, 'collections', userId);
    const totalCount = collectedItemIds.length;
    const shellCount = collectedItemIds.filter((id) => id.startsWith('shell_')).length;
    const stoneCount = collectedItemIds.filter((id) => id.startsWith('stone_')).length;
    const completed = totalCount >= 25;
    const updatedAt = new Date().toISOString();

    await setDoc(
      colRef,
      {
        userId,
        collectedItemIds,
        totalCount,
        shellCount,
        stoneCount,
        completed,
        updatedAt,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Load collection progress from Firestore
export async function loadCollectionFromFirestore(
  userId: string
): Promise<string[] | null> {
  if (!userId) return null;
  const path = `collections/${userId}`;
  try {
    const colRef = doc(db, 'collections', userId);
    const snap = await getDoc(colRef);
    if (snap.exists()) {
      const data = snap.data();
      if (Array.isArray(data.collectedItemIds)) {
        return data.collectedItemIds;
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// Subscribe to collection progress changes in real-time
export function subscribeToCollection(
  userId: string,
  onUpdate: (itemIds: string[]) => void
): () => void {
  if (!userId) return () => {};
  const path = `collections/${userId}`;
  const colRef = doc(db, 'collections', userId);

  return onSnapshot(
    colRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (Array.isArray(data.collectedItemIds)) {
          onUpdate(data.collectedItemIds);
        }
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}
