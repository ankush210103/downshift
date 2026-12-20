import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";

/**
 * Abuse protection: per-IP rate limits and a hard daily spend cap on the LLM key.
 *
 * Both are enforced in Postgres (atomic functions in supabase/schema.sql) so
 * they hold across every serverless instance. Without a database they fall back
 * to per-instance memory, which is fine for local dev but documented as weaker.
 */

/** Hash IPs before storing them: we need a stable key, not the address. */
export function ipKey(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "downshift";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

const memoryHits = new Map<string, { count: number; resetAt: number }>();

/** Returns true if the request is allowed. */
export async function rateLimit(
  bucket: string,
  ip: string,
  max: number,
  windowSeconds: number,
): Promise<boolean> {
  const key = `${bucket}:${ipKey(ip)}`;
  if (db) {
    try {
      return await db.rpc<boolean>("hit_rate_limit", {
        p_key: key,
        p_max: max,
        p_window_seconds: windowSeconds,
      });
    } catch (err) {
      console.error("rate limit check failed, falling back to memory", err);
    }
  }
  const now = Date.now();
  const entry = memoryHits.get(key);
  if (!entry || entry.resetAt < now) {
    memoryHits.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

/** Hard cap on what all visitors together can spend on the LLM key per UTC day. */
export const DAILY_LLM_CAP_USD = Number(process.env.LLM_DAILY_CAP_USD ?? "4");

let memorySpend = { day: "", microUsd: 0 };

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Reserve the worst-case cost of a call before making it. If the reservation
 * would cross the cap, refuse. Reserving the maximum (not the expected) cost is
 * what makes the cap hard: concurrent requests can't overshoot it.
 */
export async function reserveLlmSpend(worstCaseUsd: number): Promise<boolean> {
  const micro = Math.ceil(worstCaseUsd * 1_000_000);
  const capMicro = Math.floor(DAILY_LLM_CAP_USD * 1_000_000);
  if (db) {
    try {
      return await db.rpc<boolean>("reserve_llm_spend", {
        p_day: today(),
        p_micro_usd: micro,
        p_cap_micro_usd: capMicro,
      });
    } catch (err) {
      // Fail closed: if we can't check the budget, we don't spend.
      console.error("spend cap check failed", err);
      return false;
    }
  }
  if (memorySpend.day !== today()) memorySpend = { day: today(), microUsd: 0 };
  if (memorySpend.microUsd + micro > capMicro) return false;
  memorySpend.microUsd += micro;
  return true;
}

/** Give back the unused part of a reservation once the real usage is known. */
export async function refundLlmSpend(unusedUsd: number): Promise<void> {
  const micro = Math.floor(unusedUsd * 1_000_000);
  if (micro <= 0) return;
  if (db) {
    try {
      await db.rpc("refund_llm_spend", { p_day: today(), p_micro_usd: micro });
    } catch (err) {
      console.error("spend refund failed (cap stays conservative)", err);
    }
    return;
  }
  if (memorySpend.day === today()) memorySpend.microUsd = Math.max(0, memorySpend.microUsd - micro);
}
