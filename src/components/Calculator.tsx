"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { MODELS, PROVIDER_LABELS } from "@/lib/engine/models";
import {
  PROVIDERS,
  QUALITY_LABELS,
  QUALITY_LEVELS,
  TASK_LABELS,
  TASK_TYPES,
  type WorkloadLine,
} from "@/lib/engine/types";
import type { InferableField, IntakeLine } from "@/lib/intake/schema";
import { defaultLine, encodeWorkload, isValidWorkload, MAX_LINES } from "@/lib/workload-core";

const STORAGE_KEY = "downshift:workload:v1";
const MAX_DESCRIPTION = 1_500;

type Inferred = Record<string, InferableField[]>;
interface Saved {
  lines: WorkloadLine[];
  inferred: Inferred;
  description: string;
}

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function Calculator() {
  const router = useRouter();
  const [lines, setLines] = useState<WorkloadLine[]>(() => [defaultLine()]);
  const [inferred, setInferred] = useState<Inferred>({});
  const [description, setDescription] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [intakeState, setIntakeState] = useState<
    { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; notes: string }
  >({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Restore form state after a reload. Runs once, on the client only.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Saved;
        if (isValidWorkload(saved.lines)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from storage
          setLines(saved.lines);
          setInferred(saved.inferred ?? {});
          setDescription(saved.description ?? "");
        }
      }
    } catch {
      // Corrupt storage: start fresh.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const saved: Saved = { lines, inferred, description };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [lines, inferred, description, loaded]);

  function updateLine(id: string, field: keyof WorkloadLine, value: WorkloadLine[keyof WorkloadLine]) {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
    // Once the user touches a value, it is theirs, not the AI's guess.
    setInferred((inf) => ({ ...inf, [id]: (inf[id] ?? []).filter((f) => f !== field) }));
  }

  async function runIntake() {
    setIntakeState({ kind: "loading" });
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
        signal: AbortSignal.timeout(30_000),
      });
      const data = (await res.json()) as
        | { ok: true; lines: IntakeLine[]; notes: string }
        | { ok: false; error: string };
      if (!data.ok) throw new Error(data.error);
      setLines(data.lines.map(stripInferred));
      setInferred(Object.fromEntries(data.lines.map((l) => [l.id, l.inferred])));
      setIntakeState({ kind: "done", notes: data.notes });
    } catch (err) {
      const message = err instanceof Error && err.name !== "TimeoutError" ? err.message : "The AI took too long.";
      setIntakeState({ kind: "error", message });
    }
  }

  async function calculate(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidWorkload(lines)) {
      setFormError("Some values are out of range. Check the highlighted fields.");
      return;
    }
    setFormError(null);
    setSubmitting(true);
    let id = `x.${encodeWorkload(lines)}`;
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) id = ((await res.json()) as { id: string }).id;
    } catch {
      // Offline or storage down: the self-contained URL still works.
    }
    router.push(`/r/${id}`);
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="intake-h" className="rounded-xl border border-border bg-surface p-5 shadow-sm">
        <h2 id="intake-h" className="text-lg font-semibold">
          Describe your workload in plain English
        </h2>
        <p className="mt-1 text-sm text-muted">
          We&apos;ll fill in the form below and mark every value we had to guess. Nothing is calculated until you
          review it.
        </p>
        <label htmlFor="desc" className="sr-only">
          Workload description
        </label>
        <textarea
          id="desc"
          value={description}
          maxLength={MAX_DESCRIPTION}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={EXAMPLE}
          rows={3}
          className="mt-3 w-full rounded-lg border border-border bg-background p-3 text-base"
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runIntake}
            disabled={description.trim().length < 10 || intakeState.kind === "loading"}
            className="rounded-lg bg-brand px-4 py-2 font-medium text-white hover:bg-brand-strong disabled:opacity-50"
          >
            {intakeState.kind === "loading" ? "Reading…" : "Fill the form for me"}
          </button>
          <button type="button" className="text-sm underline" onClick={() => setDescription(EXAMPLE)}>
            Use an example
          </button>
          <span className="ml-auto text-xs text-muted tabular">
            {description.length}/{MAX_DESCRIPTION}
          </span>
        </div>
        <div aria-live="polite" className="mt-3 text-sm">
          {intakeState.kind === "error" && (
            <p role="alert" className="rounded-lg bg-warn-bg p-3 text-warn-fg">
              {intakeState.message} No problem: fill in the form below by hand. It works the same.
            </p>
          )}
          {intakeState.kind === "done" && (
            <p className="rounded-lg bg-brand-soft p-3">
              <strong>Review before calculating.</strong> {intakeState.notes} Values marked{" "}
              <InferredBadge /> are our guesses.
            </p>
          )}
        </div>
      </section>

      <form onSubmit={calculate} aria-labelledby="form-h" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="form-h" className="text-lg font-semibold">
            Your workload
          </h2>
          <span className="text-sm text-muted">Saved in this browser</span>
        </div>
        {lines.map((line, i) => (
          <LineEditor
            key={line.id}
            index={i}
            line={line}
            inferred={inferred[line.id] ?? []}
            onChange={(field, value) => updateLine(line.id, field, value)}
            onRemove={lines.length > 1 ? () => setLines((ls) => ls.filter((l) => l.id !== line.id)) : undefined}
          />
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={lines.length >= MAX_LINES}
            onClick={() =>
              setLines((ls) => [
                ...ls,
                defaultLine({ label: "Nightly batch job", taskType: "summarisation", batchableShare: 1, cachedPrefixShare: 0.2 }),
              ])
            }
            className="rounded-lg border border-border bg-surface px-4 py-2 font-medium hover:bg-background disabled:opacity-50"
          >
            + Add another workload
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="ml-auto rounded-lg bg-brand px-6 py-3 text-lg font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {submitting ? "Calculating…" : "Show my savings"}
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-sm text-warn-fg">
            {formError}
          </p>
        )}
      </form>
    </div>
  );
}

function stripInferred(l: IntakeLine): WorkloadLine {
  const { inferred, ...line } = l;
  void inferred;
  return line;
}

function InferredBadge() {
  return (
    <span className="ml-1 inline-flex items-center rounded bg-warn-bg px-1.5 py-0.5 text-xs font-medium text-warn-fg">
      AI guess
    </span>
  );
}

const inputCls =
  "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-base invalid:border-red-600";

function LineEditor(props: {
  index: number;
  line: WorkloadLine;
  inferred: InferableField[];
  onChange: (field: keyof WorkloadLine, value: WorkloadLine[keyof WorkloadLine]) => void;
  onRemove?: () => void;
}) {
  const { line, inferred, onChange, onRemove, index } = props;
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;
  const flag = (f: InferableField) => (inferred.includes(f) ? <InferredBadge /> : null);
  const num = (f: keyof WorkloadLine, v: string) => onChange(f, v === "" ? 0 : Math.round(Number(v)));

  return (
    <fieldset className="rounded-xl border border-border bg-surface p-5 shadow-sm">
      <legend className="sr-only">Workload {index + 1}</legend>
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <label htmlFor={id("label")} className="text-sm font-medium">
            Workload name
          </label>
          <input
            id={id("label")}
            value={line.label}
            maxLength={80}
            onChange={(e) => onChange("label", e.target.value)}
            className={inputCls}
          />
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="mt-6 rounded-lg px-3 py-2 text-sm underline"
            aria-label={`Remove ${line.label || `workload ${index + 1}`}`}
          >
            Remove
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor={id("model")} className="text-sm font-medium">
            Current model {flag("modelId")}
          </label>
          <select
            id={id("model")}
            value={line.modelId}
            onChange={(e) => onChange("modelId", e.target.value)}
            className={inputCls}
          >
            {PROVIDERS.map((p) => (
              <optgroup key={p} label={PROVIDER_LABELS[p]}>
                {MODELS.filter((m) => m.provider === p).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id("task")} className="text-sm font-medium">
            Task type {flag("taskType")}
          </label>
          <select
            id={id("task")}
            value={line.taskType}
            onChange={(e) => onChange("taskType", e.target.value)}
            className={inputCls}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id("quality")} className="text-sm font-medium">
            Quality requirement {flag("quality")}
          </label>
          <select
            id={id("quality")}
            value={line.quality}
            onChange={(e) => onChange("quality", e.target.value)}
            className={inputCls}
          >
            {QUALITY_LEVELS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_LABELS[q]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id("req")} className="text-sm font-medium">
            Requests per month {flag("requestsPerMonth")}
          </label>
          <input
            id={id("req")}
            type="number"
            inputMode="numeric"
            min={0}
            max={10_000_000_000}
            value={line.requestsPerMonth}
            onChange={(e) => num("requestsPerMonth", e.target.value)}
            className={`${inputCls} tabular`}
          />
        </div>
        <div>
          <label htmlFor={id("in")} className="text-sm font-medium">
            Avg input tokens / request {flag("avgInputTokens")}
          </label>
          <input
            id={id("in")}
            type="number"
            inputMode="numeric"
            min={1}
            max={100_000}
            value={line.avgInputTokens}
            onChange={(e) => num("avgInputTokens", e.target.value)}
            aria-describedby={id("tok-hint")}
            className={`${inputCls} tabular`}
          />
        </div>
        <div>
          <label htmlFor={id("out")} className="text-sm font-medium">
            Avg output tokens / request {flag("avgOutputTokens")}
          </label>
          <input
            id={id("out")}
            type="number"
            inputMode="numeric"
            min={1}
            max={100_000}
            value={line.avgOutputTokens}
            onChange={(e) => num("avgOutputTokens", e.target.value)}
            aria-describedby={id("tok-hint")}
            className={`${inputCls} tabular`}
          />
        </div>
        <ShareSlider
          id={id("cache")}
          label="Repeated prefix (system prompt, shared context)"
          hint="Share of input that is identical on every request. Needed for caching."
          value={line.cachedPrefixShare}
          badge={flag("cachedPrefixShare")}
          onChange={(v) => onChange("cachedPrefixShare", v)}
        />
        <ShareSlider
          id={id("batch")}
          label="Traffic that can wait up to 24 hours"
          hint="Nightly jobs, backfills, evals. Needed for batch pricing."
          value={line.batchableShare}
          badge={flag("batchableShare")}
          onChange={(v) => onChange("batchableShare", v)}
        />
      </div>
      <p id={id("tok-hint")} className="mt-3 text-xs text-muted">
        1 token ≈ ¾ of an English word. A page of text is about 500 tokens.
      </p>
    </fieldset>
  );
}

function ShareSlider(props: {
  id: string;
  label: string;
  hint: string;
  value: number;
  badge: React.ReactNode;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-medium">
        {props.label} {props.badge}
      </label>
      <div className="mt-2 flex items-center gap-3">
        <input
          id={props.id}
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(props.value * 100)}
          onChange={(e) => props.onChange(Number(e.target.value) / 100)}
          aria-describedby={`${props.id}-hint`}
          className="flex-1 accent-[var(--brand)]"
        />
        <output htmlFor={props.id} className="w-12 text-right tabular">
          {Math.round(props.value * 100)}%
        </output>
      </div>
      <p id={`${props.id}-hint`} className="mt-1 text-xs text-muted">
        {props.hint}
      </p>
    </div>
  );
}
