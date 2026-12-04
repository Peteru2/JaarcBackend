import type { IncomingMessage } from 'http';
import type { Request } from 'express';

export type RawBodyRequest = Request & { rawBody?: Buffer };

// Paystack signs the exact bytes it sends, so the webhook needs the raw body.
export const captureRawBody = (req: IncomingMessage, _res: unknown, buf: Buffer): void => {
  (req as RawBodyRequest).rawBody = buf;
};