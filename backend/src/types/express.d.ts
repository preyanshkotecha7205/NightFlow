import { Role } from '@prisma/client';
import { AuthTokenPayload } from '../lib/auth';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
      user?: {
        id: string;
        role: Role;
        email?: string;
      };
    }
  }
}

export {};
