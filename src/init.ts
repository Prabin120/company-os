import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import path from "node:path";
import {
  type CompanyOsConfig,
  createDefaultConfig,
  saveConfig,
} from "./config.js";
import { type MapResult, mapRepository } from "./mapper.js";
import {
  type ApprovalMode,
  IDE_DEFINITIONS,
  type IdeTarget,
  PRESETS,
  type PresetId,
  SUITES,
  type SuiteId,
  detectProjectIdes,
  estimateIdleTokens,
  getAllIdeTargets,
  getAllPresetIds,
  getAllSuiteIds,
  isValidIdeTarget,
  isValidPresetId,
  isValidSuiteId,
  normalizeSuites,
  totalAllSuitesIdleTokens,
} from "./registry.js";
import { type SyncResult, syncProject } from "./sync.js";
import { logTelemetryEvent } from "./telemetry.js";

export interface InitOptions {
  projectRoot: string;
  yes?: boolean;
  preset?: string;
  suites?: string[];
  ides?: string[];
  approvalMode?: string;
  fastPathBypass?: boolean;
  skipMap?: boolean;
  quiet?: boolean;
}

export interface InitResult {
  config: CompanyOsConfig;
  sync: SyncResult;
  map: MapResult | null;
  detectedIdes: IdeTarget[];
}

function parseCsvOrList(values: string[]): string[] {
  return values
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

function validateIdes(rawIdes: string[]): IdeTarget[] {
  const parsed: IdeTarget[] = [];
  for (const item of parseCsvOrList(rawIdes)) {
    if (!isValidIdeTarget(item)) {
      throw new Error(
        `Unknown IDE target "${item}". Valid IDEs: ${getAllIdeTargets().join(", ")}.`,
      );
    }
    parsed.push(item);
  }
  if (parsed.length === 0) {
    throw new Error("At least one IDE target must be selected.");
  }
  return [...new Set(parsed)];
}

function validateSuites(rawSuites: string[]): SuiteId[] {
  const parsed: SuiteId[] = [];
  for (const item of parseCsvOrList(rawSuites)) {
    if (!isValidSuiteId(item)) {
      throw new Error(
        `Unknown suite "${item}". Valid suites: ${getAllSuiteIds().join(", ")}.`,
      );
    }
    parsed.push(item);
  }
  return normalizeSuites(parsed);
}

function validatePreset(rawPreset: string): PresetId {
  if (!isValidPresetId(rawPreset)) {
    throw new Error(
      `Unknown preset "${rawPreset}". Valid presets: ${getAllPresetIds().join(", ")}.`,
    );
  }
  return rawPreset;
}

function validateApprovalMode(rawMode: string): ApprovalMode {
  if (rawMode !== "manual" && rawMode !== "auto") {
    throw new Error(
      `Invalid approval mode "${rawMode}". Use "manual" or "auto".`,
    );
  }
  return rawMode;
}

async function runInteractiveWizard(
  projectRoot: string,
  detectedIdes: IdeTarget[],
): Promise<{
  ides: IdeTarget[];
  suites: SuiteId[];
  approvalMode: ApprovalMode;
  fastPathBypass: boolean;
}> {
  const rl = createInterface({ input, output });
  try {
    output.write("\n=== Company OS Setup Wizard ===\n");
    output.write(`Project: ${path.resolve(projectRoot)}\n\n`);

    // 1. IDE selection
    const allIdes = getAllIdeTargets();
    const defaultIdes: IdeTarget[] =
      detectedIdes.length > 0 ? detectedIdes : ["claude-code", "antigravity"];
    output.write("Step 1/4 — Target AI IDEs:\n");
    allIdes.forEach((ide, index) => {
      const def = IDE_DEFINITIONS[ide];
      const tag = detectedIdes.includes(ide) ? " (detected)" : "";
      output.write(`  [${index + 1}] ${ide} — ${def.name} -> ${def.skillsDir}${tag}\n`);
    });
    const ideAnswer = (
      await rl.question(
        `Select IDEs (comma-separated numbers or names) [${defaultIdes.join(",")}]: `,
      )
    ).trim();

    let chosenIdes: IdeTarget[] = defaultIdes;
    if (ideAnswer.length > 0) {
      const tokens = ideAnswer
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const mapped: IdeTarget[] = [];
      for (const tok of tokens) {
        const asNum = Number(tok);
        if (Number.isInteger(asNum) && asNum >= 1 && asNum <= allIdes.length) {
          mapped.push(allIdes[asNum - 1]!);
        } else if (isValidIdeTarget(tok)) {
          mapped.push(tok);
        } else {
          throw new Error(`Invalid IDE selection "${tok}".`);
        }
      }
      if (mapped.length > 0) {
        chosenIdes = [...new Set(mapped)];
      }
    }

    // 2. Preset or custom suites
    const allPresets = getAllPresetIds();
    output.write("\nStep 2/4 — Starter Preset or Custom Suites:\n");
    allPresets.forEach((presetId, index) => {
      const preset = PRESETS[presetId];
      const tokens = estimateIdleTokens(preset.suites);
      output.write(
        `  [${index + 1}] ${presetId} (~${tokens} idle tokens): ${preset.suites.join(", ")}\n`,
      );
    });
    output.write(
      `  [${allPresets.length + 1}] custom — pick individual department suites\n`,
    );

    const presetAnswer = (
      await rl.question(`Choose preset [1-${allPresets.length + 1}, default 1 (build)]: `)
    ).trim();

    let chosenSuites: SuiteId[] = PRESETS.build.suites;
    if (presetAnswer.length > 0) {
      const asNum = Number(presetAnswer);
      const isCustom =
        presetAnswer.toLowerCase() === "custom" ||
        asNum === allPresets.length + 1;
      if (isCustom) {
        output.write("\nAvailable Suites (core is always enabled):\n");
        const allSuites = getAllSuiteIds();
        allSuites.forEach((suiteId) => {
          const suite = SUITES[suiteId];
          output.write(
            `  - ${suiteId} (~${suite.estimatedIdleTokens} tokens): ${suite.roles.join(", ")}\n`,
          );
        });
        const customAnswer = (
          await rl.question(
            "Enter suites to enable (comma-separated) [eng-architect,product-design]: ",
          )
        ).trim();
        chosenSuites = customAnswer
          ? validateSuites([customAnswer])
          : PRESETS.build.suites;
      } else if (Number.isInteger(asNum) && asNum >= 1 && asNum <= allPresets.length) {
        chosenSuites = PRESETS[allPresets[asNum - 1]!].suites;
      } else if (isValidPresetId(presetAnswer)) {
        chosenSuites = PRESETS[presetAnswer].suites;
      } else {
        throw new Error(`Invalid preset selection "${presetAnswer}".`);
      }
    }

    // 3. Approval mode
    output.write("\nStep 3/4 — Plan Verification Mode:\n");
    output.write(
      "  [1] manual (default) — pause for explicit `approve` before worker execution\n",
    );
    output.write(
      "  [2] auto — execute immediately unless high-risk flags trigger (hard safety guardrails always ON)\n",
    );
    const approvalAnswer = (
      await rl.question("Select verification mode [1/2, default 1]: ")
    ).trim();
    let approvalMode: ApprovalMode = "manual";
    if (approvalAnswer === "2" || approvalAnswer.toLowerCase() === "auto") {
      approvalMode = "auto";
    }

    // 4. Fast-path bypass
    const fastAnswer = (
      await rl.question(
        "\nStep 4/4 — Enable fast-path bypass for trivial 1-file fixes? [Y/n]: ",
      )
    )
      .trim()
      .toLowerCase();
    const fastPathBypass = fastAnswer !== "n" && fastAnswer !== "no";

    return {
      ides: chosenIdes,
      suites: normalizeSuites(chosenSuites),
      approvalMode,
      fastPathBypass,
    };
  } finally {
    rl.close();
  }
}

export async function runInit(options: InitOptions): Promise<InitResult> {
  const projectRoot = path.resolve(options.projectRoot);
  const detectedIdes = detectProjectIdes(projectRoot);

  const hasExplicitFlags =
    Boolean(options.yes) ||
    options.preset !== undefined ||
    options.suites !== undefined ||
    options.ides !== undefined ||
    options.approvalMode !== undefined ||
    options.fastPathBypass !== undefined;

  let ides: IdeTarget[];
  let suites: SuiteId[];
  let approvalMode: ApprovalMode;
  let fastPathBypass: boolean;

  if (!hasExplicitFlags && process.stdin.isTTY) {
    const wizard = await runInteractiveWizard(projectRoot, detectedIdes);
    ides = wizard.ides;
    suites = wizard.suites;
    approvalMode = wizard.approvalMode;
    fastPathBypass = wizard.fastPathBypass;
  } else {
    ides = options.ides
      ? validateIdes(options.ides)
      : detectedIdes.length > 0
        ? detectedIdes
        : ["claude-code", "antigravity"];

    if (options.suites && options.suites.length > 0) {
      suites = validateSuites(options.suites);
    } else if (options.preset) {
      suites = PRESETS[validatePreset(options.preset)].suites;
    } else {
      suites = PRESETS.build.suites;
    }

    approvalMode = options.approvalMode
      ? validateApprovalMode(options.approvalMode)
      : "manual";

    fastPathBypass = options.fastPathBypass ?? true;
  }

  const config = saveConfig(
    projectRoot,
    createDefaultConfig({
      ides,
      suites,
      approvalMode,
      fastPathBypass,
    }),
  );

  const sync = syncProject(projectRoot, config);
  logTelemetryEvent(
    projectRoot,
    {
      type: "sync",
      notes: `init synced ${sync.syncedSkills.length} skills (~${sync.estimatedIdleTokens} idle tokens)`,
    },
    config,
  );

  let map: MapResult | null = null;
  if (!options.skipMap) {
    map = mapRepository(projectRoot, { incremental: false, config });
    logTelemetryEvent(
      projectRoot,
      {
        type: "map",
        mode: map.mode,
        notes: `mapped ${map.totalFiles} files across ${map.totalFeatures} features`,
      },
      config,
    );
  }

  if (!options.quiet) {
    const allVaultTokens = totalAllSuitesIdleTokens();
    const savedTokens = allVaultTokens - sync.estimatedIdleTokens;
    const slashSkills = sync.syncedSkills.map((s) => `/${s}`);
    output.write("\nCompany OS initialized!\n");
    output.write(`  IDEs:           ${config.ides.join(", ")}\n`);
    output.write(`  Active Suites:  ${config.enabledSuites.join(", ")}\n`);
    output.write(
      `  Active Skills:  ${slashSkills.length} synced (${slashSkills.join(", ")})\n`,
    );
    output.write(
      `  Idle Overhead:  ~${sync.estimatedIdleTokens} tokens (saves ~${savedTokens} vs. all ${allVaultTokens} vault tokens)\n`,
    );
    output.write(`  Approval Mode:  ${config.approvalMode} (hard safety guardrails: ON)\n`);
    output.write(`  Fast Path:      ${config.fastPathBypass ? "enabled" : "disabled"}\n`);
    if (map) {
      output.write(
        `  Codebase Map:   ${map.totalFiles} files -> ${map.totalFeatures} features (.company-os/knowledge/INDEX.md, ~${map.estimatedIndexTokens} tokens)\n`,
      );
    }
    output.write("\nHow to use Company OS in your IDE:\n");
    output.write(
      "  1. Open your AI IDE chat and type /company to see all active /company-* skills.\n",
    );
    output.write(
      "  2. Run /company-help for an interactive guide, or /company-router <your goal> to start.\n",
    );
    output.write(
      "  3. Or run in terminal: npx @prabin120/company-os guide\n",
    );
    output.write("\nNext commands:\n");
    output.write("  npx @prabin120/company-os guide\n");
    output.write("  npx @prabin120/company-os status\n");
    output.write("  npx @prabin120/company-os enable finance-cfo\n");
    output.write("  npx @prabin120/company-os map --incremental\n");
  }

  return { config, sync, map, detectedIdes };
}
