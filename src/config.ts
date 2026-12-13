import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  type ApprovalMode,
  type IdeTarget,
  type PresetId,
  type SuiteId,
  PRESETS,
  isValidIdeTarget,
  isValidSuiteId,
  normalizeSuites,
} from "./registry.js";

export const COMPANY_OS_DIR_NAME = ".company-os";
export const CONFIG_FILE_NAME = "config.json";
export const CONFIG_SCHEMA_VERSION = 1;

export interface BoardroomConfig {
  maxRoundsPerSpecialist: number;
  maxBriefWords: number;
}

export interface SafetyConfig {
  enforceHardGuardrails: boolean;
  blockSensitivePaths: boolean;
  customBlockedPatterns: string[];
  highRiskPaths: string[];
}

export interface MapperConfig {
  ignoreDirs: string[];
  maxFileLinesForSummary: number;
}

export interface TelemetryConfig {
  enabled: boolean;
  logFile: string;
}

export interface CompanyOsConfig {
  version: number;
  ides: IdeTarget[];
  enabledSuites: SuiteId[];
  approvalMode: ApprovalMode;
  fastPathBypass: boolean;
  boardroom: BoardroomConfig;
  safety: SafetyConfig;
  mapper: MapperConfig;
  telemetry: TelemetryConfig;
  createdAt: string;
  updatedAt: string;
}

export interface DefaultConfigOptions {
  ides?: IdeTarget[];
  suites?: SuiteId[];
  preset?: PresetId;
  approvalMode?: ApprovalMode;
  fastPathBypass?: boolean;
}

export function getCompanyOsDir(projectRoot: string): string {
  return path.join(projectRoot, COMPANY_OS_DIR_NAME);
}

export function getConfigPath(projectRoot: string): string {
  return path.join(getCompanyOsDir(projectRoot), CONFIG_FILE_NAME);
}

export function configExists(projectRoot: string): boolean {
  return existsSync(getConfigPath(projectRoot));
}

export function createDefaultConfig(
  options: DefaultConfigOptions = {},
): CompanyOsConfig {
  const now = new Date().toISOString();
  const presetSuites = options.preset
    ? PRESETS[options.preset].suites
    : PRESETS.build.suites;
  const enabledSuites = normalizeSuites(options.suites ?? presetSuites);
  const ides: IdeTarget[] =
    options.ides && options.ides.length > 0
      ? [...new Set(options.ides)]
      : ["claude-code", "antigravity"];

  return {
    version: CONFIG_SCHEMA_VERSION,
    ides,
    enabledSuites,
    approvalMode: options.approvalMode ?? "manual",
    fastPathBypass: options.fastPathBypass ?? true,
    boardroom: {
      maxRoundsPerSpecialist: 1,
      maxBriefWords: 200,
    },
    safety: {
      enforceHardGuardrails: true,
      blockSensitivePaths: true,
      customBlockedPatterns: [],
      highRiskPaths: [],
    },
    mapper: {
      ignoreDirs: [],
      maxFileLinesForSummary: 80,
    },
    telemetry: {
      enabled: true,
      logFile: ".company-os/telemetry/events.jsonl",
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function loadConfig(projectRoot: string): CompanyOsConfig {
  const configPath = getConfigPath(projectRoot);
  if (!existsSync(configPath)) {
    throw new Error(
      `Company OS is not initialized in ${projectRoot}. Run "company-os init" first.`,
    );
  }

  let rawParsed: unknown;
  try {
    const rawText = readFileSync(configPath, "utf8");
    rawParsed = JSON.parse(rawText);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to parse ${configPath}: ${message}`);
  }

  if (!rawParsed || typeof rawParsed !== "object" || Array.isArray(rawParsed)) {
    throw new Error(`Invalid config object in ${configPath}.`);
  }

  const obj = rawParsed as Record<string, unknown>;
  const defaults = createDefaultConfig();

  const rawIdes = Array.isArray(obj.ides)
    ? obj.ides.filter(
        (item): item is IdeTarget =>
          typeof item === "string" && isValidIdeTarget(item),
      )
    : defaults.ides;

  const rawSuites = Array.isArray(obj.enabledSuites)
    ? obj.enabledSuites.filter(
        (item): item is SuiteId =>
          typeof item === "string" && isValidSuiteId(item),
      )
    : defaults.enabledSuites;

  const approvalMode: ApprovalMode =
    obj.approvalMode === "auto" || obj.approvalMode === "manual"
      ? obj.approvalMode
      : defaults.approvalMode;

  const fastPathBypass =
    typeof obj.fastPathBypass === "boolean"
      ? obj.fastPathBypass
      : defaults.fastPathBypass;

  const rawBoardroom =
    obj.boardroom && typeof obj.boardroom === "object" && !Array.isArray(obj.boardroom)
      ? (obj.boardroom as Record<string, unknown>)
      : {};

  const rawSafety =
    obj.safety && typeof obj.safety === "object" && !Array.isArray(obj.safety)
      ? (obj.safety as Record<string, unknown>)
      : {};

  const rawMapper =
    obj.mapper && typeof obj.mapper === "object" && !Array.isArray(obj.mapper)
      ? (obj.mapper as Record<string, unknown>)
      : {};

  const rawTelemetry =
    obj.telemetry && typeof obj.telemetry === "object" && !Array.isArray(obj.telemetry)
      ? (obj.telemetry as Record<string, unknown>)
      : {};

  return {
    version:
      typeof obj.version === "number" ? obj.version : CONFIG_SCHEMA_VERSION,
    ides: rawIdes.length > 0 ? [...new Set(rawIdes)] : defaults.ides,
    enabledSuites: normalizeSuites(rawSuites),
    approvalMode,
    fastPathBypass,
    boardroom: {
      maxRoundsPerSpecialist:
        typeof rawBoardroom.maxRoundsPerSpecialist === "number" &&
        rawBoardroom.maxRoundsPerSpecialist >= 1
          ? Math.floor(rawBoardroom.maxRoundsPerSpecialist)
          : defaults.boardroom.maxRoundsPerSpecialist,
      maxBriefWords:
        typeof rawBoardroom.maxBriefWords === "number" &&
        rawBoardroom.maxBriefWords >= 20
          ? Math.floor(rawBoardroom.maxBriefWords)
          : defaults.boardroom.maxBriefWords,
    },
    safety: {
      enforceHardGuardrails: true,
      blockSensitivePaths:
        typeof rawSafety.blockSensitivePaths === "boolean"
          ? rawSafety.blockSensitivePaths
          : defaults.safety.blockSensitivePaths,
      customBlockedPatterns: Array.isArray(rawSafety.customBlockedPatterns)
        ? rawSafety.customBlockedPatterns.filter(
            (v): v is string => typeof v === "string" && v.trim().length > 0,
          )
        : [],
      highRiskPaths: Array.isArray(rawSafety.highRiskPaths)
        ? rawSafety.highRiskPaths.filter(
            (v): v is string => typeof v === "string" && v.trim().length > 0,
          )
        : [],
    },
    mapper: {
      ignoreDirs: Array.isArray(rawMapper.ignoreDirs)
        ? rawMapper.ignoreDirs.filter(
            (v): v is string => typeof v === "string" && v.trim().length > 0,
          )
        : [],
      maxFileLinesForSummary:
        typeof rawMapper.maxFileLinesForSummary === "number" &&
        rawMapper.maxFileLinesForSummary > 0
          ? Math.floor(rawMapper.maxFileLinesForSummary)
          : defaults.mapper.maxFileLinesForSummary,
    },
    telemetry: {
      enabled:
        typeof rawTelemetry.enabled === "boolean"
          ? rawTelemetry.enabled
          : defaults.telemetry.enabled,
      logFile:
        typeof rawTelemetry.logFile === "string" &&
        rawTelemetry.logFile.trim().length > 0
          ? rawTelemetry.logFile
          : defaults.telemetry.logFile,
    },
    createdAt:
      typeof obj.createdAt === "string" ? obj.createdAt : defaults.createdAt,
    updatedAt:
      typeof obj.updatedAt === "string" ? obj.updatedAt : defaults.updatedAt,
  };
}

export function saveConfig(
  projectRoot: string,
  config: CompanyOsConfig,
): CompanyOsConfig {
  const dir = getCompanyOsDir(projectRoot);
  mkdirSync(dir, { recursive: true });
  const updated: CompanyOsConfig = {
    ...config,
    ides: [...new Set(config.ides)],
    enabledSuites: normalizeSuites(config.enabledSuites),
    safety: {
      ...config.safety,
      enforceHardGuardrails: true,
    },
    updatedAt: new Date().toISOString(),
  };
  writeFileSync(
    getConfigPath(projectRoot),
    `${JSON.stringify(updated, null, 2)}\n`,
    "utf8",
  );
  return updated;
}
