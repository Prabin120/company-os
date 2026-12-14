import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PLAN_PLACEHOLDER_MARKER } from "./boardroom.js";
import type { CompanyOsConfig } from "./config.js";
import type { ApprovalMode, ModelTier } from "./registry.js";
import {
  type HighRiskCategory,
  detectHighRiskPaths,
  normalizePosixPath,
  validateCommand,
  validateFilePath,
} from "./safety.js";

export interface AdvisoryNoteEntry {
  specialist: string;
  round: number;
  briefWords: number;
  summary: string;
  knowledgeRefs?: string[];
}

export interface HandoffTask {
  id: string;
  title: string;
  tier: ModelTier;
  summary: string;
  targetFiles: string[];
  readOnlyFiles?: string[];
  knowledgeRefs?: string[];
  verificationCommand: string;
}

export interface HandoffWave {
  waveId: number;
  description?: string;
  tasks: HandoffTask[];
}

export interface HandoffContract {
  schemaVersion?: number;
  taskId: string;
  title: string;
  leadSpecialist: string;
  approvalMode?: ApprovalMode;
  fastPathEligible?: boolean;
  highRiskFlags?: HighRiskCategory[];
  advisoryNotes?: AdvisoryNoteEntry[];
  waves: HandoffWave[];
  verificationSummary?: string;
}

export interface ValidationIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
  path?: string;
  waveId?: number;
  taskId?: string;
}

export interface HandoffValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  detectedHighRiskFlags: HighRiskCategory[];
  declaredHighRiskFlags: HighRiskCategory[];
  effectiveApprovalRequired: boolean;
  stats: {
    totalWaves: number;
    totalTasks: number;
    totalTargetFiles: number;
    fastOrBalancedTasks: number;
    reasoningTasks: number;
  };
}

export const HANDOFF_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://company-os.dev/schemas/handoff.schema.json",
  title: "Company OS Execution Handoff Contract",
  type: "object",
  additionalProperties: false,
  required: ["taskId", "title", "leadSpecialist", "waves"],
  properties: {
    schemaVersion: { type: "integer", minimum: 1 },
    taskId: {
      type: "string",
      pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$",
      minLength: 1,
    },
    title: { type: "string", minLength: 1 },
    leadSpecialist: { type: "string", minLength: 1 },
    approvalMode: { type: "string", enum: ["manual", "auto"] },
    fastPathEligible: { type: "boolean" },
    highRiskFlags: {
      type: "array",
      items: {
        type: "string",
        enum: ["db_migration", "auth", "billing", "secrets", "infra", "custom"],
      },
    },
    advisoryNotes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["specialist", "round", "briefWords", "summary"],
        properties: {
          specialist: { type: "string", minLength: 1 },
          round: { type: "integer", minimum: 1, maximum: 1 },
          briefWords: { type: "integer", minimum: 0, maximum: 200 },
          summary: { type: "string", minLength: 1 },
          knowledgeRefs: {
            type: "array",
            items: { type: "string", minLength: 1 },
          },
        },
      },
    },
    waves: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["waveId", "tasks"],
        properties: {
          waveId: { type: "integer", minimum: 1 },
          description: { type: "string" },
          tasks: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              additionalProperties: false,
              required: [
                "id",
                "title",
                "tier",
                "summary",
                "targetFiles",
                "verificationCommand",
              ],
              properties: {
                id: { type: "string", minLength: 1 },
                title: { type: "string", minLength: 1 },
                tier: { type: "string", enum: ["reasoning", "balanced", "fast"] },
                summary: { type: "string", minLength: 1 },
                targetFiles: {
                  type: "array",
                  minItems: 1,
                  items: { type: "string", minLength: 1 },
                },
                readOnlyFiles: {
                  type: "array",
                  items: { type: "string", minLength: 1 },
                },
                knowledgeRefs: {
                  type: "array",
                  items: { type: "string", minLength: 1 },
                },
                verificationCommand: { type: "string", minLength: 1 },
              },
            },
          },
        },
      },
    },
    verificationSummary: { type: "string" },
  },
} as const;

const ALLOWED_ROOT_KEYS = new Set([
  "schemaVersion",
  "taskId",
  "title",
  "leadSpecialist",
  "approvalMode",
  "fastPathEligible",
  "highRiskFlags",
  "advisoryNotes",
  "waves",
  "verificationSummary",
]);

const VALID_TIERS = new Set<ModelTier>(["reasoning", "balanced", "fast"]);
const VALID_RISK_FLAGS = new Set<HighRiskCategory>([
  "db_migration",
  "auth",
  "billing",
  "secrets",
  "infra",
  "custom",
]);
const KEBAB_CASE_RX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function stripTrailingSlash(p: string): string {
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

function pathsConflictOrPrefix(a: string, b: string): "exact" | "prefix" | null {
  const normA = stripTrailingSlash(normalizePosixPath(a));
  const normB = stripTrailingSlash(normalizePosixPath(b));
  if (normA === normB) {
    return "exact";
  }
  if (normA.startsWith(`${normB}/`) || normB.startsWith(`${normA}/`)) {
    return "prefix";
  }
  return null;
}

export interface ValidateHandoffOptions {
  projectRoot?: string;
  config?: CompanyOsConfig;
  strict?: boolean;
}

export function validateHandoff(
  raw: unknown,
  options: ValidateHandoffOptions = {},
): HandoffValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const maxRounds = options.config?.boardroom.maxRoundsPerSpecialist ?? 1;
  const maxBriefWords = options.config?.boardroom.maxBriefWords ?? 200;

  if (!isPlainObject(raw)) {
    errors.push({
      severity: "error",
      code: "INVALID_ROOT_TYPE",
      message: "Handoff contract root must be a JSON object.",
    });
    return {
      valid: false,
      errors,
      warnings,
      detectedHighRiskFlags: [],
      declaredHighRiskFlags: [],
      effectiveApprovalRequired: true,
      stats: {
        totalWaves: 0,
        totalTasks: 0,
        totalTargetFiles: 0,
        fastOrBalancedTasks: 0,
        reasoningTasks: 0,
      },
    };
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_ROOT_KEYS.has(key)) {
      errors.push({
        severity: "error",
        code: "UNEXPECTED_ROOT_KEY",
        message: `Unexpected root key "${key}" in handoff.json.`,
        path: key,
      });
    }
  }

  if (!isNonEmptyString(raw.taskId) || !KEBAB_CASE_RX.test(raw.taskId)) {
    errors.push({
      severity: "error",
      code: "INVALID_TASK_ID",
      message: "`taskId` must be a non-empty kebab-case string (e.g. `add-billing-webhooks`).",
      path: "taskId",
    });
  }

  if (!isNonEmptyString(raw.title)) {
    errors.push({
      severity: "error",
      code: "MISSING_TITLE",
      message: "`title` must be a non-empty string.",
      path: "title",
    });
  }

  if (!isNonEmptyString(raw.leadSpecialist)) {
    errors.push({
      severity: "error",
      code: "MISSING_LEAD_SPECIALIST",
      message: "`leadSpecialist` must be a non-empty string.",
      path: "leadSpecialist",
    });
  }

  const effectiveConfigApprovalMode: ApprovalMode =
    options.config?.approvalMode ??
    (raw.approvalMode === "auto" || raw.approvalMode === "manual"
      ? raw.approvalMode
      : "manual");

  if (
    raw.approvalMode !== undefined &&
    raw.approvalMode !== "manual" &&
    raw.approvalMode !== "auto"
  ) {
    errors.push({
      severity: "error",
      code: "INVALID_APPROVAL_MODE",
      message: '`approvalMode` must be "manual" or "auto".',
      path: "approvalMode",
    });
  }

  const declaredHighRiskFlags: HighRiskCategory[] = [];
  if (raw.highRiskFlags !== undefined) {
    if (!Array.isArray(raw.highRiskFlags)) {
      errors.push({
        severity: "error",
        code: "INVALID_HIGH_RISK_FLAGS",
        message: "`highRiskFlags` must be an array.",
        path: "highRiskFlags",
      });
    } else {
      for (const flag of raw.highRiskFlags) {
        if (typeof flag !== "string" || !VALID_RISK_FLAGS.has(flag as HighRiskCategory)) {
          errors.push({
            severity: "error",
            code: "INVALID_HIGH_RISK_FLAG_VALUE",
            message: `Invalid highRiskFlags value "${String(flag)}".`,
            path: "highRiskFlags",
          });
        } else {
          declaredHighRiskFlags.push(flag as HighRiskCategory);
        }
      }
    }
  }

  // Boardroom Advisory Notes validation
  if (raw.advisoryNotes !== undefined) {
    if (!Array.isArray(raw.advisoryNotes)) {
      errors.push({
        severity: "error",
        code: "INVALID_ADVISORY_NOTES",
        message: "`advisoryNotes` must be an array.",
        path: "advisoryNotes",
      });
    } else {
      const seenSpecialists = new Set<string>();
      raw.advisoryNotes.forEach((note, idx) => {
        if (!isPlainObject(note)) {
          errors.push({
            severity: "error",
            code: "INVALID_ADVISORY_NOTE",
            message: `advisoryNotes[${idx}] must be an object.`,
            path: `advisoryNotes[${idx}]`,
          });
          return;
        }
        if (!isNonEmptyString(note.specialist)) {
          errors.push({
            severity: "error",
            code: "MISSING_ADVISORY_SPECIALIST",
            message: `advisoryNotes[${idx}].specialist must be a non-empty string.`,
            path: `advisoryNotes[${idx}].specialist`,
          });
        } else if (seenSpecialists.has(note.specialist)) {
          errors.push({
            severity: "error",
            code: "BOARDROOM_DUPLICATE_SPECIALIST",
            message: `Specialist "${note.specialist}" was consulted multiple times; max ${maxRounds} round per specialist is permitted.`,
            path: `advisoryNotes[${idx}].specialist`,
          });
        } else {
          seenSpecialists.add(note.specialist);
        }

        if (
          typeof note.round !== "number" ||
          !Number.isInteger(note.round) ||
          note.round < 1 ||
          note.round > maxRounds
        ) {
          errors.push({
            severity: "error",
            code: "BOARDROOM_MAX_ROUNDS_EXCEEDED",
            message: `advisoryNotes[${idx}].round must be an integer between 1 and ${maxRounds}.`,
            path: `advisoryNotes[${idx}].round`,
          });
        }

        if (
          typeof note.briefWords !== "number" ||
          !Number.isInteger(note.briefWords) ||
          note.briefWords < 0 ||
          note.briefWords > maxBriefWords
        ) {
          errors.push({
            severity: "error",
            code: "BOARDROOM_BRIEF_WORD_LIMIT",
            message: `advisoryNotes[${idx}].briefWords (${String(note.briefWords)}) exceeds the ${maxBriefWords}-word Boardroom brief limit.`,
            path: `advisoryNotes[${idx}].briefWords`,
          });
        }

        if (!isNonEmptyString(note.summary)) {
          errors.push({
            severity: "error",
            code: "MISSING_ADVISORY_SUMMARY",
            message: `advisoryNotes[${idx}].summary must be a non-empty string.`,
            path: `advisoryNotes[${idx}].summary`,
          });
        }
      });
    }
  }

  // Waves validation + Disjoint-file conflict checker + Safety integration
  const allTargetFiles: string[] = [];
  const seenTaskIds = new Set<string>();
  let totalTasks = 0;
  let fastOrBalancedTasks = 0;
  let reasoningTasks = 0;

  if (!Array.isArray(raw.waves) || raw.waves.length === 0) {
    errors.push({
      severity: "error",
      code: "MISSING_WAVES",
      message: "`waves` must be a non-empty array.",
      path: "waves",
    });
  } else {
    raw.waves.forEach((waveRaw, wIdx) => {
      if (!isPlainObject(waveRaw)) {
        errors.push({
          severity: "error",
          code: "INVALID_WAVE",
          message: `waves[${wIdx}] must be an object.`,
          path: `waves[${wIdx}]`,
        });
        return;
      }

      const expectedWaveId = wIdx + 1;
      const waveId =
        typeof waveRaw.waveId === "number" ? waveRaw.waveId : expectedWaveId;
      if (
        typeof waveRaw.waveId !== "number" ||
        !Number.isInteger(waveRaw.waveId) ||
        waveRaw.waveId !== expectedWaveId
      ) {
        errors.push({
          severity: "error",
          code: "INVALID_WAVE_ID",
          message: `waves[${wIdx}].waveId must be sequential integer ${expectedWaveId}.`,
          path: `waves[${wIdx}].waveId`,
          waveId,
        });
      }

      if (!Array.isArray(waveRaw.tasks) || waveRaw.tasks.length === 0) {
        errors.push({
          severity: "error",
          code: "EMPTY_WAVE_TASKS",
          message: `waves[${wIdx}].tasks must be a non-empty array.`,
          path: `waves[${wIdx}].tasks`,
          waveId,
        });
        return;
      }

      const waveParsedTasks: Array<{
        id: string;
        targetFiles: string[];
        readOnlyFiles: string[];
      }> = [];

      waveRaw.tasks.forEach((taskRaw, tIdx) => {
        totalTasks += 1;
        if (!isPlainObject(taskRaw)) {
          errors.push({
            severity: "error",
            code: "INVALID_TASK",
            message: `waves[${wIdx}].tasks[${tIdx}] must be an object.`,
            path: `waves[${wIdx}].tasks[${tIdx}]`,
            waveId,
          });
          return;
        }

        const taskId = isNonEmptyString(taskRaw.id)
          ? taskRaw.id
          : `wave-${waveId}-task-${tIdx + 1}`;
        if (!isNonEmptyString(taskRaw.id)) {
          errors.push({
            severity: "error",
            code: "MISSING_TASK_ID",
            message: `waves[${wIdx}].tasks[${tIdx}].id must be a non-empty string.`,
            path: `waves[${wIdx}].tasks[${tIdx}].id`,
            waveId,
          });
        } else if (seenTaskIds.has(taskRaw.id)) {
          errors.push({
            severity: "error",
            code: "DUPLICATE_TASK_ID",
            message: `Duplicate task id "${taskRaw.id}" across handoff waves.`,
            path: `waves[${wIdx}].tasks[${tIdx}].id`,
            waveId,
            taskId,
          });
        } else {
          seenTaskIds.add(taskRaw.id);
        }

        if (!isNonEmptyString(taskRaw.title)) {
          errors.push({
            severity: "error",
            code: "MISSING_TASK_TITLE",
            message: `Task "${taskId}" requires a non-empty title.`,
            waveId,
            taskId,
          });
        }

        if (
          typeof taskRaw.tier !== "string" ||
          !VALID_TIERS.has(taskRaw.tier as ModelTier)
        ) {
          errors.push({
            severity: "error",
            code: "INVALID_TASK_TIER",
            message: `Task "${taskId}" tier must be "reasoning", "balanced", or "fast".`,
            waveId,
            taskId,
          });
        } else if (taskRaw.tier === "reasoning") {
          reasoningTasks += 1;
        } else {
          fastOrBalancedTasks += 1;
        }

        if (!isNonEmptyString(taskRaw.summary)) {
          errors.push({
            severity: "error",
            code: "MISSING_TASK_SUMMARY",
            message: `Task "${taskId}" requires a non-empty summary.`,
            waveId,
            taskId,
          });
        }

        const targetFiles: string[] = [];
        if (!Array.isArray(taskRaw.targetFiles) || taskRaw.targetFiles.length === 0) {
          errors.push({
            severity: "error",
            code: "EMPTY_TARGET_FILES",
            message: `Task "${taskId}" must specify at least one file in targetFiles.`,
            waveId,
            taskId,
          });
        } else {
          for (const tf of taskRaw.targetFiles) {
            if (!isNonEmptyString(tf)) {
              errors.push({
                severity: "error",
                code: "INVALID_TARGET_FILE",
                message: `Task "${taskId}" contains an empty targetFiles entry.`,
                waveId,
                taskId,
              });
              continue;
            }
            const normalized = normalizePosixPath(tf);
            targetFiles.push(normalized);
            allTargetFiles.push(normalized);

            const pathSafety = validateFilePath(
              normalized,
              "write",
              options.projectRoot,
              options.config,
            );
            if (pathSafety.action === "block") {
              errors.push({
                severity: "error",
                code: "BLOCKED_SENSITIVE_TARGET_FILE",
                message: `Task "${taskId}" targetFile "${tf}" is blocked: ${pathSafety.reason}`,
                path: tf,
                waveId,
                taskId,
              });
            }
          }
        }

        const readOnlyFiles: string[] = [];
        if (taskRaw.readOnlyFiles !== undefined) {
          if (!Array.isArray(taskRaw.readOnlyFiles)) {
            errors.push({
              severity: "error",
              code: "INVALID_READ_ONLY_FILES",
              message: `Task "${taskId}" readOnlyFiles must be an array.`,
              waveId,
              taskId,
            });
          } else {
            for (const rf of taskRaw.readOnlyFiles) {
              if (isNonEmptyString(rf)) {
                readOnlyFiles.push(normalizePosixPath(rf));
              }
            }
          }
        }

        if (!isNonEmptyString(taskRaw.verificationCommand)) {
          errors.push({
            severity: "error",
            code: "MISSING_VERIFICATION_COMMAND",
            message: `Task "${taskId}" must specify a non-empty verificationCommand.`,
            waveId,
            taskId,
          });
        } else {
          const cmdSafety = validateCommand(
            taskRaw.verificationCommand,
            options.config,
          );
          if (cmdSafety.action === "block") {
            errors.push({
              severity: "error",
              code: "BLOCKED_VERIFICATION_COMMAND",
              message: `Task "${taskId}" verificationCommand is hard-blocked (${cmdSafety.ruleId}): ${cmdSafety.reason}`,
              waveId,
              taskId,
            });
          }
        }

        waveParsedTasks.push({ id: taskId, targetFiles, readOnlyFiles });
      });

      // Disjoint-file conflict check across all pairs of tasks in this wave
      for (let i = 0; i < waveParsedTasks.length; i += 1) {
        for (let j = i + 1; j < waveParsedTasks.length; j += 1) {
          const taskA = waveParsedTasks[i]!;
          const taskB = waveParsedTasks[j]!;

          // Write-write conflicts
          for (const fileA of taskA.targetFiles) {
            for (const fileB of taskB.targetFiles) {
              const conflict = pathsConflictOrPrefix(fileA, fileB);
              if (conflict === "exact") {
                errors.push({
                  severity: "error",
                  code: "DISJOINT_WRITE_CONFLICT",
                  message: `Wave ${waveId}: tasks "${taskA.id}" and "${taskB.id}" both write to "${fileA}". Split into separate waves or disjoint files.`,
                  path: fileA,
                  waveId,
                  taskId: taskB.id,
                });
              } else if (conflict === "prefix") {
                errors.push({
                  severity: "error",
                  code: "DISJOINT_PATH_PREFIX_CONFLICT",
                  message: `Wave ${waveId}: task "${taskA.id}" ("${fileA}") overlaps directory/file scope of task "${taskB.id}" ("${fileB}").`,
                  path: fileA,
                  waveId,
                  taskId: taskB.id,
                });
              }
            }
          }

          // Intra-wave read-write hazards (task A writes what task B reads, or vice versa)
          const checkReadWrite = (
            writer: { id: string; targetFiles: string[] },
            reader: { id: string; readOnlyFiles: string[] },
          ) => {
            for (const wFile of writer.targetFiles) {
              for (const rFile of reader.readOnlyFiles) {
                if (pathsConflictOrPrefix(wFile, rFile) !== null) {
                  const issue: ValidationIssue = {
                    severity: options.strict ? "error" : "warning",
                    code: "INTRA_WAVE_READ_WRITE_HAZARD",
                    message: `Wave ${waveId}: task "${writer.id}" writes "${wFile}" while parallel task "${reader.id}" reads "${rFile}". Move reader to a later wave.`,
                    path: wFile,
                    waveId,
                    taskId: reader.id,
                  };
                  if (options.strict) {
                    errors.push(issue);
                  } else {
                    warnings.push(issue);
                  }
                }
              }
            }
          };

          checkReadWrite(taskA, taskB);
          checkReadWrite(taskB, taskA);
        }
      }
    });
  }

  // High-risk path detection
  const highRiskMatches = detectHighRiskPaths(
    allTargetFiles,
    options.config?.safety.highRiskPaths,
  );
  const detectedSet = new Set<HighRiskCategory>();
  for (const match of highRiskMatches) {
    for (const cat of match.categories) {
      detectedSet.add(cat);
    }
  }
  const detectedHighRiskFlags = [...detectedSet];
  const declaredSet = new Set<HighRiskCategory>(declaredHighRiskFlags);

  for (const match of highRiskMatches) {
    const missing = match.categories.filter((c) => !declaredSet.has(c));
    if (missing.length > 0) {
      warnings.push({
        severity: "warning",
        code: "UNDECLARED_HIGH_RISK_PATH",
        message: `Target file "${match.file}" triggers high-risk categories (${missing.join(", ")}) not listed in highRiskFlags.`,
        path: match.file,
      });
    }
  }

  const effectiveApprovalRequired =
    effectiveConfigApprovalMode === "manual" ||
    detectedHighRiskFlags.length > 0 ||
    declaredHighRiskFlags.length > 0;

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    detectedHighRiskFlags,
    declaredHighRiskFlags,
    effectiveApprovalRequired,
    stats: {
      totalWaves: Array.isArray(raw.waves) ? raw.waves.length : 0,
      totalTasks,
      totalTargetFiles: new Set(allTargetFiles).size,
      fastOrBalancedTasks,
      reasoningTasks,
    },
  };
}

export function validateHandoffFile(
  filePath: string,
  options: ValidateHandoffOptions = {},
): HandoffValidationResult {
  if (!existsSync(filePath)) {
    return {
      valid: false,
      errors: [
        {
          severity: "error",
          code: "FILE_NOT_FOUND",
          message: `Handoff file not found: ${filePath}`,
          path: filePath,
        },
      ],
      warnings: [],
      detectedHighRiskFlags: [],
      declaredHighRiskFlags: [],
      effectiveApprovalRequired: true,
      stats: {
        totalWaves: 0,
        totalTasks: 0,
        totalTargetFiles: 0,
        fastOrBalancedTasks: 0,
        reasoningTasks: 0,
      },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      valid: false,
      errors: [
        {
          severity: "error",
          code: "INVALID_JSON",
          message: `Failed to parse JSON in ${filePath}: ${message}`,
          path: filePath,
        },
      ],
      warnings: [],
      detectedHighRiskFlags: [],
      declaredHighRiskFlags: [],
      effectiveApprovalRequired: true,
      stats: {
        totalWaves: 0,
        totalTasks: 0,
        totalTargetFiles: 0,
        fastOrBalancedTasks: 0,
        reasoningTasks: 0,
      },
    };
  }

  const result = validateHandoff(parsed, options);

  if (path.basename(filePath) === "handoff.json") {
    const planPath = path.join(path.dirname(filePath), "plan.md");
    if (!existsSync(planPath)) {
      result.errors.push({
        severity: "error",
        code: "MISSING_PLAN_MD",
        message: `Missing plan artifact "${planPath}". Save the analysis and plan to plan.md before requesting approval or executing waves.`,
        path: planPath,
      });
    } else {
      const planContent = readFileSync(planPath, "utf8").trim();
      if (planContent.length === 0) {
        result.errors.push({
          severity: "error",
          code: "EMPTY_PLAN_MD",
          message: `Plan artifact "${planPath}" is empty. Write the analysis, planning trace, and plan to plan.md before approval and implementation.`,
          path: planPath,
        });
      } else if (planContent.includes(PLAN_PLACEHOLDER_MARKER)) {
        const issue: ValidationIssue = {
          severity: options.strict ? "error" : "warning",
          code: "UNPOPULATED_PLAN_MD",
          message: `Plan artifact "${planPath}" still contains untouched scaffold placeholder text. Save the real analysis and plan into plan.md before requesting approval or implementing.`,
          path: planPath,
        };
        if (options.strict) {
          result.errors.push(issue);
        } else {
          result.warnings.push(issue);
        }
      }
    }
    result.valid = result.errors.length === 0;
  }

  return result;
}
