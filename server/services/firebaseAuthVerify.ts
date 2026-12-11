/**
 * Firebase ID Token Verification (IAM-free)
 * Uses Firebase Admin Auth verifyIdToken() which verifies signatures against Google public keys.
 */
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Request } from 'express';
import fs from 'node:fs';
import path from 'node:path';

let cachedProjectId: string | null = null;

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    cachedProjectId = parsed.projectId || process.env.FIREBASE_PROJECT_ID || '';
  } catch {
    cachedProjectId = process.env.FIREBASE_PROJECT_ID || '';
  }
  return cachedProjectId;
}

function getFirebaseAdminAuth() {
  const projectId = getFirebaseProjectId();
  const app = getApps().length
    ? getApp()
    : initializeApp(projectId ? { projectId } : undefined);
  return getAuth(app);
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  isAnonymous: boolean;
}

export async function verifyFirebaseBearerToken(req: Request): Promise<VerifiedFirebaseUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) return null;

  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified: Boolean(decoded.email_verified),
      isAnonymous: decoded.firebase?.sign_in_provider === 'anonymous',
    };
  } catch (err) {
    console.warn('[auth] Invalid Firebase ID token:', err instanceof Error ? err.message : String(err));
    return null;
  }
}
