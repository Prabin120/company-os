import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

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

function makeTempProject() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "company-os-m2-"));
  const initRes = runCli(
    ["init", "--yes", "--preset", "build", "--skip-map"],
    dir,
  );
  assert.equal(initRes.status, 0, initRes.stderr);
  return dir;
}

function buildValidHandoff(overrides = {}) {
  return {
    schemaVersion: 1,
    taskId: "add-billing-webhooks",
    title: "Add Billing Webhooks",
    leadSpecialist: "system-architect",
    approvalMode: "manual",
    highRiskFlags: [],
    advisoryNotes: [
      {
        specialist: "cfo-finance",
        round: 1,
        briefWords: 45,
        summary: "Verify idempotent event replay before crediting usage quotas.",
        knowledgeRefs: [".company-os/knowledge/billing.md"],
      },
    ],
    waves: [
      {
        waveId: 1,
        description: "Parallel disjoint modules",
        tasks: [
          {
            id: "task-webhook-handler",
            title: "Implement webhook verifier",
            tier: "balanced",
            summary: "Verify Stripe webhook signatures.",
            targetFiles: ["src/api/webhooks.ts"],
            readOnlyFiles: ["src/types/events.ts"],
            verificationCommand: "npm test",
          },
          {
            id: "task-ui-banner",
            title: "Add billing status banner",
            tier: "fast",
            summary: "Render subscription status badge.",
            targetFiles: ["src/ui/billing-banner.tsx"],
            readOnlyFiles: ["src/types/events.ts"],
            verificationCommand: "npm run typecheck",
          },
        ],
      },
      {
        waveId: 2,
        description: "Integration test wave",
        tasks: [
          {
            id: "task-webhook-tests",
            title: "Add webhook tests",
            tier: "fast",
            summary: "Test webhook verification and banner.",
            targetFiles: ["tests/webhooks.test.mjs"],
            readOnlyFiles: ["src/api/webhooks.ts"],
            verificationCommand: "npm test",
          },
        ],
      },
    ],
    ...overrides,
  };
}

test("M2: plan-init workspace scaffolding and boardroom-brief word budget", () => {
  const dir = makeTempProject();
  try {
    const planRes = runCli(
      [
        "plan-init",
        "billing-v2",
        "--title",
        "Billing V2 Rollout",
        "--lead",
        "system-architect",
        "--consult",
        "cfo-finance,security-reviewer",
        "--knowledge",
        "billing,auth",
      ],
      dir,
    );
    assert.equal(planRes.status, 0, planRes.stderr);

    const planDir = path.join(dir, ".company-os", "plans", "billing-v2");
    assert.ok(existsSync(path.join(planDir, "plan.md")));
    assert.ok(existsSync(path.join(planDir, "handoff.json")));
    assert.ok(existsSync(path.join(planDir, "advisory-requests", "cfo-finance.md")));
    assert.ok(existsSync(path.join(planDir, "advisory-requests", "security-reviewer.md")));

    const planMd = readFileSync(path.join(planDir, "plan.md"), "utf8");
    assert.match(planMd, /\*\*Status\*\*:\s*`draft`/);
    assert.match(planMd, /\*\*Created At\*\*:\s*`\d{4}-\d{2}-\d{2}T/);
    assert.match(planMd, /## Analysis & Planning Trace/);
    assert.match(planMd, /Advisory Note — cfo-finance/);
    assert.match(planMd, /Advisory Note — security-reviewer/);

    // Compact boardroom-brief <= 200 words succeeds
    const briefOk = runCli(
      [
        "boardroom-brief",
        "--from",
        "system-architect",
        "--to",
        "cfo-finance",
        "--task",
        "billing-v2",
        "--brief",
        "Please review per-seat webhook metering cost impact on margins.",
        "--knowledge",
        "billing",
      ],
      dir,
    );
    assert.equal(briefOk.status, 0, briefOk.stderr);
    assert.match(briefOk.stdout, /Brief Word Count\*\*: 9 \/ 200/);

    // Oversized > 200 words fails
    const oversizedWords = Array.from({ length: 205 }, (_, i) => `word${i}`).join(" ");
    const briefTooLong = runCli(
      [
        "boardroom-brief",
        "--from",
        "system-architect",
        "--to",
        "cfo-finance",
        "--task",
        "billing-v2",
        "--brief",
        oversizedWords,
      ],
      dir,
    );
    assert.notEqual(briefTooLong.status, 0);
    assert.match(briefTooLong.stderr, /exceeding the 200-word/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("M2: validate-handoff enforces schema, disjoint waves, boardroom bounds, safety, and high-risk auto gate", () => {
  const dir = makeTempProject();
  try {
    const handoffFile = path.join(dir, "handoff.test.json");
    const validate = (obj, extraArgs = []) => {
      writeFileSync(handoffFile, JSON.stringify(obj, null, 2));
      return runCli(["validate-handoff", handoffFile, "--json", ...extraArgs], dir);
    };

    // 1. Valid disjoint multi-wave contract
    const okRes = validate(buildValidHandoff(), ["--strict"]);
    assert.equal(okRes.status, 0, okRes.stdout + okRes.stderr);
    const okData = JSON.parse(okRes.stdout);
    assert.equal(okData.valid, true);
    assert.equal(okData.stats.fastOrBalancedTasks, 3);

    // 2. Write-write conflict in same wave
    const writeConflict = buildValidHandoff();
    writeConflict.waves[0].tasks[1].targetFiles = ["src/api/webhooks.ts"];
    const wcRes = validate(writeConflict);
    assert.equal(wcRes.status, 1);
    assert.ok(
      JSON.parse(wcRes.stdout).errors.some((e) => e.code === "DISJOINT_WRITE_CONFLICT"),
    );

    // 3. Prefix conflict in same wave (directory vs file inside it)
    const prefixConflict = buildValidHandoff();
    prefixConflict.waves[0].tasks[1].targetFiles = ["src/api"];
    const pcRes = validate(prefixConflict);
    assert.equal(pcRes.status, 1);
    assert.ok(
      JSON.parse(pcRes.stdout).errors.some((e) => e.code === "DISJOINT_PATH_PREFIX_CONFLICT"),
    );

    // 4. Intra-wave read/write hazard -> warning non-strict, error in --strict
    const rwHazard = buildValidHandoff();
    rwHazard.waves[0].tasks[1].readOnlyFiles = ["src/api/webhooks.ts"];
    const rwWarn = validate(rwHazard);
    assert.equal(rwWarn.status, 0);
    assert.ok(
      JSON.parse(rwWarn.stdout).warnings.some((w) => w.code === "INTRA_WAVE_READ_WRITE_HAZARD"),
    );
    const rwStrict = validate(rwHazard, ["--strict"]);
    assert.equal(rwStrict.status, 1);
    assert.ok(
      JSON.parse(rwStrict.stdout).errors.some((e) => e.code === "INTRA_WAVE_READ_WRITE_HAZARD"),
    );

    // 5. Boardroom > 1 round or > 200 briefWords fails
    const badRounds = buildValidHandoff({
      advisoryNotes: [
        { specialist: "cfo-finance", round: 2, briefWords: 40, summary: "Second round." },
      ],
    });
    assert.ok(
      JSON.parse(validate(badRounds).stdout).errors.some(
        (e) => e.code === "BOARDROOM_MAX_ROUNDS_EXCEEDED",
      ),
    );

    const badWords = buildValidHandoff({
      advisoryNotes: [
        { specialist: "cfo-finance", round: 1, briefWords: 220, summary: "Too wordy." },
      ],
    });
    assert.ok(
      JSON.parse(validate(badWords).stdout).errors.some(
        (e) => e.code === "BOARDROOM_BRIEF_WORD_LIMIT",
      ),
    );

    // 6. Sensitive .env target file and blocked verification command fail
    const badFile = buildValidHandoff();
    badFile.waves[0].tasks[0].targetFiles = [".env"];
    assert.ok(
      JSON.parse(validate(badFile).stdout).errors.some(
        (e) => e.code === "BLOCKED_SENSITIVE_TARGET_FILE",
      ),
    );

    const badCmd = buildValidHandoff();
    badCmd.waves[0].tasks[0].verificationCommand = "git push origin main";
    assert.ok(
      JSON.parse(validate(badCmd).stdout).errors.some(
        (e) => e.code === "BLOCKED_VERIFICATION_COMMAND",
      ),
    );

    // 7. Auto mode still forces effectiveApprovalRequired=true when high-risk paths touched
    assert.equal(runCli(["approval", "auto"], dir).status, 0);
    const autoHighRisk = buildValidHandoff({ approvalMode: "auto" });
    autoHighRisk.waves[0].tasks[0].targetFiles = ["prisma/schema.prisma"];
    autoHighRisk.waves[0].tasks[1].targetFiles = ["src/billing/webhooks.ts"];
    autoHighRisk.waves[1].tasks[0].targetFiles = ["src/auth/jwt.ts"];

    const riskRes = validate(autoHighRisk);
    assert.equal(riskRes.status, 0, riskRes.stdout);
    const riskData = JSON.parse(riskRes.stdout);
    assert.equal(riskData.effectiveApprovalRequired, true);
    assert.ok(riskData.detectedHighRiskFlags.includes("db_migration"));
    assert.ok(riskData.detectedHighRiskFlags.includes("billing"));
    assert.ok(riskData.detectedHighRiskFlags.includes("auth"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("M2: validate-handoff requires populated sibling plan.md for workspace handoff.json", () => {
  const dir = makeTempProject();
  try {
    const planRes = runCli(
      [
        "plan-init",
        "plan-check",
        "--title",
        "Plan Persistence Check",
        "--lead",
        "system-architect",
      ],
      dir,
    );
    assert.equal(planRes.status, 0, planRes.stderr);

    const planDir = path.join(dir, ".company-os", "plans", "plan-check");
    const planPath = path.join(planDir, "plan.md");
    const handoffPath = path.join(planDir, "handoff.json");
    const scaffoldedPlan = readFileSync(planPath, "utf8");

    writeFileSync(
      handoffPath,
      JSON.stringify(buildValidHandoff({ taskId: "plan-check" }), null, 2),
    );

    // 1. Untouched scaffold placeholder -> warning in non-strict, error in --strict
    const unpopWarn = runCli(["validate-handoff", handoffPath, "--json"], dir);
    assert.equal(unpopWarn.status, 0, unpopWarn.stdout);
    assert.ok(
      JSON.parse(unpopWarn.stdout).warnings.some((w) => w.code === "UNPOPULATED_PLAN_MD"),
    );

    const unpopStrict = runCli(
      ["validate-handoff", handoffPath, "--strict", "--json"],
      dir,
    );
    assert.equal(unpopStrict.status, 1);
    assert.ok(
      JSON.parse(unpopStrict.stdout).errors.some((e) => e.code === "UNPOPULATED_PLAN_MD"),
    );

    // 2. Empty plan.md -> error EMPTY_PLAN_MD
    writeFileSync(planPath, "   \n");
    const emptyRes = runCli(["validate-handoff", handoffPath, "--json"], dir);
    assert.equal(emptyRes.status, 1);
    assert.ok(
      JSON.parse(emptyRes.stdout).errors.some((e) => e.code === "EMPTY_PLAN_MD"),
    );

    // 3. Missing plan.md -> error MISSING_PLAN_MD
    rmSync(planPath, { force: true });
    const missingRes = runCli(["validate-handoff", handoffPath, "--json"], dir);
    assert.equal(missingRes.status, 1);
    assert.ok(
      JSON.parse(missingRes.stdout).errors.some((e) => e.code === "MISSING_PLAN_MD"),
    );

    // 4. Populated plan.md -> passes --strict
    writeFileSync(
      planPath,
      scaffoldedPlan.replace(
        "_Summarize the problem, non-goals, and acceptance criteria grounded in inspected files._",
        "Persist plan.md and analysis trace on disk before requesting approval.",
      ),
    );
    const validRes = runCli(
      ["validate-handoff", handoffPath, "--strict", "--json"],
      dir,
    );
    assert.equal(validRes.status, 0, validRes.stdout + validRes.stderr);
    const validData = JSON.parse(validRes.stdout);
    assert.equal(validData.valid, true);
    assert.deepEqual(validData.errors, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("M2: telemetry logging and savings benchmark report", () => {
  const dir = makeTempProject();
  try {
    assert.equal(
      runCli(
        [
          "telemetry",
          "log",
          "--type",
          "plan",
          "--tier",
          "reasoning",
          "--input-tokens",
          "2000",
          "--output-tokens",
          "500",
          "--task",
          "feat-x",
          "--specialist",
          "system-architect",
        ],
        dir,
      ).status,
      0,
    );
    assert.equal(
      runCli(
        [
          "telemetry",
          "log",
          "--type",
          "worker",
          "--tier",
          "balanced",
          "--input-tokens",
          "6000",
          "--output-tokens",
          "1500",
          "--task",
          "feat-x",
        ],
        dir,
      ).status,
      0,
    );
    assert.equal(
      runCli(
        [
          "telemetry",
          "log",
          "--type",
          "worker",
          "--tier",
          "fast",
          "--input-tokens",
          "4000",
          "--output-tokens",
          "1000",
          "--task",
          "feat-x",
        ],
        dir,
      ).status,
      0,
    );

    const reportRes = runCli(["telemetry", "report", "--json"], dir);
    assert.equal(reportRes.status, 0, reportRes.stderr);
    const report = JSON.parse(reportRes.stdout);

    assert.equal(report.idleTokens.currentEnabledTokens, 1030);
    assert.ok(report.idleTokens.vaultSavingsTokens > 0);
    assert.ok(report.idleTokens.vsBloatedBaselinePct > 90);
    // 12,500 worker tokens out of 15,000 total -> 83.3% worker share
    assert.ok(report.executionTokens.workerTokenSharePct > 80);
    assert.ok(report.executionTokens.estimatedCostSavingsPct > 50);
    assert.equal(report.operations.planRuns, 1);
    assert.equal(report.operations.workerRuns, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
