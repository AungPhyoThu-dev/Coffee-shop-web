import { Prisma, PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as typeof globalThis & {
  __alderPrisma?: PrismaClient;
};

const PLACEHOLDER_PASSWORD_PATTERN =
  /^(?:your[_-]?password|db[_-]?password|my[_-]?password|password|change[_-]?me|replace[_-]?me)$/i;

export function hasDatabasePlaceholder(): boolean {
  const url = process.env['DATABASE_URL'];
  if (!url) return false;
  if (/<[^>]+>/.test(url)) return true;

  const trimmed = url.trim().replace(/^['"]|['"]$/g, '');
  const credsMatch = trimmed.match(/^mongodb(?:\+srv)?:\/\/[^:@/]+:([^@/]+)@/i);
  if (!credsMatch) return false;
  const rawPassword = (credsMatch[1] ?? '').trim();
  let password = rawPassword;
  try {
    password = decodeURIComponent(rawPassword).trim();
  } catch {
    password = rawPassword;
  }
  return PLACEHOLDER_PASSWORD_PATTERN.test(password);
}

export function isDatabaseConfigured(): boolean {
  const url = process.env['DATABASE_URL'];
  return Boolean(url && url.trim().length > 0 && !hasDatabasePlaceholder());
}

const TARGET_DATABASE_NAME = 'coffee-shop';

/**
 * Normalizes DATABASE_URL without mutating credentials:
 * - Trims accidental whitespace or surrounding quotes
 * - Ensures a database name path exists (Prisma requires one for MongoDB)
 * - Prevents accidental use of the unrelated "lin-htet" project database
 */
export function normalizeDatabaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().replace(/^['"]|['"]$/g, '');
  if (!trimmed) return undefined;

  const urlMatch = trimmed.match(/^(mongodb(?:\+srv)?:\/\/[^/?#]+)(\/[^?#]*)?(\?[^#]*)?(#.*)?$/i);
  if (urlMatch) {
    const [, authority, rawPath = '', query = '', hash = ''] = urlMatch;
    const dbName = rawPath.replace(/^\/+|\/+$/g, '');
    if (!dbName || dbName.toLowerCase() === 'lin-htet') {
      return `${authority}/${TARGET_DATABASE_NAME}${query}${hash}`;
    }
  }

  return trimmed;
}

function createPrismaClient(): PrismaClient {
  const normalizedUrl = normalizeDatabaseUrl(process.env['DATABASE_URL']);
  return new PrismaClient({
    ...(normalizedUrl ? { datasources: { db: { url: normalizedUrl } } } : {}),
    log: process.env['NODE_ENV'] === 'development' ? ['warn'] : [],
  });
}

export const prisma = globalForPrisma.__alderPrisma ?? createPrismaClient();

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.__alderPrisma = prisma;
}

export function getDatabaseErrorInfo(error: unknown): {
  status: number;
  message: string;
} {
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return {
      status: 409,
      message: 'An account with this email already exists.',
    };
  }

  if (
    rawMessage.includes('received fatal alert: InternalError') ||
    rawMessage.includes('Server selection timeout') ||
    rawMessage.includes('ReplicaSetNoPrimary') ||
    rawMessage.includes('No available servers')
  ) {
    return {
      status: 500,
      message:
        'Could not connect to MongoDB Atlas. Please add 0.0.0.0/0 to Atlas Network Access (IP Access List), confirm the cluster is active, and try again.',
    };
  }

  if (
    rawMessage.includes('Authentication failed') ||
    rawMessage.includes('bad auth') ||
    rawMessage.includes('SCRAM failure')
  ) {
    return {
      status: 500,
      message:
        'MongoDB authentication failed. Verify your Database Access username/password in DATABASE_URL, remove any < > brackets around the password, and URL-encode special characters (e.g. @ as %40).',
    };
  }

  if (rawMessage.includes('database name') || rawMessage.includes('empty database')) {
    return {
      status: 500,
      message:
        'DATABASE_URL must include a database name (for example, ...mongodb.net/coffee-shop?retryWrites=true&w=majority).',
    };
  }

  return {
    status: 500,
    message: 'Unable to reach the database right now. Please try again shortly.',
  };
}
