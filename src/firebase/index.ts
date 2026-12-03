'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
  Firestore
} from 'firebase/firestore';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  Auth,
} from 'firebase/auth';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { firebaseConfig } from './config';

interface FirebaseServices {
  firebaseApp: FirebaseApp | null;
  firestore: Firestore | null;
  auth: Auth | null;
  storage: FirebaseStorage | null;
}

let cachedServices: FirebaseServices | null = null;

export function initializeFirebase(): FirebaseServices {
  if (typeof window === 'undefined') {
    return {
      firebaseApp: null,
      firestore: null,
      auth: null,
      storage: null,
    };
  }

  if (cachedServices) {
    return cachedServices;
  }

  try {
    const firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

    let firestore: Firestore;
    try {
      firestore = initializeFirestore(firebaseApp, {
        localCache: persistentLocalCache({
          tabManager: persistentSingleTabManager({ forceOwnership: true })
        })
      });
    } catch (e) {
      firestore = getFirestore(firebaseApp);
    }

    let auth: Auth;
    try {
      // Avoid injecting cross-origin /__/auth/iframe.js on every storefront page (fixes Googlebot resource errors & boosts LCP).
      auth = initializeAuth(firebaseApp, {
        persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      });
    } catch {
      auth = getAuth(firebaseApp);
    }
    const storage = getStorage(firebaseApp);

    cachedServices = { firebaseApp, firestore, auth, storage };
    return cachedServices;
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    return {
      firebaseApp: null,
      firestore: null,
      auth: null,
      storage: null,
    };
  }
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './auth/use-user';
export * from './error-emitter';
export * from './errors';
