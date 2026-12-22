// Loads server secrets from a file in the app folder when the host did not inject them.
// Shared hosts (cPanel / Passenger) sometimes keep running an old process after the
// environment-variable screen is saved, e.g. when the app lock cannot be acquired.
// A `.env.server` file uploaded next to package.json avoids depending on that screen.
// Variables already set by the host always win: this only fills in what is missing.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const ENV_FILES = [".env.server", ".env.production", ".env.local", ".env"];

let loaded = false;
let loadedFrom: string[] = [];

function candidateDirs() {
  const cwd = process.cwd();
  // Passenger usually starts in the app root, but the entry file lives in .output/server.
  return [...new Set([cwd, path.resolve(cwd, ".."), path.resolve(cwd, "..", "..")])];
}

export function ensureServerEnv() {
  if (loaded) return loadedFrom;
  loaded = true;

  for (const dir of candidateDirs()) {
    for (const name of ENV_FILES) {
      const file = path.join(dir, name);
      if (!existsSync(file)) continue;
      try {
        const values = parseEnv(readFileSync(file, "utf8"));
        for (const [key, value] of Object.entries(values)) {
          if (process.env[key] === undefined || process.env[key] === "") process.env[key] = value;
        }
        loadedFrom.push(file);
      } catch (error) {
        console.error(`[env] could not read ${file}`, error instanceof Error ? error.message : error);
      }
    }
    if (loadedFrom.length) break;
  }

  // The public Supabase URL and publishable key are baked into the build, so the server
  // can always fall back to them.
  const env = import.meta.env as Record<string, string | undefined>;
  process.env["SUPABASE_URL"] ||= env["VITE_SUPABASE_URL"] ?? "";
  process.env["SUPABASE_PUBLISHABLE_KEY"] ||= env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "";

  if (loadedFrom.length) console.log(`[env] loaded server variables from ${loadedFrom.join(", ")}`);
  return loadedFrom;
}

export function serverEnvStatus() {
  ensureServerEnv();
  const names = [
    "SUPABASE_URL",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "BREVO_API_KEY",
  ] as const;
  return {
    filesLoaded: loadedFrom.map((file) => path.basename(file)),
    variables: Object.fromEntries(names.map((name) => [name, Boolean(process.env[name])])),
  };
}
