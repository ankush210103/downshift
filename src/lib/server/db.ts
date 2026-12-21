import "server-only";

/**
 * Minimal Supabase (PostgREST) client over fetch. We need four calls, so a
 * dependency-free wrapper beats pulling supabase-js into the server bundle.
 *
 * When SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set, `db` is null and
 * callers fall back to in-memory behaviour (local dev, preview deploys).
 */
export interface Db {
  insert(table: string, row: Record<string, unknown>): Promise<void>;
  selectOne<T>(table: string, column: string, value: string, columns: string): Promise<T | null>;
  rpc<T>(fn: string, args: Record<string, unknown>): Promise<T>;
}

function createDb(url: string, key: string): Db {
  // Accept the project URL with or without the REST path (Supabase shows both forms).
  const origin = url.trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  const base = `${origin}/rest/v1`;
  // Legacy service_role keys are JWTs and also go in Authorization. New-style
  // secret keys (sb_secret_...) are not JWTs and belong only in the apikey header.
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
  };

  async function call(path: string, init: RequestInit): Promise<Response> {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: { ...headers, ...init.headers },
      signal: AbortSignal.timeout(5_000),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Supabase ${init.method ?? "GET"} ${path} failed: ${res.status} ${await res.text()}`);
    }
    return res;
  }

  return {
    async insert(table, row) {
      await call(`/${table}`, {
        method: "POST",
        body: JSON.stringify(row),
        headers: { Prefer: "return=minimal" },
      });
    },
    async selectOne(table, column, value, columns) {
      const q = `/${table}?${column}=eq.${encodeURIComponent(value)}&select=${columns}&limit=1`;
      const rows = (await (await call(q, { method: "GET" })).json()) as unknown[];
      return (rows[0] as never) ?? null;
    },
    async rpc(fn, args) {
      const res = await call(`/rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });
      return (await res.json()) as never;
    },
  };
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const db: Db | null = url && key ? createDb(url, key) : null;
