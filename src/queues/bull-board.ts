import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import type { Queue } from 'bullmq';

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare equal-length dummy buffer to keep timing constant
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createBasicAuthMiddleware(expectedUser: string, expectedPass: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Basic ')) {
      res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
      res.status(401).json({ statusCode: 401, message: 'Authentication required' });
      return;
    }

    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const sepIndex = decoded.indexOf(':');
    if (sepIndex === -1) {
      res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
      res.status(401).json({ statusCode: 401, message: 'Invalid credentials' });
      return;
    }

    const user = decoded.slice(0, sepIndex);
    const pass = decoded.slice(sepIndex + 1);
    const userOk = safeEqual(user, expectedUser);
    const passOk = safeEqual(pass, expectedPass);

    if (!userOk || !passOk) {
      res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board"');
      res.status(401).json({ statusCode: 401, message: 'Invalid credentials' });
      return;
    }

    next();
  };
}

export function createBullBoardRouter(basePath: string, queues: Queue[]) {
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath(basePath);

  createBullBoard({
    queues: queues.map((q) => new BullMQAdapter(q)),
    serverAdapter,
  });

  return serverAdapter.getRouter();
}
