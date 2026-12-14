#!/usr/bin/env node
import path from "node:path";
import { pathToFileURL } from "node:url";
import { realpathSync } from "node:fs";
import {
  renderAdvisoryRequest,
  scaffoldPlanWorkspace,
} from "./boardroom.js";
import { configExists, loadConfig, saveConfig } from "./config.js";
import {
  installConnectorTemplate,
  listConnectorCatalog,
  listInstalledConnectors,
  removeConnectorTemplate,
} from "./connectors.js";
import { runDoctor } from "./doctor.js";
import { buildGuideData, formatCliGuide } from "./guide.js";
import { validateHandoffFile } from "./handoff.js";
import { runInit } from "./init.js";
import { mapRepository } from "./mapper.js";
import {
  type ApprovalMode,
  type ModelTier,
  PRESETS,
  type SuiteId,
  estimateIdleTokens,
  getActiveSkillNamesForSuites,
  getAllPresetIds,
  getAllSuiteIds,
  isValidPresetId,
  isValidSuiteId,
  normalizeSuites,
  totalAllSuitesIdleTokens,
} from "./registry.js";
import { validateCommand, validateFilePath } from "./safety.js";
import { runSafetyHookFromString } from "./safety-hook.js";
import { syncProject } from "./sync.js";
import {
  type TelemetryEventType,
  formatTelemetryReport,
  generateTelemetryReport,
  logTelemetryEvent,
} from "./telemetry.js";
import { PACKAGE_VERSION as CLI_VERSION } from "./version.js";

function printHelp(): void {
  process.stdout.write(`Company OS v${CLI_VERSION} — Cross-IDE AI Company Suite

Usage:
  company-os <command> [options]

Core Commands:
  init                       Interactive or flag-driven setup wizard
    --yes, -y                Run non-interactively using detected/default options
    --preset <id>            Starter preset (${getAllPresetIds().join(" | ")})
    --suites <csv>           Comma-separated suites to enable
    --ides <csv>             Target IDEs (claude-code,antigravity,cursor,codex,copilot)
    --approval <mode>        manual (default) | auto
    --no-fast-path           Disable fast-path bypass for 1-file fixes
    --skip-map               Skip initial repository mapping

  guide [topic]              Show step-by-step usage guide & active /company-* prompts
  help [topic]               Show quick-start guide (topics: workflow|skills|presets|safety|cli)
  sync                       Re-sync vault suites to active IDE /company-* skills & adapters
  map [--incremental]        Build or incrementally sync .company-os/knowledge/
  enable <suite...>          Enable suite(s) from vault into active IDE directories
  disable <suite...>         Disable suite(s) back to 0 idle tokens (cannot disable core)
  preset <preset-id>         Switch enabled suites to a preset
  approval <manual|auto>     Update plan verification mode
  status                     Show active IDEs, suites, /company-* skills, and config
  check-cmd <command...>     Check command safety (exit 0 allow, 1 approval, 2 block)
    --file <path>            Check file path safety instead of command
  safety-hook                PreToolUse stdin JSON safety hook runner (exit 2 on block)

Planning & Handoff Commands (M2):
  validate-handoff <path>    Validate handoff.json schema, disjoint waves & safety rules
    --strict                 Promote intra-wave read/write hazards to errors
  plan-init <task-id>        Scaffold .company-os/plans/<task-id>/ (plan.md + handoff.json)
    --title <text>           Plan title
    --lead <specialist>      Lead specialist name (e.g. system-architect)
    --consult <csv>          Optional peer specialists for bounded Boardroom briefs
    --knowledge <csv>        Optional knowledge/<feature> names
  boardroom-brief            Validate <=200-word brief and render advisory request
    --from <lead>            Lead specialist
    --to <peer>              Consulted peer specialist
    --task <task-id>         Task ID
    --brief <text>           Brief text (<=200 words)
    --knowledge <csv>        Optional knowledge pointers
    --out <path>             Optional output file path
  telemetry log              Record token/cost telemetry event
    --type <type>            plan | worker | fast_path
    --tier <tier>            reasoning | balanced | fast
    --input-tokens <n>       Input token count
    --output-tokens <n>      Output token count
    --task <task-id>         Optional task ID
    --specialist <name>      Optional specialist name
  telemetry report           Show token savings, worker split, and cost benchmark

Validation & Connectors (M3/M4):
  doctor                     Verify cross-IDE sync, zero-token isolation, references, and adapters
  connectors list            List available read-only MCP connector templates & installed status
  connectors add <id>        Install optional MCP connector template into .company-os/connectors/
  connectors remove <id>     Remove installed MCP connector template

Global Options:
  --cwd <dir>                Target repository directory (default: process.cwd())
  --json                     Output machine-readable JSON
  --help, -h                 Show this help
  --version, -v              Show CLI version
`);
}

interface ParsedArgs {
  positionals: string[];
  flags: Map<string, string[]>;
  booleans: Set<string>;
}

function parseArgs(argv: string[]): ParsedArgs {
  const positionals: string[] = [];
  const flags = new Map<string, string[]>();
  const booleans = new Set<string>();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    }

    if (arg.startsWith("--")) {
      const eqIdx = arg.indexOf("=");
      if (eqIdx !== -1) {
        const key = arg.slice(2, eqIdx);
        const val = arg.slice(eqIdx + 1);
        const list = flags.get(key) ?? [];
        list.push(val);
        flags.set(key, list);
        continue;
      }

      const key = arg.slice(2);
      const booleanOnly = new Set([
        "yes",
        "json",
        "help",
        "version",
        "incremental",
        "no-fast-path",
        "skip-map",
        "strict",
      ]);

      if (booleanOnly.has(key)) {
        booleans.add(key);
        continue;
      }

      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("-")) {
        const list = flags.get(key) ?? [];
        list.push(next);
        flags.set(key, list);
        i += 1;
      } else {
        booleans.add(key);
      }
    } else if (arg.startsWith("-") && arg.length > 1) {
      for (const ch of arg.slice(1)) {
        if (ch === "h") booleans.add("help");
        else if (ch === "v") booleans.add("version");
        else if (ch === "y") booleans.add("yes");
        else booleans.add(ch);
      }
    } else {
      positionals.push(arg);
    }
  }

  return { positionals, flags, booleans };
}

function getFlag(parsed: ParsedArgs, name: string): string | undefined {
  const vals = parsed.flags.get(name);
  return vals && vals.length > 0 ? vals[vals.length - 1] : undefined;
}

function getFlagList(parsed: ParsedArgs, name: string): string[] | undefined {
  const vals = parsed.flags.get(name);
  return vals && vals.length > 0 ? vals : undefined;
}

function printJson(data: unknown): void {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

export async function runCli(argv: string[]): Promise<number> {
  const parsed = parseArgs(argv);
  const asJson = parsed.booleans.has("json");
  const cwdFlag = getFlag(parsed, "cwd");
  const projectRoot = path.resolve(cwdFlag ?? process.cwd());

  if (parsed.booleans.has("version")) {
    if (asJson) printJson({ version: CLI_VERSION });
    else process.stdout.write(`${CLI_VERSION}\n`);
    return 0;
  }

  const command = parsed.positionals[0];
  if (!command || parsed.booleans.has("help")) {
    printHelp();
    return 0;
  }

  const rest = parsed.positionals.slice(1);

  switch (command) {
    case "guide": {
      const topic = rest[0];
      if (asJson) {
        printJson(buildGuideData(projectRoot));
      } else {
        process.stdout.write(formatCliGuide(projectRoot, topic));
      }
      return 0;
    }

    case "help": {
      const topic = rest[0];
      if (asJson) {
        printJson(buildGuideData(projectRoot));
      } else {
        process.stdout.write(formatCliGuide(projectRoot, topic));
        if (!topic) {
          process.stdout.write(
            'For full CLI flags and subcommands, run "npx @prabin120/company-os --help".\n',
          );
        }
      }
      return 0;
    }

    case "sync": {
      const config = loadConfig(projectRoot);
      const sync = syncProject(projectRoot, config);
      logTelemetryEvent(
        projectRoot,
        {
          type: "sync",
          notes: `synced ${sync.syncedSkills.length} /company-* skills (~${sync.estimatedIdleTokens} idle tokens)`,
        },
        config,
      );
      if (asJson) {
        printJson({ config, sync });
      } else {
        process.stdout.write(
          `Synced ${sync.syncedSkills.length} active skills (${sync.syncedSkills.map((s) => "/" + s).join(", ")}) across [${sync.activeSkillDirs.join(", ")}].\n`,
        );
        if (sync.removedSkills.length > 0) {
          process.stdout.write(
            `Cleaned up ${sync.removedSkills.length} legacy/disabled skills (${sync.removedSkills.join(", ")}).\n`,
          );
        }
      }
      return 0;
    }

    case "init": {
      const result = await runInit({
        projectRoot,
        yes: parsed.booleans.has("yes"),
        preset: getFlag(parsed, "preset"),
        suites: getFlagList(parsed, "suites"),
        ides: getFlagList(parsed, "ides"),
        approvalMode: getFlag(parsed, "approval"),
        fastPathBypass: parsed.booleans.has("no-fast-path") ? false : undefined,
        skipMap: parsed.booleans.has("skip-map"),
        quiet: asJson,
      });
      if (asJson) {
        printJson(result);
      }
      return 0;
    }

    case "map": {
      const incremental = parsed.booleans.has("incremental");
      const config = configExists(projectRoot) ? loadConfig(projectRoot) : undefined;
      const result = mapRepository(projectRoot, { incremental, config });
      if (config?.telemetry.enabled) {
        logTelemetryEvent(
          projectRoot,
          {
            type: "map",
            mode: result.mode,
            notes: `mapped ${result.totalFiles} files (${result.updatedFeatures.length} updated, ${result.skippedFeatures.length} skipped)`,
          },
          config,
        );
      }
      if (asJson) {
        printJson(result);
      } else {
        process.stdout.write(
          `Repository map (${result.mode}) complete: ${result.totalFiles} files across ${result.totalFeatures} features.\n`,
        );
        process.stdout.write(
          `  Updated: ${result.updatedFeatures.join(", ") || "none"}\n`,
        );
        if (result.skippedFeatures.length > 0) {
          process.stdout.write(
            `  Skipped (unchanged): ${result.skippedFeatures.join(", ")}\n`,
          );
        }
        if (result.deletedFeatures.length > 0) {
          process.stdout.write(
            `  Deleted: ${result.deletedFeatures.join(", ")}\n`,
          );
        }
        process.stdout.write(
          `  Index:   ${result.indexPath} (~${result.estimatedIndexTokens} tokens)\n`,
        );
      }
      return 0;
    }

    case "enable": {
      if (rest.length === 0) {
        throw new Error(
          `Usage: company-os enable <suite...>. Available suites: ${getAllSuiteIds().join(", ")}`,
        );
      }
      const toEnable: SuiteId[] = [];
      for (const item of rest.flatMap((r) => r.split(","))) {
        const trimmed = item.trim();
        if (!trimmed) continue;
        if (!isValidSuiteId(trimmed)) {
          throw new Error(
            `Unknown suite "${trimmed}". Valid suites: ${getAllSuiteIds().join(", ")}.`,
          );
        }
        toEnable.push(trimmed);
      }

      const config = loadConfig(projectRoot);
      config.enabledSuites = normalizeSuites([...config.enabledSuites, ...toEnable]);
      const saved = saveConfig(projectRoot, config);
      const sync = syncProject(projectRoot, saved);
      logTelemetryEvent(
        projectRoot,
        {
          type: "sync",
          notes: `enabled ${toEnable.join(", ")} (~${sync.estimatedIdleTokens} idle tokens)`,
        },
        saved,
      );

      if (asJson) {
        printJson({ config: saved, sync });
      } else {
        process.stdout.write(
          `Enabled ${toEnable.join(", ")}. Active suites: ${saved.enabledSuites.join(", ")} (~${sync.estimatedIdleTokens} idle tokens).\n`,
        );
      }
      return 0;
    }

    case "disable": {
      if (rest.length === 0) {
        throw new Error("Usage: company-os disable <suite...>");
      }
      const toDisable = new Set<SuiteId>();
      for (const item of rest.flatMap((r) => r.split(","))) {
        const trimmed = item.trim();
        if (!trimmed) continue;
        if (trimmed === "core") {
          throw new Error(
            'Cannot disable "core" suite: it provides company-help, company-router, company-repo-mapper, and company-wave-executor.',
          );
        }
        if (!isValidSuiteId(trimmed)) {
          throw new Error(
            `Unknown suite "${trimmed}". Valid suites: ${getAllSuiteIds().join(", ")}.`,
          );
        }
        toDisable.add(trimmed);
      }

      const config = loadConfig(projectRoot);
      config.enabledSuites = normalizeSuites(
        config.enabledSuites.filter((s) => !toDisable.has(s)),
      );
      const saved = saveConfig(projectRoot, config);
      const sync = syncProject(projectRoot, saved);
      logTelemetryEvent(
        projectRoot,
        {
          type: "sync",
          notes: `disabled ${[...toDisable].join(", ")} (~${sync.estimatedIdleTokens} idle tokens)`,
        },
        saved,
      );

      if (asJson) {
        printJson({ config: saved, sync });
      } else {
        process.stdout.write(
          `Disabled ${[...toDisable].join(", ")} (0 idle tokens). Active suites: ${saved.enabledSuites.join(", ")} (~${sync.estimatedIdleTokens} idle tokens).\n`,
        );
      }
      return 0;
    }

    case "preset": {
      const presetArg = rest[0];
      if (!presetArg || !isValidPresetId(presetArg)) {
        throw new Error(
          `Usage: company-os preset <${getAllPresetIds().join("|")}>`,
        );
      }
      const config = loadConfig(projectRoot);
      config.enabledSuites = normalizeSuites(PRESETS[presetArg].suites);
      const saved = saveConfig(projectRoot, config);
      const sync = syncProject(projectRoot, saved);
      logTelemetryEvent(
        projectRoot,
        {
          type: "sync",
          notes: `switched preset to ${presetArg} (~${sync.estimatedIdleTokens} idle tokens)`,
        },
        saved,
      );

      if (asJson) {
        printJson({ preset: presetArg, config: saved, sync });
      } else {
        process.stdout.write(
          `Applied preset "${presetArg}": ${saved.enabledSuites.join(", ")} (~${sync.estimatedIdleTokens} idle tokens).\n`,
        );
      }
      return 0;
    }

    case "approval": {
      const modeArg = rest[0];
      if (modeArg !== "manual" && modeArg !== "auto") {
        throw new Error("Usage: company-os approval <manual|auto>");
      }
      const config = loadConfig(projectRoot);
      config.approvalMode = modeArg as ApprovalMode;
      const saved = saveConfig(projectRoot, config);
      const sync = syncProject(projectRoot, saved);

      if (asJson) {
        printJson({ approvalMode: saved.approvalMode, sync });
      } else {
        process.stdout.write(
          `Approval mode set to "${saved.approvalMode}" (hard safety guardrails remain ON).\n`,
        );
      }
      return 0;
    }

    case "status": {
      const config = loadConfig(projectRoot);
      const activeTokens = estimateIdleTokens(config.enabledSuites);
      const allVaultTokens = totalAllSuitesIdleTokens();
      const activeSkills = getActiveSkillNamesForSuites(config.enabledSuites);
      const dormant = getAllSuiteIds().filter(
        (id) => !config.enabledSuites.includes(id),
      );

      const statusObj = {
        projectRoot,
        ides: config.ides,
        enabledSuites: config.enabledSuites,
        dormantSuites: dormant,
        activeSkills,
        estimatedIdleTokens: activeTokens,
        allSuitesVaultTokens: allVaultTokens,
        vaultSavingsTokens: allVaultTokens - activeTokens,
        approvalMode: config.approvalMode,
        fastPathBypass: config.fastPathBypass,
        hardGuardrails: config.safety.enforceHardGuardrails,
      };

      if (asJson) {
        printJson(statusObj);
      } else {
        process.stdout.write("Company OS Status\n");
        process.stdout.write(`  Project:        ${projectRoot}\n`);
        process.stdout.write(`  Target IDEs:    ${config.ides.join(", ")}\n`);
        process.stdout.write(
          `  Enabled Suites: ${config.enabledSuites.join(", ")}\n`,
        );
        process.stdout.write(
          `  Active Skills:  ${activeSkills.map((s) => "/" + s).join(", ")}\n`,
        );
        process.stdout.write(
          `  Dormant Suites: ${dormant.length > 0 ? dormant.join(", ") : "none"}\n`,
        );
        process.stdout.write(
          `  Idle Overhead:  ~${activeTokens} tokens (saves ~${allVaultTokens - activeTokens} vs. full vault)\n`,
        );
        process.stdout.write(
          `  Approval Mode:  ${config.approvalMode} | Fast Path: ${config.fastPathBypass ? "on" : "off"} | Hard Guardrails: on\n`,
        );
        process.stdout.write(
          '  Tip: Type /company in your IDE chat (/company-help or /company-router), or run "npx @prabin120/company-os guide".\n',
        );
      }
      return 0;
    }

    case "check-cmd": {
      const config = configExists(projectRoot) ? loadConfig(projectRoot) : undefined;
      const fileFlag = getFlag(parsed, "file");
      const decision = fileFlag
        ? validateFilePath(fileFlag, "write", projectRoot, config)
        : validateCommand(rest.join(" "), config);

      if (!fileFlag && rest.length === 0) {
        throw new Error(
          "Usage: company-os check-cmd <command...> OR company-os check-cmd --file <path>",
        );
      }

      if (asJson) {
        printJson(decision);
      } else {
        process.stdout.write(
          `[${decision.action.toUpperCase()}] (${decision.ruleId}) ${decision.reason}\n`,
        );
        if (decision.remediation) {
          process.stdout.write(`Remediation: ${decision.remediation}\n`);
        }
      }

      if (decision.action === "block") return 2;
      if (decision.action === "require_approval") return 1;
      return 0;
    }

    case "safety-hook": {
      const { readFileSync } = await import("node:fs");
      const rawStdin = readFileSync(0, "utf8");
      const hookResult = runSafetyHookFromString(rawStdin, projectRoot);
      if (hookResult.stderr) {
        process.stderr.write(hookResult.stderr);
      }
      return hookResult.exitCode;
    }

    case "validate-handoff": {
      const targetArg = rest[0];
      if (!targetArg) {
        throw new Error(
          "Usage: company-os validate-handoff <path-to-handoff.json> [--strict]",
        );
      }
      const absTarget = path.resolve(projectRoot, targetArg);
      const config = configExists(projectRoot) ? loadConfig(projectRoot) : undefined;
      const strict = parsed.booleans.has("strict");
      const result = validateHandoffFile(absTarget, {
        projectRoot,
        config,
        strict,
      });

      if (asJson) {
        printJson(result);
      } else {
        process.stdout.write(
          `Handoff Validation: ${result.valid ? "VALID" : "INVALID"} (waves: ${result.stats.totalWaves}, tasks: ${result.stats.totalTasks}, approvalRequired: ${String(result.effectiveApprovalRequired)})\n`,
        );
        if (result.detectedHighRiskFlags.length > 0) {
          process.stdout.write(
            `  Detected High-Risk Flags: ${result.detectedHighRiskFlags.join(", ")}\n`,
          );
        }
        for (const err of result.errors) {
          process.stderr.write(`  [ERROR] ${err.code}: ${err.message}\n`);
        }
        for (const warn of result.warnings) {
          process.stdout.write(`  [WARN]  ${warn.code}: ${warn.message}\n`);
        }
      }

      return result.valid ? 0 : 1;
    }

    case "plan-init": {
      const taskId = rest[0];
      const title = getFlag(parsed, "title");
      const lead = getFlag(parsed, "lead");
      if (!taskId || !title || !lead) {
        throw new Error(
          "Usage: company-os plan-init <task-id> --title <title> --lead <specialist> [--consult <csv>] [--knowledge <csv>]",
        );
      }
      const consultRaw = getFlag(parsed, "consult");
      const knowledgeRaw = getFlag(parsed, "knowledge");
      const config = configExists(projectRoot) ? loadConfig(projectRoot) : undefined;
      const result = scaffoldPlanWorkspace(projectRoot, {
        taskId,
        title,
        leadSpecialist: lead,
        consultSpecialists: consultRaw
          ? consultRaw.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        knowledgeRefs: knowledgeRaw
          ? knowledgeRaw.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        config,
      });

      if (asJson) {
        printJson(result);
      } else {
        process.stdout.write(`Scaffolded plan workspace: ${result.planDir}\n`);
        process.stdout.write(`  plan.md:      ${result.planPath}\n`);
        process.stdout.write(`  handoff.json: ${result.handoffPath}\n`);
        if (result.advisoryRequestPaths.length > 0) {
          process.stdout.write(
            `  briefs:       ${result.advisoryRequestPaths.join(", ")}\n`,
          );
        }
      }
      return 0;
    }

    case "boardroom-brief": {
      const fromSpecialist = getFlag(parsed, "from");
      const toSpecialist = getFlag(parsed, "to");
      const taskId = getFlag(parsed, "task");
      const brief = getFlag(parsed, "brief");
      if (!fromSpecialist || !toSpecialist || !taskId || !brief) {
        throw new Error(
          "Usage: company-os boardroom-brief --from <lead> --to <peer> --task <task-id> --brief <text> [--knowledge <csv>] [--out <path>]",
        );
      }
      const config = configExists(projectRoot) ? loadConfig(projectRoot) : undefined;
      const knowledgeRaw = getFlag(parsed, "knowledge");
      const rendered = renderAdvisoryRequest({
        taskId,
        fromSpecialist,
        toSpecialist,
        brief,
        knowledgeRefs: knowledgeRaw
          ? knowledgeRaw.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        maxBriefWords: config?.boardroom.maxBriefWords ?? 200,
      });

      const outPath = getFlag(parsed, "out");
      if (outPath) {
        const { mkdirSync, writeFileSync } = await import("node:fs");
        const absOut = path.resolve(projectRoot, outPath);
        mkdirSync(path.dirname(absOut), { recursive: true });
        writeFileSync(absOut, rendered.markdown, "utf8");
      }

      if (asJson) {
        printJson({
          wordCount: rendered.wordCount,
          outPath: outPath ? path.resolve(projectRoot, outPath) : null,
          markdown: rendered.markdown,
        });
      } else {
        process.stdout.write(rendered.markdown);
      }
      return 0;
    }

    case "telemetry": {
      const sub = rest[0] ?? "report";
      const config = loadConfig(projectRoot);
      if (sub === "log") {
        const typeRaw = getFlag(parsed, "type");
        const allowedTypes: TelemetryEventType[] = [
          "plan",
          "worker",
          "fast_path",
          "map",
          "sync",
          "safety_block",
        ];
        if (!typeRaw || !allowedTypes.includes(typeRaw as TelemetryEventType)) {
          throw new Error(
            "Usage: company-os telemetry log --type <plan|worker|fast_path> [--tier <reasoning|balanced|fast>] [--input-tokens <n>] [--output-tokens <n>]",
          );
        }
        const tierRaw = getFlag(parsed, "tier");
        const tier: ModelTier | undefined =
          tierRaw === "reasoning" || tierRaw === "balanced" || tierRaw === "fast"
            ? tierRaw
            : undefined;
        const inputStr = getFlag(parsed, "input-tokens");
        const outputStr = getFlag(parsed, "output-tokens");
        const inputTokens = inputStr !== undefined ? Number(inputStr) : undefined;
        const outputTokens = outputStr !== undefined ? Number(outputStr) : undefined;

        const logged = logTelemetryEvent(
          projectRoot,
          {
            type: typeRaw as TelemetryEventType,
            tier,
            inputTokens: Number.isFinite(inputTokens) ? inputTokens : undefined,
            outputTokens: Number.isFinite(outputTokens) ? outputTokens : undefined,
            taskId: getFlag(parsed, "task"),
            specialist: getFlag(parsed, "specialist"),
          },
          config,
        );
        if (asJson) {
          printJson({ logged });
        } else {
          process.stdout.write(
            `Logged telemetry event (${typeRaw}) to ${config.telemetry.logFile}\n`,
          );
        }
        return 0;
      }

      if (sub === "report") {
        const report = generateTelemetryReport(projectRoot, config);
        if (asJson) {
          printJson(report);
        } else {
          process.stdout.write(`${formatTelemetryReport(report)}\n`);
        }
        return 0;
      }

      throw new Error(`Unknown telemetry subcommand "${sub}". Use "log" or "report".`);
    }

    case "doctor": {
      const report = runDoctor(projectRoot);
      if (asJson) {
        printJson(report);
      } else {
        process.stdout.write(
          `Company OS Doctor: ${report.healthy ? "HEALTHY" : "UNHEALTHY"} (vaultSkills: ${report.summary.totalVaultSkills}, references: ${report.summary.totalReferenceFiles}, maxSkillTokens: ${report.summary.maxSkillTokens})\n`,
        );
        for (const check of report.checks) {
          process.stdout.write(
            `  [${check.status.toUpperCase()}] ${check.id}: ${check.message}\n`,
          );
        }
      }
      return report.healthy ? 0 : 1;
    }

    case "connectors": {
      const sub = rest[0] ?? "list";
      if (sub === "list") {
        const catalog = listConnectorCatalog();
        const installed = new Set(listInstalledConnectors(projectRoot));
        const items = catalog.map((entry) => ({
          ...entry,
          installed: installed.has(entry.id),
        }));
        if (asJson) {
          printJson({ connectors: items });
        } else {
          process.stdout.write("Company OS MCP Connectors (Opt-In, Read-Only Defaults)\n");
          for (const item of items) {
            process.stdout.write(
              `  - ${item.id} [${item.installed ? "installed" : "available"}] — ${item.name} (suites: ${item.suites.join(", ")}; env: ${item.requiredEnvVars.join(", ")})\n`,
            );
          }
        }
        return 0;
      }

      if (sub === "add") {
        const connectorId = rest[1];
        if (!connectorId) {
          throw new Error("Usage: company-os connectors add <connector-id>");
        }
        const added = installConnectorTemplate(projectRoot, connectorId);
        if (asJson) {
          printJson(added);
        } else {
          process.stdout.write(
            `Installed connector "${added.id}" -> ${added.destPath}\n  Set env vars: ${added.requiredEnvVars.join(", ")}\n`,
          );
        }
        return 0;
      }

      if (sub === "remove") {
        const connectorId = rest[1];
        if (!connectorId) {
          throw new Error("Usage: company-os connectors remove <connector-id>");
        }
        const removed = removeConnectorTemplate(projectRoot, connectorId);
        if (asJson) {
          printJson(removed);
        } else {
          process.stdout.write(
            removed.removed
              ? `Removed connector "${removed.id}".\n`
              : `Connector "${removed.id}" was not installed.\n`,
          );
        }
        return 0;
      }

      throw new Error(
        `Unknown connectors subcommand "${sub}". Use "list", "add <id>", or "remove <id>".`,
      );
    }

    default:
      throw new Error(`Unknown command "${command}". Run "company-os --help" for usage.`);
  }
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    const thisUrl = pathToFileURL(realpathSync(path.resolve(entry))).href;
    return import.meta.url === thisUrl;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exit(code);
    })
    .catch((err) => {
      const message = err instanceof Error ? err.message : String(err);
      process.stderr.write(`Error: ${message}\n`);
      process.exit(1);
    });
}
