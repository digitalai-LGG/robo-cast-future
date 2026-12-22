import { createFileRoute } from "@tanstack/react-router";

// Deployment check: reports which server variables are present (true/false only, never
// their values) and whether the server can reach Supabase.
export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const { serverEnvStatus } = await import("@/lib/server-env.server");
        const env = serverEnvStatus();

        let supabase: { reachable: boolean; status?: number; error?: string } = {
          reachable: false,
        };
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (url && key) {
          try {
            const response = await fetch(`${url}/rest/v1/site_settings?select=key&limit=1`, {
              headers: { apikey: key },
              signal: AbortSignal.timeout(10_000),
            });
            supabase = { reachable: response.ok, status: response.status };
          } catch (error) {
            supabase = {
              reachable: false,
              error: error instanceof Error ? error.message : String(error),
            };
          }
        }

        return Response.json(
          { ok: supabase.reachable, node: process.version, ...env, supabase },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
