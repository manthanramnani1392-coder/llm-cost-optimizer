import { z } from "zod";
import { MODELS } from "./models";
import type { WorkloadLine } from "./types";

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

const share = z.number().min(0).max(1);

export const IntakeLineSchema = z.object({
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().min(0).max(1_000_000_000),
  avgInputTokens: z.number().min(0).max(1_000_000),
  avgOutputTokens: z.number().min(0).max(1_000_000),
  taskType: z.enum([
    "chat",
    "classification_extraction",
    "summarisation",
    "code_generation",
    "rag_qa",
    "agentic",
  ]),
  quality: z.enum(["frontier", "good_enough", "cheapest"]),
  repeatedPrefixShare: share,
  batchableShare: share,
  /** Names of the fields the AI guessed instead of reading from the text. */
  inferredFields: z.array(z.string()).default([]),
});

export const IntakeSchema = z.object({
  lines: z.array(IntakeLineSchema).min(1).max(5),
});

export type IntakeLine = z.infer<typeof IntakeLineSchema>;

export type IntakeResult =
  | { ok: true; lines: IntakeLine[] }
  | { ok: false; error: string };

/** Removes a ```json fence if the model wrapped its answer in one. */
function stripFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

/** Turns the raw text returned by the model into checked workload lines. */
export function parseIntake(raw: string): IntakeResult {
  let data: unknown;
  try {
    data = JSON.parse(stripFences(raw));
  } catch {
    return { ok: false, error: "The AI did not return valid JSON." };
  }
  const parsed = IntakeSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: "The AI answer did not match the expected format." };
  }
  return { ok: true, lines: parsed.data.lines };
}

/** Converts a checked intake line into a line the cost engine can use. */
export function toWorkloadLine(line: IntakeLine, index: number): WorkloadLine {
  const { inferredFields: _inferred, ...rest } = line;
  void _inferred;
  return { ...rest, id: `ai-line-${index + 1}-${Date.now()}` };
}