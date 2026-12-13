#!/usr/bin/env node
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { configExists, loadConfig } from "./config.js";
import { type SafetyDecision, evaluateToolPayload } from "./safety.js";
import { logTelemetryEvent } from "./telemetry.js";

export interface HookRunResult {
  exitCode: number;
  stderr: string;
  decision?: SafetyDecision;
}

export function runSafetyHookFromString(
  rawStdin: string,
  cwd: string = process.cwd(),
): HookRunResult {
  const trimmed = rawStdin.trim();
  if (trimmed.length === 0) {
    return {
      exitCode: 0,
      stderr: "",
    };
  }

  let payload: unknown;
  try {
    payload = JSON.parse(trimmed);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      exitCode: 2,
      stderr: `[Company OS Safety Hook] BLOCKED: Invalid JSON on PreToolUse stdin (${message}).\n`,
    };
  }

  const projectConfig = configExists(cwd) ? loadConfig(cwd) : undefined;
  const decision = evaluateToolPayload(payload, cwd, projectConfig);

  if (decision.action === "block") {
    if (projectConfig?.telemetry.enabled) {
      try {
        logTelemetryEvent(cwd, {
          type: "safety_block",
          ruleId: decision.ruleId,
          reason: decision.reason,
        });
      } catch {
        // Never fail safety blocking because telemetry failed
      }
    }

    const lines = [
      `[Company OS Safety Hook] BLOCKED (${decision.ruleId})`,
      `Reason: ${decision.reason}`,
    ];
    if (decision.remediation) {
      lines.push(`Action required: ${decision.remediation}`);
    }
    return {
      exitCode: 2,
      stderr: `${lines.join("\n")}\n`,
      decision,
    };
  }

  return {
    exitCode: 0,
    stderr: "",
    decision,
  };
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  try {
    const thisFile = realpathSync(fileURLToPath(import.meta.url));
    const entryFile = realpathSync(path.resolve(entry));
    return thisFile === entryFile;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  const raw = readFileSync(0, "utf8");
  const result = runSafetyHookFromString(raw, process.cwd());
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  process.exit(result.exitCode);
}
