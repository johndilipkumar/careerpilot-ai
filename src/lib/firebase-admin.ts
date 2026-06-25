import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
// Handle newline replacement correctly for Vercel
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

export function customInitApp() {
  if (getApps().length <= 0) {
    const missingVars: string[] = [];

    if (!projectId) missingVars.push('FIREBASE_PROJECT_ID');
    if (!clientEmail) missingVars.push('FIREBASE_CLIENT_EMAIL');
    if (!privateKey) missingVars.push('FIREBASE_PRIVATE_KEY');

    if (missingVars.length > 0) {
      console.warn(`Firebase Admin missing credentials: The following environment variables are missing: ${missingVars.join(', ')}`);
      return false;
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }
  return true;
}

export function getAdminDb() {
  if (!customInitApp()) {
    return null;
  }
  return getFirestore();
}

export function getAdminAuth() {
  if (!customInitApp()) {
    return null;
  }
  return getAuth();
}

