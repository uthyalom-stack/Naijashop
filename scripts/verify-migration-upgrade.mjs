import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required for migration upgrade verification.");

const sourceFolder = resolve("drizzle");
const baselineFolder = await mkdtemp(join(tmpdir(), "naijashop-drizzle-baseline-"));
const client = postgres(connectionString, { max: 1, prepare: false });

try {
  await cp(sourceFolder, baselineFolder, { recursive: true });
  const journalPath = join(baselineFolder, "meta", "_journal.json");
  const journal = JSON.parse(await readFile(journalPath, "utf8"));
  const latest = Math.max(...journal.entries.map(entry => entry.idx));
  journal.entries = journal.entries.filter(entry => entry.idx < latest);
  await writeFile(journalPath, JSON.stringify(journal, null, 2) + "\n");

  // Build a database at the previous release's migration level, then upgrade it
  // using the complete current migration journal exactly as an existing tenant DB would.
  await migrate(drizzle(client), { migrationsFolder: baselineFolder });
  await migrate(drizzle(client), { migrationsFolder: sourceFolder });

  const columns = await client`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (table_name, column_name) IN (
        ('users', 'accountStatus'),
        ('businesses', 'description'),
        ('businesses', 'operatingInfo'),
        ('businesses', 'serviceLocations'),
        ('onboardingDrafts', 'description'),
        ('onboardingDrafts', 'operatingInfo'),
        ('onboardingDrafts', 'serviceLocations'),
        ('onboardingRequests', 'description'),
        ('onboardingRequests', 'operatingInfo'),
        ('onboardingRequests', 'serviceLocations')
      )
  `;
  if (columns.length !== 10) {
    throw new Error(`Expected all 10 Phase 1 upgrade columns, found ${columns.length}.`);
  }
  process.stdout.write("Existing-database migration upgrade verified.\n");
} finally {
  await client.end();
  await rm(baselineFolder, { recursive: true, force: true });
}
