import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) throw new Error("DATABASE_URL is required");
const url = new URL(rawUrl);
const connection = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  multipleStatements: false,
});

const databaseName = "naijashop_migration_probe";
await connection.query(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\``);
await connection.changeUser({ database: databaseName });

const migrations = [
  "0000_initial_users.sql",
  "0001_business_platform.sql",
  "0002_onboarding_requests.sql",
];

try {
  for (const filename of migrations) {
    const sql = await readFile(resolve(process.cwd(), "drizzle", filename), "utf8");
    const statements = sql.split("--> statement-breakpoint").map(part => part.trim()).filter(Boolean);
    for (let index = 0; index < statements.length; index++) {
      try {
        await connection.query(statements[index]);
      } catch (error) {
        console.error(`Migration ${filename}, statement ${index + 1} of ${statements.length} failed:`, error);
        throw error;
      }
    }
    console.log(`Applied ${filename} (${statements.length} statements)`);
  }
  const [tables] = await connection.query("SHOW TABLES");
  console.log("Verified schema tables:", tables);
} finally {
  await connection.end();
}
