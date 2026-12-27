import crypto from 'node:crypto';
import { prisma } from './prisma.ts';

export const SESSION_COOKIE_NAME = 'alder_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  try {
    return new URL(originHeader).origin === getExpectedOrigin();
  } catch {
    return false;
  }
}

export function generateSessionId(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashSessionId(rawSessionId: string): string {
  return crypto.createHash('sha256').update(rawSessionId, 'utf8').digest('hex');
}

export async function createDbSession(userId: string): Promise<{
  rawSessionId: string;
  expiresAt: Date;
}> {
  const rawSessionId = generateSessionId();
  const hashedSessionId = hashSessionId(rawSessionId);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      sessionId: hashedSessionId,
      userId,
      expiresAt,
    },
  });

  return { rawSessionId, expiresAt };
}

export async function findValidSessionWithUser(rawSessionId: string) {
  const hashedSessionId = hashSessionId(rawSessionId);
  const session = await prisma.session.findUnique({
    where: { sessionId: hashedSessionId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          provider: true,
          isAdmin: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return session;
}

export async function deleteDbSession(rawSessionId: string | undefined): Promise<void> {
  if (!rawSessionId) return;
  const hashedSessionId = hashSessionId(rawSessionId);
  await prisma.session.deleteMany({
    where: { sessionId: hashedSessionId },
  });
}
