import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { safeEqual } from '../queues/bull-board';

@Injectable()
export class OptionalApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = (process.env.API_KEY ?? '').trim();
    if (!expected) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const provided = String(req.headers['x-api-key'] ?? '').trim();
    if (!provided || !safeEqual(provided, expected)) {
      throw new UnauthorizedException('Invalid or missing x-api-key header');
    }
    return true;
  }
}
