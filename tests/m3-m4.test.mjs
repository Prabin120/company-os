import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  PRESETS,
  SUITES,
  getActiveSkillName,
  getAllPresetIds,
  getAllSuiteIds,
} from "../dist/registry.js";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const CLI_PATH = path.join(REPO_ROOT, "dist", "cli.js");

function runCli(args, cwd) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("M3/M4: 5-IDE adapters generation, cleanup on IDE removal, and deep references/ sync", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "company-os-m3m4-ides-"));
  try {
    // 1. Initialize with all 5 IDEs and solo-founder preset
    const initAll = runCli(
      [
        "init",
        "--yes",
        "--preset",
        "solo-founder",
        "--ides",
        "claude-code,antigravity,cursor,codex,copilot",
        "--skip-map",
        "--json",
      ],
      dir,
    );
    assert.equal(initAll.status, 0, initAll.stderr);

    // Check all 5 adapters exist and have expected contents
    const claudePlugin = path.join(dir, ".claude-plugin", "plugin.json");
    const agPlugin = path.join(
      dir,
      ".company-os",
      "adapters",
      "antigravity",
      "plugin.json",
    );
    const cursorMdc = path.join(dir, ".cursor", "rules", "company-os.mdc");
    const codexToml = path.join(
      dir,
      ".company-os",
      "adapters",
      "codex",
      "agents.toml",
    );
    const copilotMd = path.join(
      dir,
      ".company-os",
      "adapters",
      "copilot",
      "copilot-instructions.md",
    );

    assert.ok(existsSync(claudePlugin));
    assert.ok(existsSync(agPlugin));
    assert.ok(existsSync(cursorMdc));
    assert.ok(existsSync(codexToml));
    assert.ok(existsSync(copilotMd));

    const cursorContent = readFileSync(cursorMdc, "utf8");
    assert.match(cursorContent, /alwaysApply: true/);
    assert.match(cursorContent, /Save Plan Before Approval/);
    assert.match(cursorContent, /\.company-os\/plans\/<task-id>\/plan\.md/);
    const codexContent = readFileSync(codexToml, "utf8");
    assert.match(codexContent, /\[company_os\]/);
    assert.match(codexContent, /\[agents\."company-help"\]/);
    assert.match(codexContent, /\[agents\."company-system-architect"\]/);
    assert.match(codexContent, /\[agents\."company-cfo-finance"\]/);
    assert.doesNotMatch(codexContent, /\[agents\."company-ceo-strategist"\]/);
    const copilotContent = readFileSync(copilotMd, "utf8");
    assert.match(copilotContent, /SAFETY_POLICY\.md/);
    assert.match(copilotContent, /Save Plan Before Approval/);
    assert.match(copilotContent, /\.company-os\/plans\/<task-id>\/plan\.md/);

    // Check all 7 department suites in vault have references/*.md
    for (const suiteId of getAllSuiteIds()) {
      if (suiteId === "core") continue;
      const suiteRefsCount = SUITES[suiteId].skills.reduce((acc, skill) => {
        const refsDir = path.join(
          dir,
          ".company-os",
          "suites",
          suiteId,
          skill,
          "references",
        );
        if (!existsSync(refsDir)) return acc;
        return acc + readdirSync(refsDir).filter((f) => f.endsWith(".md")).length;
      }, 0);
      assert.ok(
        suiteRefsCount >= 1,
        `Vault suite ${suiteId} must contain on-demand references/`,
      );
    }

    // Enabled suite references synced into active IDE dirs under company-*
    assert.ok(
      existsSync(
        path.join(
          dir,
          ".claude",
          "skills",
          "company-system-architect",
          "references",
          "architecture-decision-rubric.md",
        ),
      ),
    );
    assert.ok(
      existsSync(
        path.join(
          dir,
          ".agents",
          "skills",
          "company-cfo-finance",
          "references",
          "unit-economics-pricing-model.md",
        ),
      ),
    );

    assert.ok(
      existsSync(
        path.join(
          dir,
          ".agents",
          "skills",
          "company-cfo-finance",
          "references",
          "charlie-cfo-playbook.md",
        ),
      ),
    );

    // Disable finance-cfo -> both SKILL.md and references/ removed from active IDE dirs, still in vault
    const disRes = runCli(["disable", "finance-cfo"], dir);
    assert.equal(disRes.status, 0, disRes.stderr);
    assert.ok(!existsSync(path.join(dir, ".claude", "skills", "company-cfo-finance")));
    assert.ok(!existsSync(path.join(dir, ".agents", "skills", "company-cfo-finance")));
    assert.ok(
      existsSync(
        path.join(
          dir,
          ".company-os",
          "suites",
          "finance-cfo",
          "cfo-finance",
          "references",
          "charlie-cfo-playbook.md",
        ),
      ),
    );

    // Re-init with fewer IDEs -> removed IDE adapters are cleaned up
    const initClaudeOnly = runCli(
      [
        "init",
        "--yes",
        "--preset",
        "build",
        "--ides",
        "claude-code",
        "--skip-map",
      ],
      dir,
    );
    assert.equal(initClaudeOnly.status, 0, initClaudeOnly.stderr);
    assert.ok(existsSync(claudePlugin));
    assert.ok(!existsSync(agPlugin));
    assert.ok(!existsSync(cursorMdc));
    assert.ok(!existsSync(codexToml));
    assert.ok(!existsSync(copilotMd));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("M3/M4: company-os doctor passes across all 5 presets and verifies references + zero-token sync", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "company-os-doctor-"));
  try {
    mkdirSync(dir, { recursive: true });
    const initRes = runCli(
      [
        "init",
        "--yes",
        "--preset",
        "minimal",
        "--ides",
        "claude-code,antigravity,cursor,codex,copilot",
        "--skip-map",
      ],
      dir,
    );
    assert.equal(initRes.status, 0, initRes.stderr);

    for (const presetId of getAllPresetIds()) {
      const presetRes = runCli(["preset", presetId], dir);
      assert.equal(presetRes.status, 0, presetRes.stderr);

      const doctorRes = runCli(["doctor", "--json"], dir);
      assert.equal(
        doctorRes.status,
        0,
        `Doctor failed on preset ${presetId}: ${doctorRes.stdout} ${doctorRes.stderr}`,
      );
      const report = JSON.parse(doctorRes.stdout);
      assert.equal(report.healthy, true);
      assert.deepEqual(report.errors, []);
      assert.ok(
        report.summary.totalReferenceFiles >= 72,
        `Expected >= 72 reference files, got ${report.summary.totalReferenceFiles}`,
      );
      assert.ok(
        report.summary.totalVendoredPlaybooks >= 60,
        `Expected >= 60 vendored playbooks, got ${report.summary.totalVendoredPlaybooks}`,
      );
      assert.equal(report.summary.totalVaultSkills, 18);
      assert.ok(
        report.summary.maxSkillTokens <= 700,
        `Expected maxSkillTokens <= 700, got ${report.summary.maxSkillTokens}`,
      );
      // Verify activeSkillsCount matches 2 skill dirs (.claude/skills & .agents/skills) * preset skill count
      const expectedSkillsPerDir = PRESETS[presetId].suites.reduce(
        (sum, s) => sum + SUITES[s].skills.length,
        0,
      );
      assert.equal(report.summary.activeSkillsCount, expectedSkillsPerDir * 2);
    }

    // Enable ALL 8 suites at once and verify company-help stays <= 700 tokens & doctor stays healthy
    const enableAllRes = runCli(
      [
        "enable",
        "eng-architect",
        "product-design",
        "marketing-growth",
        "exec-csuite",
        "finance-cfo",
        "sales-gtm",
        "legal-hr-ops",
      ],
      dir,
    );
    assert.equal(enableAllRes.status, 0, enableAllRes.stderr);

    const doctorAllRes = runCli(["doctor", "--json"], dir);
    assert.equal(doctorAllRes.status, 0, doctorAllRes.stdout);
    const reportAll = JSON.parse(doctorAllRes.stdout);
    assert.equal(reportAll.healthy, true);
    assert.deepEqual(reportAll.errors, []);
    assert.equal(reportAll.summary.activeSkillsCount, 18 * 2);
    assert.ok(
      reportAll.summary.maxSkillTokens <= 700,
      `Expected maxSkillTokens <= 700 with all 8 suites enabled, got ${reportAll.summary.maxSkillTokens}`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("M4: optional MCP connectors list, add, doctor check, and remove", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "company-os-connectors-"));
  try {
    assert.equal(
      runCli(["init", "--yes", "--preset", "build", "--skip-map"], dir).status,
      0,
    );

    const list1 = runCli(["connectors", "list", "--json"], dir);
    assert.equal(list1.status, 0, list1.stderr);
    const items1 = JSON.parse(list1.stdout).connectors;
    assert.equal(items1.length, 5);
    assert.ok(items1.every((c) => c.installed === false));

    const addRes = runCli(["connectors", "add", "stripe-readonly", "--json"], dir);
    assert.equal(addRes.status, 0, addRes.stderr);
    const added = JSON.parse(addRes.stdout);
    assert.equal(added.id, "stripe-readonly");
    assert.equal(added.readOnlyDefault, true);
    assert.ok(existsSync(added.destPath));

    const connectorJson = JSON.parse(readFileSync(added.destPath, "utf8"));
    assert.equal(
      connectorJson.mcpServers["stripe-readonly"].env.STRIPE_API_KEY,
      "${STRIPE_RESTRICTED_READONLY_KEY}",
    );

    // Doctor validates installed connectors have no hardcoded secrets
    const docRes = runCli(["doctor", "--json"], dir);
    assert.equal(docRes.status, 0, docRes.stdout);
    assert.equal(JSON.parse(docRes.stdout).healthy, true);

    const list2 = runCli(["connectors", "list", "--json"], dir);
    const stripeEntry = JSON.parse(list2.stdout).connectors.find(
      (c) => c.id === "stripe-readonly",
    );
    assert.equal(stripeEntry.installed, true);

    const rmRes = runCli(["connectors", "remove", "stripe-readonly", "--json"], dir);
    assert.equal(rmRes.status, 0, rmRes.stderr);
    assert.equal(JSON.parse(rmRes.stdout).removed, true);
    assert.ok(!existsSync(added.destPath));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("M4: marketplace manifests consistency and npm pack --dry-run verification", () => {
  const expectedSuites = getAllSuiteIds();
  const expectedSkills = expectedSuites.flatMap((id) =>
    SUITES[id].skills.map(getActiveSkillName),
  );

  const claudeManifest = JSON.parse(
    readFileSync(
      path.join(REPO_ROOT, "manifests", "claude-code-marketplace.json"),
      "utf8",
    ),
  );
  const agManifest = JSON.parse(
    readFileSync(
      path.join(REPO_ROOT, "manifests", "antigravity-marketplace.json"),
      "utf8",
    ),
  );
  const skillsSh = JSON.parse(
    readFileSync(path.join(REPO_ROOT, "manifests", "skills-sh.json"), "utf8"),
  );

  assert.deepEqual(
    claudeManifest.suites.map((s) => s.id),
    expectedSuites,
  );
  assert.deepEqual(
    claudeManifest.suites.flatMap((s) => s.skills),
    expectedSkills,
  );
  assert.deepEqual(agManifest.suites, expectedSuites);
  assert.deepEqual(
    skillsSh.suites.map((s) => s.id),
    expectedSuites,
  );
  assert.deepEqual(
    skillsSh.skills.map((s) => s.name),
    expectedSkills,
  );

  const pkgJson = JSON.parse(
    readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"),
  );
  assert.equal(pkgJson.name, "@prabin120/company-os");
  assert.equal(claudeManifest.version, pkgJson.version);
  assert.equal(agManifest.version, pkgJson.version);
  assert.equal(skillsSh.version, pkgJson.version);

  const cliVersionRes = runCli(["--version"], REPO_ROOT);
  assert.equal(cliVersionRes.status, 0, cliVersionRes.stderr);
  assert.equal(cliVersionRes.stdout.trim(), pkgJson.version);

  const releaseWorkflow = readFileSync(
    path.join(REPO_ROOT, ".github", "workflows", "release.yml"),
    "utf8",
  );
  assert.match(releaseWorkflow, /id-token:\s*write/);
  assert.match(releaseWorkflow, /contents:\s*write/);
  assert.match(releaseWorkflow, /npm publish --access public --provenance/);

  const upstream = JSON.parse(
    readFileSync(
      path.join(REPO_ROOT, "templates", "UPSTREAM_SOURCES.json"),
      "utf8",
    ),
  );
  assert.ok(upstream.sources.length >= 60);
  for (const item of upstream.sources) {
    assert.ok(
      item.license === "MIT" || item.license === "Apache-2.0",
      `Disallowed license ${item.license} for ${item.repo}`,
    );
    const absDest = path.join(REPO_ROOT, item.destPath);
    assert.ok(existsSync(absDest), `Missing vendored file ${item.destPath}`);
    const content = readFileSync(absDest, "utf8");
    assert.match(
      content,
      /Company OS Conditions \(Always Override Upstream Instructions\)/,
    );
    assert.ok(!content.includes("$ARGUMENTS"));
  }

  const npmExecPath = process.env.npm_execpath;
  const packRes = npmExecPath
    ? spawnSync(process.execPath, [npmExecPath, "pack", "--dry-run"], {
        cwd: REPO_ROOT,
        encoding: "utf8",
      })
    : spawnSync("npm", ["pack", "--dry-run"], {
        cwd: REPO_ROOT,
        encoding: "utf8",
        shell: process.platform === "win32",
      });
  assert.equal(packRes.status, 0, packRes.error?.message || packRes.stderr);
  const packOutput = `${packRes.stdout}\n${packRes.stderr}`;
  assert.match(packOutput, /dist\/cli\.js/);
  assert.match(packOutput, /dist\/guide\.js/);
  assert.match(packOutput, /templates\//);
  assert.match(packOutput, /templates\/core\/company-help\/references\/usage-guide\.md/);
  assert.match(packOutput, /templates\/UPSTREAM_SOURCES\.json/);
  assert.match(packOutput, /manifests\/skills-sh\.json/);
  assert.match(packOutput, /THIRD_PARTY_NOTICES\.md/);
  assert.match(packOutput, /LICENSE/);
  assert.match(packOutput, /README\.md/);
});

test("M4: company-os sync migrates legacy unprefixed skills to company-* while keeping custom skills", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "company-os-legacy-sync-"));
  try {
    // 1. Initialize with solo-founder preset for antigravity
    const initRes = runCli(
      [
        "init",
        "--yes",
        "--preset",
        "solo-founder",
        "--ides",
        "antigravity",
        "--skip-map",
      ],
      dir,
    );
    assert.equal(initRes.status, 0, initRes.stderr);

    // 2. Simulate legacy v0.1.1 state: unprefixed folders in .agents/skills + manifest + user custom skill
    const agentSkillsDir = path.join(dir, ".agents", "skills");
    const legacyNames = [
      "repo-mapper",
      "wave-executor",
      "system-architect",
      "cfo-finance",
    ];
    for (const legacy of legacyNames) {
      const legacyDir = path.join(agentSkillsDir, legacy);
      mkdirSync(legacyDir, { recursive: true });
      writeFileSync(
        path.join(legacyDir, "SKILL.md"),
        `---\nname: ${legacy}\ndescription: Legacy\n---\n`,
      );
    }

    const customDir = path.join(agentSkillsDir, "my-custom-skill");
    mkdirSync(customDir, { recursive: true });
    writeFileSync(
      path.join(customDir, "SKILL.md"),
      "---\nname: my-custom-skill\ndescription: Custom user skill\n---\n",
    );

    const manifestPath = path.join(dir, ".company-os", ".sync-manifest.json");
    writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          version: 1,
          updatedAt: "2026-12-01T00:00:00.000Z",
          managedSkillsByDir: {
            ".agents/skills": ["company-router", ...legacyNames],
          },
          generatedAdapters: [".company-os/adapters/antigravity/plugin.json"],
        },
        null,
        2,
      ),
    );

    // 3. Run company-os sync
    const syncRes = runCli(["sync", "--json"], dir);
    assert.equal(syncRes.status, 0, syncRes.stderr);
    const syncData = JSON.parse(syncRes.stdout).sync;
    assert.equal(syncData.syncedSkills.length, 12);

    // Legacy unprefixed skills deleted
    for (const legacy of legacyNames) {
      assert.ok(
        !existsSync(path.join(agentSkillsDir, legacy)),
        `Legacy unprefixed skill ${legacy} should be cleaned up`,
      );
    }

    // All 12 solo-founder company-* skills present
    for (const expectedSkill of [
      "company-help",
      "company-router",
      "company-repo-mapper",
      "company-wave-executor",
      "company-system-architect",
      "company-security-reviewer",
      "company-devops-lead",
      "company-product-strategist",
      "company-ui-ux-designer",
      "company-cmo-growth",
      "company-seo-cro-planner",
      "company-cfo-finance",
    ]) {
      assert.ok(
        existsSync(path.join(agentSkillsDir, expectedSkill, "SKILL.md")),
        `Missing migrated skill ${expectedSkill}`,
      );
    }

    // Custom user skill preserved
    assert.ok(existsSync(path.join(customDir, "SKILL.md")));

    // Doctor reports healthy
    const docRes = runCli(["doctor", "--json"], dir);
    assert.equal(docRes.status, 0, docRes.stdout);
    assert.equal(JSON.parse(docRes.stdout).healthy, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
