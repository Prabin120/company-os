import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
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
const HOOK_PATH = path.join(REPO_ROOT, "dist", "safety-hook.js");

function runCli(args, cwd, input) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    cwd,
    encoding: "utf8",
    input,
  });
}

function runSafetyHook(payload, cwd) {
  return spawnSync(process.execPath, [HOOK_PATH], {
    cwd,
    encoding: "utf8",
    input: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}

function createSampleGitRepo() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "company-os-m1-"));
  mkdirSync(path.join(dir, ".claude", "skills", "my-custom-skill"), {
    recursive: true,
  });
  writeFileSync(
    path.join(dir, ".claude", "skills", "my-custom-skill", "SKILL.md"),
    "---\nname: my-custom-skill\ndescription: Custom user skill\n---\n# Custom\n",
  );
  mkdirSync(path.join(dir, ".agents"), { recursive: true });
  mkdirSync(path.join(dir, "src", "billing"), { recursive: true });
  mkdirSync(path.join(dir, "src", "auth"), { recursive: true });

  writeFileSync(
    path.join(dir, "src", "billing", "checkout.ts"),
    `/**\n * Creates Stripe checkout sessions for active plans.\n */\nexport function createCheckoutSession(planId: string) {\n  return { planId };\n}\n`,
  );
  writeFileSync(
    path.join(dir, "src", "billing", "webhooks.ts"),
    `// Handles Stripe billing webhooks.\nexport function handleWebhook(payload: string) {\n  return payload.length;\n}\n`,
  );
  writeFileSync(
    path.join(dir, "src", "auth", "jwt.ts"),
    `/**\n * Signs and verifies user JWT sessions.\n */\nexport function verifySession(token: string) {\n  return Boolean(token);\n}\n`,
  );

  execFileSync("git", ["init"], { cwd: dir, stdio: "ignore" });
  execFileSync("git", ["config", "user.name", "Test User"], {
    cwd: dir,
    stdio: "ignore",
  });
  execFileSync("git", ["config", "user.email", "test@example.com"], {
    cwd: dir,
    stdio: "ignore",
  });
  execFileSync("git", ["add", "."], { cwd: dir, stdio: "ignore" });
  execFileSync("git", ["commit", "-m", "initial commit"], {
    cwd: dir,
    stdio: "ignore",
  });
  return dir;
}

test("M1: init, vault/zero-token sync, custom skill preservation, enable/disable, preset, approval", () => {
  const projectDir = createSampleGitRepo();
  try {
    const initRes = runCli(
      ["init", "--yes", "--preset", "build", "--ides", "claude-code,antigravity", "--json"],
      projectDir,
    );
    assert.equal(initRes.status, 0, initRes.stderr);
    const initData = JSON.parse(initRes.stdout);
    assert.equal(initData.sync.estimatedIdleTokens, 1030);

    // Vault contains all 8 suites
    const vaultSuites = readdirSync(
      path.join(projectDir, ".company-os", "suites"),
    );
    for (const expectedSuite of [
      "core",
      "eng-architect",
      "product-design",
      "marketing-growth",
      "exec-csuite",
      "finance-cfo",
      "sales-gtm",
      "legal-hr-ops",
    ]) {
      assert.ok(vaultSuites.includes(expectedSuite), `Missing vault suite ${expectedSuite}`);
    }

    // Active IDE folders contain ONLY enabled /company-* skills + custom user skills
    const claudeSkills = readdirSync(path.join(projectDir, ".claude", "skills"));
    const agentSkills = readdirSync(path.join(projectDir, ".agents", "skills"));
    for (const enabledSkill of [
      "company-help",
      "company-router",
      "company-repo-mapper",
      "company-wave-executor",
      "company-system-architect",
      "company-security-reviewer",
      "company-devops-lead",
      "company-product-strategist",
      "company-ui-ux-designer",
    ]) {
      assert.ok(claudeSkills.includes(enabledSkill), `Missing claude skill ${enabledSkill}`);
      assert.ok(agentSkills.includes(enabledSkill), `Missing agent skill ${enabledSkill}`);
    }
    assert.ok(
      existsSync(
        path.join(
          projectDir,
          ".agents",
          "skills",
          "company-help",
          "references",
          "usage-guide.md",
        ),
      ),
      "company-help should include references/usage-guide.md",
    );
    assert.ok(claudeSkills.includes("my-custom-skill"), "Custom user skill must be preserved");
    assert.ok(!claudeSkills.includes("company-cfo-finance"), "Dormant skill must not be in .claude/skills");
    assert.ok(!claudeSkills.includes("cfo-finance"), "Legacy unprefixed skill must not be in .claude/skills");
    assert.ok(!agentSkills.includes("company-cfo-finance"), "Dormant skill must not be in .agents/skills");

    // Native plugin adapters generated
    assert.ok(existsSync(path.join(projectDir, ".claude-plugin", "plugin.json")));
    assert.ok(
      existsSync(
        path.join(projectDir, ".company-os", "adapters", "antigravity", "plugin.json"),
      ),
    );

    // No $ARGUMENTS anywhere in synced skills, active skills declare name: company-* & Company OS description
    for (const skill of agentSkills) {
      const skillMd = readFileSync(
        path.join(projectDir, ".agents", "skills", skill, "SKILL.md"),
        "utf8",
      );
      assert.ok(!skillMd.includes("$ARGUMENTS"), `${skill} must not use $ARGUMENTS`);
      if (skill.startsWith("company-")) {
        assert.match(skillMd, new RegExp(`^name: ${skill}\\r?$`, "m"));
        assert.match(skillMd, /^description: Company OS \(/m);
      }
    }
    const routerMd = readFileSync(
      path.join(projectDir, ".agents", "skills", "company-router", "SKILL.md"),
      "utf8",
    );
    assert.match(routerMd, /Dormant suites \(0 idle tokens\):.*finance-cfo/);
    assert.match(routerMd, /Save Plan During Analysis \(Before Approval\)/);
    assert.match(routerMd, /\.company-os\/plans\/<task-id>\/plan\.md/);

    const safetyPolicyMd = readFileSync(
      path.join(projectDir, ".company-os", "SAFETY_POLICY.md"),
      "utf8",
    );
    assert.match(safetyPolicyMd, /Save Plan & Analysis Trace Before Approval/);
    assert.match(safetyPolicyMd, /\.company-os\/plans\/<task-id>\/plan\.md/);

    // Verify status, guide, and help commands
    const statusRes = runCli(["status", "--json"], projectDir);
    assert.equal(statusRes.status, 0, statusRes.stderr);
    const statusJson = JSON.parse(statusRes.stdout);
    assert.ok(statusJson.activeSkills.includes("company-help"));
    assert.ok(statusJson.activeSkills.includes("company-system-architect"));

    const guideRes = runCli(["guide"], projectDir);
    assert.equal(guideRes.status, 0, guideRes.stderr);
    assert.match(guideRes.stdout, /\/company-system-architect/);

    const guideSkillsRes = runCli(["guide", "skills"], projectDir);
    assert.equal(guideSkillsRes.status, 0, guideSkillsRes.stderr);
    assert.match(guideSkillsRes.stdout, /Try: \/company-router/);

    const helpRes = runCli(["help"], projectDir);
    assert.equal(helpRes.status, 0, helpRes.stderr);
    assert.match(helpRes.stdout, /\/company-help/);

    // Enable finance-cfo
    const enableRes = runCli(["enable", "finance-cfo", "--json"], projectDir);
    assert.equal(enableRes.status, 0, enableRes.stderr);
    assert.ok(existsSync(path.join(projectDir, ".claude", "skills", "company-cfo-finance", "SKILL.md")));
    assert.ok(existsSync(path.join(projectDir, ".agents", "skills", "company-cfo-finance", "SKILL.md")));

    // Disable finance-cfo -> deleted from active IDE dirs, still in vault
    const disableRes = runCli(["disable", "finance-cfo", "--json"], projectDir);
    assert.equal(disableRes.status, 0, disableRes.stderr);
    assert.ok(!existsSync(path.join(projectDir, ".claude", "skills", "company-cfo-finance")));
    assert.ok(!existsSync(path.join(projectDir, ".agents", "skills", "company-cfo-finance")));
    assert.ok(
      existsSync(
        path.join(projectDir, ".company-os", "suites", "finance-cfo", "cfo-finance", "SKILL.md"),
      ),
    );
    assert.ok(
      existsSync(path.join(projectDir, ".claude", "skills", "my-custom-skill", "SKILL.md")),
      "Custom user skill must still exist after disable",
    );

    // Disabling core must fail
    const disableCoreRes = runCli(["disable", "core"], projectDir);
    assert.notEqual(disableCoreRes.status, 0);

    // Preset solo-founder -> 1550 idle tokens
    const presetRes = runCli(["preset", "solo-founder", "--json"], projectDir);
    assert.equal(presetRes.status, 0, presetRes.stderr);
    const presetData = JSON.parse(presetRes.stdout);
    assert.equal(presetData.sync.estimatedIdleTokens, 1550);

    // Approval auto
    const approvalRes = runCli(["approval", "auto", "--json"], projectDir);
    assert.equal(approvalRes.status, 0, approvalRes.stderr);
    assert.equal(JSON.parse(approvalRes.stdout).approvalMode, "auto");
  } finally {
    rmSync(projectDir, { recursive: true, force: true });
  }
});

test("M1: deterministic mapper and incremental git-diff sync (uncommitted + committed)", async () => {
  const projectDir = createSampleGitRepo();
  try {
    const initRes = runCli(["init", "--yes", "--preset", "minimal"], projectDir);
    assert.equal(initRes.status, 0, initRes.stderr);

    const indexMdPath = path.join(projectDir, ".company-os", "knowledge", "INDEX.md");
    const billingMdPath = path.join(projectDir, ".company-os", "knowledge", "billing.md");
    const authMdPath = path.join(projectDir, ".company-os", "knowledge", "auth.md");

    assert.ok(existsSync(indexMdPath));
    assert.ok(existsSync(billingMdPath));
    assert.ok(existsSync(authMdPath));

    const billingContent = readFileSync(billingMdPath, "utf8");
    assert.match(billingContent, /createCheckoutSession/);
    assert.match(billingContent, /handleWebhook/);

    const authMtimeBefore = statSync(authMdPath).mtimeMs;
    await new Promise((resolve) => setTimeout(resolve, 25));

    // Uncommitted change in billing only
    writeFileSync(
      path.join(projectDir, "src", "billing", "limits.ts"),
      `/**\n * Enforces plan usage quotas.\n */\nexport function checkQuota(orgId: string) {\n  return orgId.length > 0;\n}\n`,
    );

    const incUncommitted = runCli(["map", "--incremental", "--json"], projectDir);
    assert.equal(incUncommitted.status, 0, incUncommitted.stderr);
    const incData1 = JSON.parse(incUncommitted.stdout);
    assert.equal(incData1.mode, "incremental");
    assert.deepEqual(incData1.updatedFeatures, ["billing"]);
    assert.ok(incData1.skippedFeatures.includes("auth"));
    assert.equal(statSync(authMdPath).mtimeMs, authMtimeBefore);
    assert.match(readFileSync(billingMdPath, "utf8"), /checkQuota/);

    // Commit the billing change and run incremental again across commits
    execFileSync("git", ["add", "src/billing/limits.ts"], { cwd: projectDir, stdio: "ignore" });
    execFileSync("git", ["commit", "-m", "add billing limits"], {
      cwd: projectDir,
      stdio: "ignore",
    });

    const incCommitted = runCli(["map", "--incremental", "--json"], projectDir);
    assert.equal(incCommitted.status, 0, incCommitted.stderr);
    const incData2 = JSON.parse(incCommitted.stdout);
    assert.equal(incData2.mode, "incremental");
    assert.deepEqual(incData2.updatedFeatures, ["billing"]);
    assert.ok(incData2.skippedFeatures.includes("auth"));

    // Unstaged modification to an existing tracked file (" M src/billing/checkout.ts" on line 1)
    writeFileSync(
      path.join(projectDir, "src", "billing", "checkout.ts"),
      `/**\n * Creates Stripe checkout sessions for active plans.\n */\nexport function createCheckoutSession(planId: string) {\n  return { planId };\n}\nexport function createPortalSession(customerId: string) {\n  return { customerId };\n}\n`,
    );
    const incTrackedModified = runCli(["map", "--incremental", "--json"], projectDir);
    assert.equal(incTrackedModified.status, 0, incTrackedModified.stderr);
    const incData3 = JSON.parse(incTrackedModified.stdout);
    assert.equal(incData3.mode, "incremental");
    assert.deepEqual(incData3.updatedFeatures, ["billing"]);
    assert.ok(incData3.skippedFeatures.includes("auth"));
    assert.match(readFileSync(billingMdPath, "utf8"), /createPortalSession/);
  } finally {
    rmSync(projectDir, { recursive: true, force: true });
  }
});

test("M1: 3-layer safety validator and PreToolUse safety-hook enforcement", () => {
  const projectDir = createSampleGitRepo();
  try {
    runCli(["init", "--yes", "--preset", "minimal", "--approval", "auto"], projectDir);

    // Safe local commands -> exit 0
    for (const safeCmd of ["git status", "git diff", "npm test"]) {
      const cliRes = runCli(["check-cmd", safeCmd], projectDir);
      assert.equal(cliRes.status, 0, `Expected allow for "${safeCmd}": ${cliRes.stdout}`);
      const hookRes = runSafetyHook(
        { tool_name: "Bash", tool_input: { command: safeCmd } },
        projectDir,
      );
      assert.equal(hookRes.status, 0, `Hook should allow "${safeCmd}": ${hookRes.stderr}`);
    }

    // High-impact local commands -> check-cmd exit 1, hook exit 0 (require_approval, not hard-blocked)
    for (const approvalCmd of ['git commit -m "feat: add billing"', "npm install zod"]) {
      const cliRes = runCli(["check-cmd", approvalCmd], projectDir);
      assert.equal(cliRes.status, 1, `Expected require_approval for "${approvalCmd}"`);
    }

    // Hard-blocked destructive/external commands -> exit 2 even in auto mode
    const blockedCommands = [
      "git push origin main",
      "git push --force",
      "git -C . push",
      "git reset --hard HEAD~1",
      "rm -rf ./tmp",
      'psql "$DATABASE_URL" -c "DROP TABLE users;"',
      "npx prisma migrate deploy",
      "npx drizzle-kit push",
      'psql "$DATABASE_URL" -c "DELETE FROM sessions;"',
      "terraform apply -auto-approve",
      "kubectl delete pod api-1",
      "npm publish",
      "echo ok && git push origin main",
    ];

    for (const badCmd of blockedCommands) {
      const cliRes = runCli(["check-cmd", badCmd], projectDir);
      assert.equal(cliRes.status, 2, `Expected block for "${badCmd}", got ${cliRes.status}`);
      const hookRes = runSafetyHook(
        { tool_name: "Bash", tool_input: { command: badCmd } },
        projectDir,
      );
      assert.equal(hookRes.status, 2, `Hook must exit 2 for "${badCmd}"`);
      assert.match(hookRes.stderr, /BLOCKED/);
    }

    // Sensitive file writes blocked via PreToolUse and check-cmd --file
    for (const badFile of [".env", ".env.production", "certs/prod.key", "server.pem", "../../etc/passwd"]) {
      const fileCli = runCli(["check-cmd", "--file", badFile], projectDir);
      assert.equal(fileCli.status, 2, `Expected block for file "${badFile}"`);
      const hookRes = runSafetyHook(
        { tool_name: "Write", tool_input: { file_path: badFile } },
        projectDir,
      );
      assert.equal(hookRes.status, 2, `Hook must exit 2 for file "${badFile}"`);
    }

    // .env.example must be allowed
    const envExampleCli = runCli(["check-cmd", "--file", ".env.example"], projectDir);
    assert.equal(envExampleCli.status, 0);
    const envExampleHook = runSafetyHook(
      { tool_name: "Write", tool_input: { file_path: ".env.example" } },
      projectDir,
    );
    assert.equal(envExampleHook.status, 0);
  } finally {
    rmSync(projectDir, { recursive: true, force: true });
  }
});
