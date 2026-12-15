import { PrismaClient } from "@prisma/client";

type GlobalPrisma = {
  prisma?: PrismaClient;
  prismaBase?: PrismaClient;
  prismaExtended?: PrismaClient;
};

const globalForPrisma = globalThis as unknown as GlobalPrisma;

/**
 * Prisma singleton with serialized queries.
 *
 * The local development database is the embedded PGlite engine exposed through
 * its socket server. PGlite is single-threaded and its PostgreSQL wire protocol
 * implementation corrupts ("unexpected message from server" / P1017) when two
 * queries are in flight at the same time. To keep local development stable we
 * funnel every operation through a single promise queue, so exactly one query
 * runs at a time. Against a real PostgreSQL server this queue is unnecessary but
 * harmless.
 *
 * The client is cached on `globalThis` so that every Next.js route bundle in the
 * process shares one connection and one queue.
 */
function buildClient(): { base: PrismaClient; extended: PrismaClient } {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  let tail: Promise<unknown> = Promise.resolve();

  const extended = base.$extends({
    query: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      async $allOperations({ args, query }: { args: any; query: (a: any) => Promise<unknown> }) {
        const run = tail.then(
          () => query(args),
          () => query(args),
        );
        tail = run.catch(() => undefined);
        return run;
      },
    },
  }) as unknown as PrismaClient;

  return { base, extended };
}

if (!globalForPrisma.prismaExtended) {
  const { base, extended } = buildClient();
  globalForPrisma.prismaBase = base;
  globalForPrisma.prismaExtended = extended;
}

export const prisma = globalForPrisma.prismaExtended;

/**
 * Client used only for atomic batch transactions (`$transaction([...])`).
 *
 * The serialized client wraps every operation in a native promise, which the
 * batch transaction API does not accept. Batch transactions are a single engine
 * call and therefore cannot interleave with the serialized queue in a way that
 * breaks the single-connection backend. Do NOT use this client for ordinary
 * reads/writes and never start an interactive transaction on it.
 */
export const prismaBatch = globalForPrisma.prismaBase as PrismaClient;
