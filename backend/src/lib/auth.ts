import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { Role, User } from '@prisma/client';
import { env } from './env';
import { prisma } from './prisma';

export interface AuthTokenPayload extends JwtPayload {
  userId: string;
  role: Role;
  email?: string;
}

export function signAuthToken(user: Pick<User, 'id' | 'role' | 'email'>) {
  const payload = {
    userId: user.id,
    role: user.role,
    email: user.email,
  };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.authTokenTtl,
    issuer: 'nightflow-api',
  } as SignOptions);
}

export function verifyAuthToken(token: string) {
  const decoded = jwt.verify(token, env.jwtSecret, {
    issuer: 'nightflow-api',
  }) as AuthTokenPayload;

  if (!decoded?.userId || !decoded?.role) {
    throw new Error('Invalid auth token payload');
  }

  return decoded;
}

export function sanitizeUser(user: { id: string; email: string; name: string | null; role: Role }) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export async function findUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });
}

export function extractBearerToken(header?: string | string[]) {
  const value = Array.isArray(header) ? header[0] : header;
  if (!value || !value.startsWith('Bearer ')) {
    return null;
  }

  return value.slice('Bearer '.length).trim();
}

export function hasAnyRole(auth: Pick<AuthTokenPayload, 'role'> | undefined, roles: Role[]) {
  return !!auth && roles.includes(auth.role);
}
