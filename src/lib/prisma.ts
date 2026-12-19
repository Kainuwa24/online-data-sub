import { PrismaClient } from "@prisma/client";

/**
 * Hot-reload can keep an old PrismaClient that was generated before a schema
 * change (e.g. missing User.passwordHash). Bump SCHEMA_VERSION when you add
 * fields/models so the singleton is recreated.
 */
const SCHEMA_VERSION = 4; // 4 = admin/audit/adjustment models

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSchemaVersion?: number;
};

function createClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return new PrismaClient();

  // Vercel functions need Supabase's transaction pooler. A session-mode
  // Supavisor URL (port 5432) is limited by the database's small session pool.
  // Keep non-Supabase URLs as configured and use a one-connection Prisma pool
  // for serverless instances.
  try {
    const url = new URL(databaseUrl);
    if (url.hostname.endsWith(".pooler.supabase.com")) {
      if (url.port === "5432") url.port = "6543";
      url.searchParams.set("pgbouncer", "true");
      url.searchParams.set("connection_limit", "1");
      return new PrismaClient({ datasources: { db: { url: url.toString() } } });
    }
    url.searchParams.set("connection_limit", "1");
    return new PrismaClient({ datasources: { db: { url: url.toString() } } });
  } catch {
    // Preserve Prisma's normal validation/error reporting for non-URL values.
    return new PrismaClient();
  }
}

function isStaleClient(client: PrismaClient | undefined): boolean {
  if (!client) return false;
  if (globalForPrisma.prismaSchemaVersion !== SCHEMA_VERSION) return true;

  // Runtime model check (survives generate without a version bump)
  const runtime = client as unknown as {
    _runtimeDataModel?: {
      models?: Record<string, { fields?: Record<string, unknown> | Array<{ name: string }> }>;
    };
  };
  const userModel = runtime._runtimeDataModel?.models?.User;
  if (userModel?.fields) {
    if (Array.isArray(userModel.fields)) {
      const names = userModel.fields.map((f) => f.name);
      if (!names.includes("passwordHash")) return true;
    } else if (!("passwordHash" in userModel.fields)) {
      return true;
    }
  }

  // Admin control center models must exist after schema v4.
  if (typeof (client as unknown as { walletAdjustment?: unknown }).walletAdjustment === "undefined") {
    return true;
  }

  // Older check: magic link model must exist.
  if (typeof (client as unknown as { magicLinkToken?: unknown }).magicLinkToken === "undefined") {
    return true;
  }

  return false;
}

if (isStaleClient(globalForPrisma.prisma)) {
  void globalForPrisma.prisma?.$disconnect().catch(() => undefined);
  globalForPrisma.prisma = undefined;
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaSchemaVersion = SCHEMA_VERSION;
}
