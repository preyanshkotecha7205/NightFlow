import { Router } from 'express';
import bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { optionalAuth, requireAuth, type AuthedRequest } from '../middleware/auth';
import { sanitizeUser, signAuthToken } from '../lib/auth';
import { logTelemetry } from '../lib/telemetry';
import { prisma } from '../lib/prisma';

const router = Router();

const isValidEmail = (value?: string) => !!value && /\S+@\S+\.\S+/.test(value);

router.use(optionalAuth);

router.post('/register', async (req: AuthedRequest, res) => {
  try {
    const { email, password, name, role } = req.body;

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Valid email is required' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = typeof name === 'string' ? name.trim() : null;
    const requestedRole =
      typeof role === 'string' && Object.values(Role).includes(role as Role) ? (role as Role) : undefined;
    const canAssignRole = req.auth?.role === 'ADMIN';
    const userRole = canAssignRole && requestedRole ? requestedRole : 'CUSTOMER';

    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        name: normalizedName || undefined,
        role: userRole,
      },
    });

    const token = signAuthToken(user);
    logTelemetry('auth.register.success', { userId: user.id, role: user.role });

    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req: AuthedRequest, res) => {
  try {
    const { email, password } = req.body;

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      logTelemetry('auth.login.invalid_email', { email: normalizedEmail }, 'warn');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      logTelemetry('auth.login.invalid_password', { userId: user.id }, 'warn');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signAuthToken(user);
    logTelemetry('auth.login.success', { userId: user.id, role: user.role });

    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
