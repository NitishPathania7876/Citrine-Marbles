import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const MIGRATIONS_DIR = resolve(ROOT, "apps/server/migrations");
const RAW_ENDPOINT = (process.env.DATABASE_URL || process.env.SKYBASE_DB_ENDPOINT || "http://127.0.0.1:8080").trim();
const ENDPOINT = RAW_ENDPOINT.replace(/^libsql:\/\//i, "https://").replace(/\/+$/, "");
const TOKEN = process.env.DATABASE_AUTH_TOKEN || process.env.SKYBASE_DB_AUTH_TOKEN || process.env.SKYBASE_DB_TOKEN || "";
const NAMESPACE = process.env.DATABASE_NAMESPACE || process.env.SKYBASE_DB_NAMESPACE || "local";

async function pipeline(requests) {
  const headers = { "Content-Type": "application/json" };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  if (NAMESPACE) headers["x-namespace"] = NAMESPACE;

  const response = await fetch(`${ENDPOINT}/v2/pipeline`, {
    method: "POST",
    headers,
    body: JSON.stringify({ requests })
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${ENDPOINT}: ${text}`);
  }

  const payload = JSON.parse(text);
  for (const result of payload.results ?? []) {
    if (result.type === "error") {
      throw new Error(result.error?.message || JSON.stringify(result.error));
    }
  }
  return payload;
}

async function waitForDb(retries = 20) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await pipeline([{ type: "execute", stmt: { sql: "SELECT 1 AS ok" } }, { type: "close" }]);
      return;
    } catch (error) {
      if (attempt === retries) throw error;
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 1000));
    }
  }
}

async function main() {
  await waitForDb();

  await pipeline([
    {
      type: "execute",
      stmt: {
        sql: "CREATE TABLE IF NOT EXISTS _local_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
      }
    },
    { type: "close" }
  ]);

  const appliedPayload = await pipeline([
    { type: "execute", stmt: { sql: "SELECT name FROM _local_migrations" } },
    { type: "close" }
  ]);
  const applied = new Set(
    (appliedPayload.results?.[0]?.response?.result?.rows ?? []).map((row) => row?.[0]?.value).filter(Boolean)
  );

  const files = (await readdir(MIGRATIONS_DIR)).filter((name) => name.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`[migrate] skip ${file} (already applied)`);
      continue;
    }
    const sql = await readFile(resolve(MIGRATIONS_DIR, file), "utf8");
    await pipeline([
      { type: "sequence", sql },
      {
        type: "execute",
        stmt: {
          sql: "INSERT INTO _local_migrations (name) VALUES (?)",
          args: [{ type: "text", value: file }]
        }
      },
      { type: "close" }
    ]);
    console.log(`[migrate] applied ${file}`);
  }

  console.log("[migrate] all migrations up to date");
}

main().catch((error) => {
  console.error("[migrate] failed:", error);
  process.exit(1);
});
