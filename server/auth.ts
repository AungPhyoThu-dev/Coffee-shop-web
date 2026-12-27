import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { isDatabaseConfigured } from './prisma.ts';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  findValidSessionWithUser,
} from './session.ts';

export const BCRYPT_SALT_ROUNDS = 10;

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  provider: string;
  isAdmin: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Please enter your full name.')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(254, 'Email must be 254 characters or fewer.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128, 'Password must be 128 characters or fewer.'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(254, 'Email must be 254 characters or fewer.'),
  password: z.string().min(1, 'Please enter your password.').max(128),
  rememberMe: z.boolean().optional().default(true),
});

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export const SESSION_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

export function setSessionCookie(
  res: Response,
  rawSessionId: string,
  rememberMe = true,
): void {
  res.cookie(SESSION_COOKIE_NAME, rawSessionId, {
    ...SESSION_COOKIE_BASE,
    ...(rememberMe ? { maxAge: SESSION_TTL_MS } : {}),
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_BASE);
}

/**
 * Reusable server-side authentication check.
 * Reads the HTTP-only session cookie, hashes it with SHA-256,
 * verifies the hashed session in MongoDB, checks expiration,
 * and returns the safe user profile or null.
 */
export async function isAuth(req: Request): Promise<SafeUser | null> {
  if (!isDatabaseConfigured()) return null;

  const rawSessionId =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? req.cookies[SESSION_COOKIE_NAME]
      : undefined;

  if (!rawSessionId || rawSessionId.length < 32) {
    return null;
  }

  try {
    const session = await findValidSessionWithUser(rawSessionId);
    if (!session || !session.user) {
      return null;
    }
    return session.user;
  } catch (err) {
    console.error('isAuth lookup failed:', err);
    return null;
  }
}
