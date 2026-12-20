"use client";

import { useMemo, useSyncExternalStore } from "react";
import { MODELS } from "../lib/models";
import { analyseWorkload, getModel, topOptions } from "../lib/engine";
import type { QualityNeed, TaskType, WorkloadLine } from "../lib/types";
import LeverChart from "./LeverChart";

const STORAGE_KEY = "llm-cost-optimizer:workload:v1";

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    modelId: "openai-gpt-6.3-astra",
    requestsPerMonth: 40000,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good_enough",
    repeatedPrefixShare: 0.6,
    batchableShare: 0,
  },
  {
    id: "line-2",
    modelId: "openai-gpt-6.3-astra",
    requestsPerMonth: 200000,
    avgInputTokens: 500,
    avgOutputTokens: 20,
    taskType: "classification_extraction",
    quality: "cheapest",
    repeatedPrefixShare: 0.5,
    batchableShare: 1,
  },
];

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

const QUALITY_LABELS: Record<QualityNeed, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/* ---- saved form state (survives page reloads) ---- */
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSaved(lines: WorkloadLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage can be blocked (private mode). The form still works.
  }
  listeners.forEach((listener) => listener());
}

function parseSaved(raw: string | null): WorkloadLine[] {
  if (!raw) return DEFAULT_LINES;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || data.length === 0) return DEFAULT_LINES;
    const valid = data.every(
      (item) =>
        item &&
        typeof item === "object" &&
        MODELS.some((m) => m.id === (item as WorkloadLine).modelId),
    );
    return valid ? (data as WorkloadLine[]) : DEFAULT_LINES;
  } catch {
    return DEFAULT_LINES;
  }
}

/* ---- helpers ---- */
const toNumber = (value: string) => Math.max(0, Number(value) || 0);
const toShare = (value: string) => Math.min(100, toNumber(value)) / 100;

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
  }).format(value);
}

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-400 bg-white px-3 py-2 text-black";

export default function Calculator() {
  const saved = useSyncExternalStore(subscribe, readSaved, () => null);
  const lines = useMemo(() => parseSaved(saved), [saved]);
  const result = useMemo(() => analyseWorkload(lines), [lines]);

  function update(index: number, patch: Partial<WorkloadLine>) {
    writeSaved(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function addLine() {
    writeSaved([...lines, { ...DEFAULT_LINES[0], id: `line-${Date.now()}` }]);
  }

  function removeLine(index: number) {
    if (lines.length > 1) writeSaved(lines.filter((_, i) => i !== index));
  }

  return (
    <div className="mt-8 grid gap-8">
      <section aria-labelledby="workload-heading" className="grid gap-4">
        <h2 id="workload-heading" className="text-2xl font-semibold">
          Your workload
        </h2>

        {lines.map((line, index) => {
          const id = (name: string) => `${name}-${line.id}`;
          return (
            <fieldset
              key={line.id}
              className="grid gap-4 rounded-lg border border-zinc-300 p-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <legend className="px-2 text-sm font-medium">Line {index + 1}</legend>

              <div className="sm:col-span-2">
                <label htmlFor={id("model")} className="text-sm">
                  Current model
                </label>
                <select
                  id={id("model")}
                  className={inputClass}
                  value={line.modelId}
                  onChange={(e) => update(index, { modelId: e.target.value })}
                >
                  {MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={id("requests")} className="text-sm">
                  Requests per month
                </label>
                <input
                  id={id("requests")}
                  type="number"
                  min={0}
                  className={inputClass}
                  value={line.requestsPerMonth}
                  onChange={(e) => update(index, { requestsPerMonth: toNumber(e.target.value) })}
                />
              </div>

              <div>
                <label htmlFor={id("task")} className="text-sm">
                  Task type
                </label>
                <select
                  id={id("task")}
                  className={inputClass}
                  value={line.taskType}
                  onChange={(e) => update(index, { taskType: e.target.value as TaskType })}
                >
                  {Object.entries(TASK_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={id("input")} className="text-sm">
                  Avg input tokens
                </label>
                <input
                  id={id("input")}
                  type="number"
                  min={0}
                  className={inputClass}
                  value={line.avgInputTokens}
                  onChange={(e) => update(index, { avgInputTokens: toNumber(e.target.value) })}
                />
              </div>

              <div>
                <label htmlFor={id("output")} className="text-sm">
                  Avg output tokens
                </label>
                <input
                  id={id("output")}
                  type="number"
                  min={0}
                  className={inputClass}
                  value={line.avgOutputTokens}
                  onChange={(e) => update(index, { avgOutputTokens: toNumber(e.target.value) })}
                />
              </div>

              <div>
                <label htmlFor={id("quality")} className="text-sm">
                  Quality needed
                </label>
                <select
                  id={id("quality")}
                  className={inputClass}
                  value={line.quality}
                  onChange={(e) => update(index, { quality: e.target.value as QualityNeed })}
                >
                  {Object.entries(QUALITY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={id("prefix")} className="text-sm">
                  Repeated prefix (% of input)
                </label>
                <input
                  id={id("prefix")}
                  type="number"
                  min={0}
                  max={100}
                  className={inputClass}
                  value={Math.round(line.repeatedPrefixShare * 100)}
                  onChange={(e) => update(index, { repeatedPrefixShare: toShare(e.target.value) })}
                />
              </div>

              <div>
                <label htmlFor={id("batch")} className="text-sm">
                  Can wait 24h (% of requests)
                </label>
                <input
                  id={id("batch")}
                  type="number"
                  min={0}
                  max={100}
                  className={inputClass}
                  value={Math.round(line.batchableShare * 100)}
                  onChange={(e) => update(index, { batchableShare: toShare(e.target.value) })}
                />
              </div>

              {lines.length > 1 && (
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => removeLine(index)}
                    className="rounded-md border border-zinc-400 px-3 py-2 text-sm"
                  >
                    Remove line
                  </button>
                </div>
              )}
            </fieldset>
          );
        })}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={addLine}
            className="rounded-md bg-black px-4 py-2 text-sm text-white"
          >
            Add another line
          </button>
          <button
            type="button"
            onClick={() => writeSaved(DEFAULT_LINES)}
            className="rounded-md border border-zinc-400 px-4 py-2 text-sm"
          >
            Reset to example
          </button>
        </div>
      </section>

      <section aria-labelledby="results-heading" className="grid gap-4">
        <h2 id="results-heading" className="text-2xl font-semibold">
          Your savings
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-300 p-4">
            <p className="text-sm">Spend today</p>
            <p className="text-3xl font-bold">{money(result.currentMonthly)}/mo</p>
          </div>
          <div className="rounded-lg border border-zinc-300 p-4">
            <p className="text-sm">Optimised spend</p>
            <p className="text-3xl font-bold">{money(result.optimisedMonthly)}/mo</p>
          </div>
          <div className="rounded-lg border border-green-600 p-4">
            <p className="text-sm">Annual savings</p>
            <p className="text-3xl font-bold text-green-600">{money(result.annualSavings)}</p>
          </div>
        </div>

        {result.monthlySavings < 50 && (
          <p className="rounded-lg border border-zinc-300 p-4">
            Your setup is already efficient. We found under $50 a month in savings, and we
            will not invent more.
          </p>
        )}
        {result.monthlySavings > 1000 && (
          <p className="rounded-lg border border-green-600 p-4">
            You could save over $1,000 a month. Meterline can help you capture more of it.
          </p>
        )}

        <LeverChart byLever={result.byLever} />        
        <ul className="grid gap-3">
          {result.lines.map((line, index) => {
            const recommended = getModel(line.recommendedModelId);
            const routed = line.routedModelId ? getModel(line.routedModelId) : null;
            return (
              <li key={line.lineId} className="rounded-lg border border-zinc-300 p-4">
                <p className="font-medium">
                  Line {index + 1}: {getModel(line.currentModelId).name} →{" "}
                  {recommended.name}
                  {routed
                    ? `, with ${Math.round(line.routedShare * 100)}% of easy requests routed to ${routed.name}`
                    : ""}
                </p>
                <p className="text-sm">
                  {money(line.costs.current)}/mo → {money(line.costs.afterCommitted)}/mo, saving{" "}
                  {money(line.savings.total)}/mo
                </p>
                                <ol className="mt-3 grid gap-2 text-sm">
                  {topOptions(lines[index]).map((option, rank) => (
                    <li key={option.modelId} className="rounded-md border border-zinc-300 p-2">
                      <span className="font-medium">
                        {rank + 1}. {getModel(option.modelId).name}
                      </span>{" "}
                      - {money(option.monthlyCost)}/mo, quality tier {option.tier}. {option.tradeOff}
                    </li>
                  ))}
                </ol>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}