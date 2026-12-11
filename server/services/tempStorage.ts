/**
 * Temporary storage manager with automatic TTL cleanup for uploaded inputs and processed outputs.
 * Uses path confinement checks to prevent path traversal.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const TEMP_ROOT = path.resolve(os.tmpdir(), 'seo-workspace-image-studio');
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes

let cleanupTimer: NodeJS.Timeout | null = null;

export async function ensureTempRoot(): Promise<string> {
  await fs.mkdir(TEMP_ROOT, { recursive: true });
  return TEMP_ROOT;
}

export async function writeTempArtifact(buffer: Buffer, ext: string): Promise<{ id: string; filePath: string }> {
  const root = await ensureTempRoot();
  const safeExt = ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'bin';
  const id = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
  const filePath = path.resolve(root, `${id}.${safeExt}`);

  if (!filePath.startsWith(root + path.sep)) {
    throw new Error('Invalid temporary file path');
  }

  await fs.writeFile(filePath, buffer);
  return { id, filePath };
}

export async function removeTempFile(filePath?: string | null): Promise<void> {
  if (!filePath) return;
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(TEMP_ROOT + path.sep)) return;
  try {
    await fs.unlink(resolved);
  } catch {
    // Ignore already removed
  }
}

export async function purgeExpiredTempFiles(ttlMs: number = DEFAULT_TTL_MS): Promise<number> {
  try {
    const root = await ensureTempRoot();
    const entries = await fs.readdir(root);
    const now = Date.now();
    let deleted = 0;

    for (const entry of entries) {
      const fullPath = path.resolve(root, entry);
      if (!fullPath.startsWith(root + path.sep)) continue;
      try {
        const stat = await fs.stat(fullPath);
        if (now - stat.mtimeMs > ttlMs) {
          await fs.unlink(fullPath);
          deleted++;
        }
      } catch {
        // Ignore concurrent deletion
      }
    }
    return deleted;
  } catch {
    return 0;
  }
}

export function startTempCleanupScheduler(): void {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => {
    void purgeExpiredTempFiles();
  }, 5 * 60 * 1000);
  cleanupTimer.unref();
}
