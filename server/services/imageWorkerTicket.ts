/**
 * Short-lived, operation-scoped credentials for direct browser-to-worker uploads.
 * The long-lived worker secret is never returned to the browser.
 */
import crypto from 'node:crypto';
import type { ImageOperation } from './imageProcessingAdapter.ts';

const TICKET_TTL_SECONDS = 120;

export interface ImageWorkerTicketPayload {
  userId: string;
  operation: ImageOperation;
  exp: number;
  nonce: string;
}

function getTicketKey(): Buffer {
  const secret = (process.env.IMAGE_WORKER_SECRET || '').trim();
  if (secret.length < 32) {
    throw new Error('IMAGE_WORKER_SECRET must contain at least 32 characters.');
  }
  return crypto
    .createHmac('sha256', secret)
    .update('serplock:image-worker-ticket:v1')
    .digest();
}

export function createImageWorkerTicket(
  userId: string,
  operation: ImageOperation
): { ticket: string; expiresIn: number } {
  if (!userId || userId.length > 256) {
    throw new Error('A valid authenticated user ID is required.');
  }

  const payload: ImageWorkerTicketPayload = {
    userId,
    operation,
    exp: Math.floor(Date.now() / 1000) + TICKET_TTL_SECONDS,
    nonce: crypto.randomBytes(16).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.createHmac('sha256', getTicketKey()).update(encoded).digest('base64url');

  return { ticket: `${encoded}.${signature}`, expiresIn: TICKET_TTL_SECONDS };
}
