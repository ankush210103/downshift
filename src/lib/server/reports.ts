import "server-only";
import { randomBytes } from "node:crypto";
import type { WorkloadLine } from "../engine/types";
import { decodeWorkload, encodeWorkload, workloadSchema } from "../workload";
import { db } from "./db";

/**
 * Report storage. A report stores only the workload *inputs*, never the email
 * or company: those live in the leads table, linked by report id. Because the
 * engine is deterministic, the public page recomputes the report from inputs.
 *
 * Two id formats:
 *   - "abc123xyz0"   short id, row in Postgres (when a database is configured)
 *   - "x.<base64>"   self-contained: the workload is encoded in the URL itself
 *
 * The second keeps sharing working with no backend, and is the fallback if the
 * database is down when a report is saved.
 */
const ID_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

function shortId(): string {
  const bytes = randomBytes(10);
  return Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

export async function saveReport(lines: WorkloadLine[]): Promise<string> {
  if (db) {
    const id = shortId();
    try {
      await db.insert("reports", { id, workload: lines });
      return id;
    } catch (err) {
      console.error("report insert failed, using URL-encoded id", err);
    }
  }
  return `x.${encodeWorkload(lines)}`;
}

export async function loadReport(id: string): Promise<WorkloadLine[] | null> {
  if (id.startsWith("x.")) return decodeWorkload(id.slice(2));
  if (!db || !/^[a-z0-9]{10}$/.test(id)) return null;
  try {
    const row = await db.selectOne<{ workload: unknown }>("reports", "id", id, "workload");
    if (!row) return null;
    const parsed = workloadSchema.safeParse(row.workload);
    return parsed.success ? parsed.data : null;
  } catch (err) {
    console.error("report load failed", err);
    return null;
  }
}
