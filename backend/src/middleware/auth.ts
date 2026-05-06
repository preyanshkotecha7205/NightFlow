import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { extractBearerToken, findUserById, hasAnyRole, verifyAuthToken } from '../lib/auth';
import { env } from '../lib/env';
import { logTelemetry } from '../lib/telemetry';

export type AuthedRequest = Request & {
  auth?: {
    userId: string;
    role: Role;
    email: string;
  };
};

function attachAuth(req: AuthedRequest, auth: { userId: string; role: Role; email: string }) {
  req.auth = auth;
  req.user = {
    id: auth.userId,
    role: auth.role,
    email: auth.email,
  };
}

export const optionalAuth = async (req: AuthedRequest, _res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return next();
    }

    const payload = verifyAuthToken(token);
    const user = await findUserById(payload.userId);

    if (user) {
      attachAuth(req, {
        userId: user.id,
        role: user.role,
        email: user.email,
      });
    }

    next();
  } catch (_error) {
    next();
  }
};

export const requireAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  try {
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const payload = verifyAuthToken(token);
    const user = await findUserById(payload.userId);

    if (!user) {
      return res.status(401).json({ error: 'Invalid session' });
    }

    attachAuth(req, {
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    next();
  } catch (_error) {
    logTelemetry('auth.invalid_token', { path: req.path }, 'warn');
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const requireRole =
  (...roles: Role[]) =>
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    await requireAuth(req, res, () => {
      if (!hasAnyRole(req.auth, roles)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    });
  };

export const requireSelfOrRole =
  (paramKey: string, ...roles: Role[]) =>
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    await requireAuth(req, res, () => {
      const allowedRoles = roles.length > 0 ? roles : [Role.ADMIN];

      if (req.auth?.userId === req.params[paramKey] || hasAnyRole(req.auth, allowedRoles)) {
        return next();
      }

      return res.status(403).json({ error: 'You can only access your own records' });
    });
  };

export const bindAuthenticatedUserId =
  (bodyKey = 'userId') =>
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    await requireAuth(req, res, () => {
      const requestedUserId = req.body?.[bodyKey];
      const isAdmin = hasAnyRole(req.auth, [Role.ADMIN]);

      if (requestedUserId && requestedUserId !== req.auth?.userId && !isAdmin) {
        return res.status(403).json({ error: 'User mismatch for authenticated request' });
      }

      req.body = req.body || {};
      req.body[bodyKey] = requestedUserId && isAdmin ? requestedUserId : req.auth?.userId;
      next();
    });
  };

export const bindVenueOwnerId =
  (bodyKey = 'ownerId') =>
  async (req: AuthedRequest, res: Response, next: NextFunction) => {
    await requireRole('VENUE_OWNER', 'ADMIN')(req, res, () => {
      const requestedOwnerId = req.body?.[bodyKey];
      const isAdmin = hasAnyRole(req.auth, [Role.ADMIN]);

      if (requestedOwnerId && requestedOwnerId !== req.auth?.userId && !isAdmin) {
        return res.status(403).json({ error: 'Only admins can create venues for another owner' });
      }

      req.body = req.body || {};
      req.body[bodyKey] = requestedOwnerId && isAdmin ? requestedOwnerId : req.auth?.userId;
      next();
    });
  };

export const requireAdminAccess = async (req: AuthedRequest, res: Response, next: NextFunction) => {
  const adminKey = req.header('x-admin-key');
  if (adminKey && adminKey === env.adminKey) {
    return next();
  }

  return requireRole('ADMIN')(req, res, next);
};

export const bridgeAdminAccessToLegacyHeader = (
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
) => {
  req.headers['x-admin-key'] = env.adminKey;
  next();
};

export const requireLocalDevelopmentOrAdmin = async (
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
) => {
  if (env.isLocalDevelopment) {
    return next();
  }

  return requireAdminAccess(req, res, next);
};
