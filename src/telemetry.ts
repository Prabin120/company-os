import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { type CompanyOsConfig, getCompanyOsDir } from "./config.js";
import {
  type ModelTier,
  estimateIdleTokens,
  totalAllSuitesIdleTokens,
} from "./registry.js";

export type TelemetryEventType =
  | "sync"
  | "map"
  | "plan"
  | "worker"
  | "fast_path"
  | "safety_block";

export interface TelemetryEventInput {
  type: TelemetryEventType;
  taskId?: string;
  specialist?: string;
  tier?: ModelTier;
  inputTokens?: number;
  outputTokens?: number;
  mode?: "full" | "incremental";
  ruleId?: string;
  reason?: string;
  notes?: string;
}

export interface TelemetryEvent extends TelemetryEventInput {
  timestamp: string;
}

export interface TierRate {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
}

// Reference pricing per 1M tokens for relative savings benchmarking
export const TIER_REFERENCE_RATES: Record<ModelTier, TierRate> = {
  reasoning: { inputPerMillionUsd: 15, outputPerMillionUsd: 75 },
  balanced: { inputPerMillionUsd: 3, outputPerMillionUsd: 15 },
  fast: { inputPerMillionUsd: 0.25, outputPerMillionUsd: 1.25 },
};

const UNVAULTED_BLOATED_BASELINE_TOKENS = 15000;

export interface TelemetryReport {
  totalEvents: number;
  idleTokens: {
    currentEnabledTokens: number;
    allSuitesVaultTotal: number;
    vaultSavingsTokens: number;
    vaultSavingsPct: number;
    vsBloatedBaselinePct: number;
  };
  executionTokens: {
    totalInputTokens: number;
    totalOutputTokens: number;
    byTier: Record<ModelTier, { input: number; output: number; events: number }>;
    workerTokenSharePct: number;
    estimatedActualCostUsd: number;
    estimatedAllReasoningCostUsd: number;
    estimatedCostSavingsPct: number;
  };
  operations: {
    fullMaps: number;
    incrementalMaps: number;
    fastPathCount: number;
    planRuns: number;
    workerRuns: number;
    safetyBlocks: number;
  };
}

function resolveLogFilePath(projectRoot: string, config?: CompanyOsConfig): string {
  const relOrAbs = config?.telemetry.logFile ?? ".company-os/telemetry/events.jsonl";
  if (path.isAbsolute(relOrAbs)) {
    return relOrAbs;
  }
  return path.join(projectRoot, relOrAbs);
}

export function logTelemetryEvent(
  projectRoot: string,
  event: TelemetryEventInput,
  config?: CompanyOsConfig,
): TelemetryEvent | null {
  if (config && !config.telemetry.enabled) {
    return null;
  }

  const logPath = resolveLogFilePath(projectRoot, config);
  mkdirSync(path.dirname(logPath), { recursive: true });

  const record: TelemetryEvent = {
    timestamp: new Date().toISOString(),
    ...event,
  };
  appendFileSync(logPath, `${JSON.stringify(record)}\n`, "utf8");
  return record;
}

export function readTelemetryEvents(
  projectRoot: string,
  config?: CompanyOsConfig,
): TelemetryEvent[] {
  const logPath = resolveLogFilePath(projectRoot, config);
  if (!existsSync(logPath)) {
    // Also check default path inside .company-os if custom absent
    const fallback = path.join(getCompanyOsDir(projectRoot), "telemetry", "events.jsonl");
    if (!existsSync(fallback)) {
      return [];
    }
    return parseJsonl(readFileSync(fallback, "utf8"));
  }
  return parseJsonl(readFileSync(logPath, "utf8"));
}

function parseJsonl(content: string): TelemetryEvent[] {
  const events: TelemetryEvent[] = [];
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    try {
      const parsed = JSON.parse(trimmed) as TelemetryEvent;
      if (parsed && typeof parsed.type === "string") {
        events.push(parsed);
      }
    } catch {
      // Skip malformed line safely
    }
  }
  return events;
}

function calculateCostUsd(inputTokens: number, outputTokens: number, tier: ModelTier): number {
  const rate = TIER_REFERENCE_RATES[tier];
  return (
    (inputTokens / 1_000_000) * rate.inputPerMillionUsd +
    (outputTokens / 1_000_000) * rate.outputPerMillionUsd
  );
}

export function generateTelemetryReport(
  projectRoot: string,
  config: CompanyOsConfig,
): TelemetryReport {
  const events = readTelemetryEvents(projectRoot, config);

  const currentEnabledTokens = estimateIdleTokens(config.enabledSuites);
  const allSuitesVaultTotal = totalAllSuitesIdleTokens();
  const vaultSavingsTokens = Math.max(0, allSuitesVaultTotal - currentEnabledTokens);
  const vaultSavingsPct =
    allSuitesVaultTotal > 0
      ? Number(((vaultSavingsTokens / allSuitesVaultTotal) * 100).toFixed(1))
      : 0;
  const vsBloatedBaselinePct = Number(
    (
      ((UNVAULTED_BLOATED_BASELINE_TOKENS - currentEnabledTokens) /
        UNVAULTED_BLOATED_BASELINE_TOKENS) *
      100
    ).toFixed(1),
  );

  const byTier: Record<ModelTier, { input: number; output: number; events: number }> = {
    reasoning: { input: 0, output: 0, events: 0 },
    balanced: { input: 0, output: 0, events: 0 },
    fast: { input: 0, output: 0, events: 0 },
  };

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let workerInputOutputTokens = 0;
  let estimatedActualCostUsd = 0;
  let estimatedAllReasoningCostUsd = 0;

  let fullMaps = 0;
  let incrementalMaps = 0;
  let fastPathCount = 0;
  let planRuns = 0;
  let workerRuns = 0;
  let safetyBlocks = 0;

  for (const ev of events) {
    if (ev.type === "map") {
      if (ev.mode === "incremental") incrementalMaps += 1;
      else fullMaps += 1;
    } else if (ev.type === "fast_path") {
      fastPathCount += 1;
    } else if (ev.type === "plan") {
      planRuns += 1;
    } else if (ev.type === "worker") {
      workerRuns += 1;
    } else if (ev.type === "safety_block") {
      safetyBlocks += 1;
    }

    const input = typeof ev.inputTokens === "number" && ev.inputTokens > 0 ? ev.inputTokens : 0;
    const output = typeof ev.outputTokens === "number" && ev.outputTokens > 0 ? ev.outputTokens : 0;
    if (input > 0 || output > 0) {
      const tier: ModelTier =
        ev.tier === "reasoning" || ev.tier === "balanced" || ev.tier === "fast"
          ? ev.tier
          : ev.type === "plan"
            ? "reasoning"
            : ev.type === "fast_path"
              ? "fast"
              : "balanced";

      byTier[tier].input += input;
      byTier[tier].output += output;
      byTier[tier].events += 1;

      totalInputTokens += input;
      totalOutputTokens += output;

      if (tier === "balanced" || tier === "fast") {
        workerInputOutputTokens += input + output;
      }

      estimatedActualCostUsd += calculateCostUsd(input, output, tier);
      estimatedAllReasoningCostUsd += calculateCostUsd(input, output, "reasoning");
    }
  }

  const grandTotalTokens = totalInputTokens + totalOutputTokens;
  const workerTokenSharePct =
    grandTotalTokens > 0
      ? Number(((workerInputOutputTokens / grandTotalTokens) * 100).toFixed(1))
      : 0;
  const estimatedCostSavingsPct =
    estimatedAllReasoningCostUsd > 0
      ? Number(
          (
            ((estimatedAllReasoningCostUsd - estimatedActualCostUsd) /
              estimatedAllReasoningCostUsd) *
            100
          ).toFixed(1),
        )
      : 0;

  return {
    totalEvents: events.length,
    idleTokens: {
      currentEnabledTokens,
      allSuitesVaultTotal,
      vaultSavingsTokens,
      vaultSavingsPct,
      vsBloatedBaselinePct,
    },
    executionTokens: {
      totalInputTokens,
      totalOutputTokens,
      byTier,
      workerTokenSharePct,
      estimatedActualCostUsd: Number(estimatedActualCostUsd.toFixed(4)),
      estimatedAllReasoningCostUsd: Number(estimatedAllReasoningCostUsd.toFixed(4)),
      estimatedCostSavingsPct,
    },
    operations: {
      fullMaps,
      incrementalMaps,
      fastPathCount,
      planRuns,
      workerRuns,
      safetyBlocks,
    },
  };
}

export function formatTelemetryReport(report: TelemetryReport): string {
  return [
    "Company OS Telemetry Report",
    "===========================",
    `Idle Prompt Overhead: ${report.idleTokens.currentEnabledTokens} tokens (saves ${report.idleTokens.vaultSavingsTokens} vs. full vault [${report.idleTokens.vaultSavingsPct}%], ${report.idleTokens.vsBloatedBaselinePct}% vs. 15k baseline)`,
    `Logged Events: ${report.totalEvents} (maps: ${report.operations.fullMaps} full / ${report.operations.incrementalMaps} incremental, plans: ${report.operations.planRuns}, workers: ${report.operations.workerRuns}, fast-path: ${report.operations.fastPathCount}, safety blocks: ${report.operations.safetyBlocks})`,
    `Execution Tokens: ${report.executionTokens.totalInputTokens} input / ${report.executionTokens.totalOutputTokens} output`,
    `Worker Tier Share (balanced+fast): ${report.executionTokens.workerTokenSharePct}%`,
    `Estimated Cost: $${report.executionTokens.estimatedActualCostUsd.toFixed(4)} vs. $${report.executionTokens.estimatedAllReasoningCostUsd.toFixed(4)} all-reasoning (${report.executionTokens.estimatedCostSavingsPct}% savings)`,
  ].join("\n");
}
