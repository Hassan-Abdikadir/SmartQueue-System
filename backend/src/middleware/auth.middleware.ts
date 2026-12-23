import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { AuthTokenPayload, verifyAccessToken } from '../utils/jwt';
import { AppError } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }

  const token = header.slice(7).trim();
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new AppError('Invalid or expired access token', 401, 'INVALID_TOKEN'));
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    try {
      req.user = verifyAccessToken(token);
    } catch {
      // Ignore invalid optional tokens
    }
  }
  next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN')
      );
    }
    next();
  };
}

export function assertOrganizationAccess(
  user: AuthTokenPayload | undefined,
  targetOrganizationId: string
): void {
  if (!user) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }
  if (user.role === UserRole.SUPER_ADMIN) return;
  if (user.organizationId !== targetOrganizationId) {
    throw new AppError('Cross-organization access denied', 403, 'TENANT_FORBIDDEN');
  }
}
