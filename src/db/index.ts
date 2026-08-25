import "server-only";

import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { DDL } from "./ddl";
import * as schema from "./schema";

/**
 * Two backends, one schema, one query surface.
 *
 * With `DATABASE_URL` set, this is ordinary hosted Postgres (Supabase or Neon,
 * per §3). Without it, the app runs on PGlite — real Postgres compiled to
 * WASM, persisted to `.data/` on disk. Not a mock and not a different dialect:
 * the same DDL, the same Drizzle queries, the same jsonb columns.
 *
 * That matters more than it looks. §5.1 requires a user to reach a live
 * simulation before being asked for an account, and §11 requires the spoken
 * loop to work before anything else exists. A product that cannot boot without
 * someone first provisioning a database fails both. Cloning this repo and
 * running `npm run dev` gives a working product; adding DATABASE_URL later
 * changes one line of config and nothing else.
 *
 * Every import here is static, and none of them are Node builtins. This
 * module is reached from `src/instrumentation.ts`, which webpack compiles for
 * the edge runtime as well as for Node — a dynamic `node:fs/promises` import
 * fails there with UnhandledSchemeError, and a static `fs` import fails with
 * "Can't resolve 'fs'". Neither error names instrumentation as the cause.
 */

type Database =
  | ReturnType<typeof drizzlePglite<typeof schema>>
  | ReturnType<typeof drizzlePostgres<typeof schema>>;

/*
 * The connection is cached on `globalThis`, not in module scope.
 *
 * `next dev` throws away and re-evaluates the server module graph on every
 * recompile, which resets module-level state. For most modules that is
 * harmless. Here it meant a fresh PGlite was constructed against `pglite-data`
 * every time any route recompiled, while the previous instance still held the
 * directory open — and PGlite, like the Postgres it is compiled from, does not
 * permit two instances on one data directory. The second open failed, the
 * recovery path below read that failure as corruption, deleted the directory
 * out from under the still-live first instance, and rebuilt from DDL. That is
 * where the recurring five-to-nine second stalls and the vanishing local
 * sessions came from: not a corrupt database, an HMR reload racing itself.
 *
 * `globalThis` survives the module reload, so the instance is built once per
 * process and every later recompile reuses it.
 */
const globalForDb = globalThis as typeof globalThis & {
  __levelGroundDb?: Database | null;
  __levelGroundDbReady?: Promise<Database> | null;
};

export function isHostedPostgres(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

async function connect(): Promise<Database> {
  if (process.env.DATABASE_URL) {
    const client = postgres(process.env.DATABASE_URL, { prepare: false });
    return drizzlePostgres(client, { schema });
  }

  /*
   * PGlite is a DEVELOPMENT convenience only.
   *
   * It runs fine under `next dev`, but its WASM runtime does not survive a
   * production build: the server starts and then every query fails with
   * "PGlite failed to initialize properly". Tracing the .wasm and .data files
   * into the output does not fix it. Rather than ship something that boots and
   * then 500s on the first request, production requires a real database — which
   * is what the spec calls for regardless.
   */
  const { rm } = await import("node:fs/promises");

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "DATABASE_URL is required in production. PGlite is a development-only " +
        "backend and does not work in a production build. Provision Postgres " +
        "(Supabase or Neon), set DATABASE_URL, and run `npm run db:migrate`.",
    );
  }

  // Single-level path on purpose. PGlite creates its own directory but not
  // any parents, so ".data/level-ground" fails on a fresh clone with an opaque
  // "Failed query" wrapping an ENOENT — and creating the parent ourselves
  // means importing `fs`, which webpack then traces into the edge bundle for
  // instrumentation and refuses to resolve.
  const dataDir = process.env.PGLITE_PATH || "pglite-data";

  try {
    return await openPglite(dataDir);
  } catch (error) {
    /*
     * PGlite does not survive an unclean shutdown. Kill the dev server while
     * it is mid-write — Ctrl+C at the wrong moment, a crash, a rebuild — and
     * the data directory is left corrupt, after which every request fails with
     * "PGlite failed to initialize properly" until someone works out that they
     * need to delete a directory nobody told them about.
     *
     * This is a development scratch database holding nothing that cannot be
     * regenerated, so the right response to a corrupt one is to throw it away
     * and start again rather than to hand the developer an unexplained 500.
     * The warning is loud because silently losing local data would be worse
     * than the corruption.
     */
    console.warn(
      `[db] PGlite failed to open (${error instanceof Error ? error.message : error}). ` +
        `Discarding the corrupt development database at ${dataDir} and recreating it. ` +
        `Local sessions and transcripts are lost; nothing else is affected.`,
    );
    await rm(dataDir, { recursive: true, force: true });
    return openPglite(dataDir);
  }
}

async function openPglite(dataDir: string): Promise<Database> {
  const db = drizzlePglite(new PGlite(dataDir), { schema });
  for (const statement of DDL) {
    await db.execute(sql.raw(statement));
  }
  return db;
}

/**
 * Get the database, connecting on first use.
 *
 * PGlite needs roughly thirteen seconds to bring up its WASM runtime, so
 * `src/instrumentation.ts` calls this at server boot and every request after
 * that gets the resolved instance. The lazy path remains correct if warm-up
 * failed or was skipped.
 */
export async function getDb(): Promise<Database> {
  if (globalForDb.__levelGroundDb) return globalForDb.__levelGroundDb;
  if (!globalForDb.__levelGroundDbReady) {
    globalForDb.__levelGroundDbReady = connect().then(
      (db) => {
        globalForDb.__levelGroundDb = db;
        return db;
      },
      (error) => {
        // Clear the cached promise so a failed connect can be retried. Leaving
        // a rejected promise in place would fail every later request with the
        // original error and make the real cause impossible to see.
        globalForDb.__levelGroundDbReady = null;
        throw error;
      },
    );
  }
  return globalForDb.__levelGroundDbReady;
}

export { schema };
export * from "./schema";
