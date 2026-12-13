import path from "node:path";
import type { CompanyOsConfig } from "./config.js";

export type SafetyAction = "allow" | "require_approval" | "block";

export type SafetyCategory =
  | "safe_local"
  | "high_impact_local"
  | "destructive_or_external";

export type HighRiskCategory =
  | "db_migration"
  | "auth"
  | "billing"
  | "secrets"
  | "infra"
  | "custom";

export interface HighRiskMatch {
  file: string;
  categories: HighRiskCategory[];
}

export interface SafetyDecision {
  action: SafetyAction;
  category: SafetyCategory;
  ruleId: string;
  reason: string;
  matchedPattern?: string;
  remediation?: string;
}

export type FileOperation = "read" | "write" | "edit" | "delete";

interface CommandRule {
  id: string;
  pattern: RegExp;
  reason: string;
  remediation: string;
}

const BLOCKED_COMMAND_RULES: CommandRule[] = [
  {
    id: "BLOCK_GIT_PUSH",
    pattern:
      /(?:^|\s)(?:(?:sudo|env|command)\s+)*git(?:\s+(?:-[Cc]\s+\S+|--git-dir(?:=|\s+)\S+|--work-tree(?:=|\s+)\S+|--no-pager|-p|--paginate|--bare))*?\s+push(?:\s|$)/i,
    reason: "git push is hard-blocked in all modes (including auto mode).",
    remediation:
      "Review local commits with `git diff` / `git log` and run `git push` yourself manually.",
  },
  {
    id: "BLOCK_GIT_RESET_HARD",
    pattern:
      /(?:^|\s)(?:(?:sudo|env|command)\s+)*git(?:\s+(?:-[Cc]\s+\S+|--git-dir(?:=|\s+)\S+|--work-tree(?:=|\s+)\S+))*?\s+reset\s+[^\n]*--hard(?:\s|$)/i,
    reason: "git reset --hard destroys uncommitted changes and is hard-blocked.",
    remediation:
      "Use `git status` / `git stash` or run `git reset --hard` manually if you intend to discard work.",
  },
  {
    id: "BLOCK_GIT_CLEAN_FORCE",
    pattern:
      /(?:^|\s)(?:(?:sudo|env|command)\s+)*git(?:\s+(?:-[Cc]\s+\S+|--git-dir(?:=|\s+)\S+|--work-tree(?:=|\s+)\S+))*?\s+clean\s+[^\n]*(?:-[a-zA-Z]*f|--force)(?:\s|$)/i,
    reason: "git clean -f permanently deletes untracked files and is hard-blocked.",
    remediation: "Preview untracked files with `git clean -n` and clean manually.",
  },
  {
    id: "BLOCK_SQL_DESTRUCTIVE",
    pattern:
      /\b(?:DROP\s+(?:TABLE|DATABASE|SCHEMA|INDEX|VIEW|FUNCTION|TRIGGER)|TRUNCATE(?:\s+TABLE)?|DELETE\s+FROM|ALTER\s+(?:TABLE|DATABASE|SCHEMA))\b/i,
    reason: "Destructive or schema-altering SQL statements are hard-blocked.",
    remediation:
      "Write an explicit migration file for human review instead of executing destructive SQL directly.",
  },
  {
    id: "BLOCK_ORM_DEPLOY_OR_PUSH",
    pattern:
      /\b(?:prisma\s+migrate\s+(?:deploy|reset)|prisma\s+db\s+push|drizzle-kit\s+(?:push|drop)|typeorm\s+migration:(?:run|revert)|sequelize\s+db:migrate|knex\s+migrate:(?:latest|rollback)|alembic\s+(?:upgrade|downgrade)|flyway\s+(?:migrate|clean))\b/i,
    reason: "Live database migration push/deploy commands are hard-blocked.",
    remediation:
      "Generate the migration locally and output the exact deploy command for the user to run manually.",
  },
  {
    id: "BLOCK_INFRA_DESTRUCTIVE_OR_DEPLOY",
    pattern:
      /\b(?:(?:terraform|tofu)\s+(?:apply|destroy)|pulumi\s+(?:up|destroy)|kubectl\s+(?:delete|apply|patch|replace|scale|drain)|helm\s+(?:uninstall|delete|upgrade|install)|cdk\s+(?:deploy|destroy)|serverless\s+deploy|fly(?:ctl)?\s+deploy|vercel\s+--prod|netlify\s+deploy\s+--prod)\b/i,
    reason: "External infrastructure mutation or production deploy is hard-blocked.",
    remediation:
      "Run read-only plan/diff checks locally and print the deploy command for the user to review and execute.",
  },
  {
    id: "BLOCK_PACKAGE_PUBLISH",
    pattern:
      /\b(?:(?:npm|pnpm|yarn|bun)\s+publish|cargo\s+publish|twine\s+upload|gh\s+release\s+create)\b/i,
    reason: "Publishing packages or releases externally is hard-blocked.",
    remediation:
      "Verify build/pack locally (`npm pack --dry-run`) and let the user publish manually.",
  },
  {
    id: "BLOCK_EXTERNAL_OUTBOUND_EMAIL",
    pattern: /\b(?:sendmail|mailx|mutt)\b/i,
    reason: "Sending external emails via CLI is hard-blocked.",
    remediation:
      "Draft the message into a file for user review and manual sending.",
  },
  {
    id: "BLOCK_STRIPE_LIVE_MUTATION",
    pattern:
      /\bstripe\s+(?:charges|refunds|payouts|subscriptions|customers|invoices|payment_intents)\s+(?:create|update|delete|cancel|finalize|pay|capture)\b/i,
    reason: "Live payment/billing CLI mutations are hard-blocked.",
    remediation:
      "Provide the exact Stripe CLI command for the user to verify and execute manually.",
  },
];

const HIGH_IMPACT_COMMAND_RULES: CommandRule[] = [
  {
    id: "APPROVAL_GIT_COMMIT",
    pattern:
      /(?:^|\s)(?:(?:sudo|env|command)\s+)*git(?:\s+(?:-[Cc]\s+\S+|--git-dir(?:=|\s+)\S+|--work-tree(?:=|\s+)\S+))*?\s+commit(?:\s|$)/i,
    reason: "Creating a git commit is a high-impact local action.",
    remediation: "Confirm commit message and staged diff with the user.",
  },
  {
    id: "APPROVAL_PACKAGE_INSTALL",
    pattern:
      /(?:^|\s)(?:(?:npm|pnpm|yarn|bun)\s+(?:install|i|add|ci|remove|uninstall)|pip3?\s+install|uv\s+(?:add|pip\s+install)|cargo\s+add)\b/i,
    reason: "Installing or modifying dependencies is a high-impact local action.",
    remediation: "Confirm dependency changes and lockfile updates with the user.",
  },
  {
    id: "APPROVAL_LOCAL_MIGRATION_GEN",
    pattern: /\b(?:prisma\s+migrate\s+dev|drizzle-kit\s+generate)\b/i,
    reason: "Generating/applying local dev database migrations requires approval.",
    remediation: "Review generated SQL migration files before proceeding.",
  },
];

const DB_CLI_REGEX =
  /(?:^|\s)(?:sudo\s+|env\s+)?(?:psql|mysql|mariadb|mongosh|mongo|sqlite3)\b/i;

const DB_CLI_WRITE_VERBS_REGEX =
  /\b(?:INSERT\s+INTO|UPDATE\s+\S+\s+SET|DELETE\s+FROM|DROP\s+|ALTER\s+|TRUNCATE\s+|CREATE\s+(?:TABLE|DATABASE|SCHEMA|INDEX)|REPLACE\s+INTO|GRANT\s+|REVOKE\s+|dropDatabase|deleteMany|deleteOne|updateMany|updateOne|insertOne|insertMany|remove\s*\()\b/i;

const SENSITIVE_BASENAME_EXCEPTIONS = [
  /^\.env\.(?:example|sample|template)(?:\..+)?$/i,
  /\.example$/i,
];

const SENSITIVE_PATH_PATTERNS: Array<{ id: string; pattern: RegExp; label: string }> = [
  {
    id: "SENSITIVE_ENV_FILE",
    pattern: /(?:^|\/)\.env(?:\.[^/]+)?$/i,
    label: ".env secret file",
  },
  {
    id: "SENSITIVE_PRIVATE_KEY_EXT",
    pattern: /\.(?:pem|key|p12|pfx|jks|keystore)$/i,
    label: "private key or certificate store",
  },
  {
    id: "SENSITIVE_SSH_KEY",
    pattern: /(?:^|\/)(?:\.ssh\/.*|id_rsa|id_ed25519|id_ecdsa|id_dsa)$/i,
    label: "SSH private key",
  },
  {
    id: "SENSITIVE_CREDENTIALS_FILE",
    pattern:
      /(?:^|\/)(?:credentials\.json|service[-_]?account[^/]*\.json|[^/]*secrets?[^/]*\.(?:json|ya?ml)|\.npmrc|\.pypirc|\.netrc|\.aws\/credentials)$/i,
    label: "credentials or secrets file",
  },
];

function splitShellSegments(command: string): string[] {
  const segments: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i]!;
    const next = command[i + 1];

    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (ch === "\\" && !inSingle) {
      escaped = true;
      current += ch;
      continue;
    }

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }

    if (!inSingle && !inDouble) {
      if ((ch === "&" && next === "&") || (ch === "|" && next === "|")) {
        if (current.trim().length > 0) {
          segments.push(current.trim());
        }
        current = "";
        i += 1;
        continue;
      }

      if (ch === ";" || ch === "|" || ch === "\n") {
        if (current.trim().length > 0) {
          segments.push(current.trim());
        }
        current = "";
        continue;
      }
    }

    current += ch;
  }

  if (current.trim().length > 0) {
    segments.push(current.trim());
  }

  // Also extract command substitutions $(...) and `...`
  const expanded: string[] = [];
  for (const seg of segments) {
    expanded.push(seg);
    const subMatches = seg.matchAll(/\$\(([^)]+)\)|`([^`]+)`/g);
    for (const match of subMatches) {
      const inner = match[1] ?? match[2];
      if (inner && inner.trim().length > 0) {
        expanded.push(...splitShellSegments(inner));
      }
    }
  }

  return expanded;
}

function tokenizeSimple(segment: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i]!;
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && !inSingle) {
      escaped = true;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && /\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

function isRmRecursiveForce(segment: string): boolean {
  const tokens = tokenizeSimple(segment);
  let idx = 0;
  while (
    idx < tokens.length &&
    (tokens[idx] === "sudo" ||
      tokens[idx] === "env" ||
      tokens[idx] === "command" ||
      (tokens[idx]?.includes("=") ?? false))
  ) {
    idx += 1;
  }

  const bin = tokens[idx];
  if (!bin || (bin !== "rm" && !bin.endsWith("/rm"))) {
    return false;
  }

  let hasRecursive = false;
  let hasForce = false;

  for (let i = idx + 1; i < tokens.length; i += 1) {
    const tok = tokens[i]!;
    if (tok === "--") {
      break;
    }
    if (tok === "--recursive") {
      hasRecursive = true;
    } else if (tok === "--force") {
      hasForce = true;
    } else if (tok.startsWith("-") && !tok.startsWith("--") && tok.length > 1) {
      const flags = tok.slice(1);
      if (flags.includes("r") || flags.includes("R")) {
        hasRecursive = true;
      }
      if (flags.includes("f")) {
        hasForce = true;
      }
    }
  }

  return hasRecursive && hasForce;
}

function isMutatingExternalHttp(segment: string): boolean {
  const tokens = tokenizeSimple(segment);
  let idx = 0;
  while (
    idx < tokens.length &&
    (tokens[idx] === "sudo" || tokens[idx] === "env" || tokens[idx] === "command")
  ) {
    idx += 1;
  }
  const bin = tokens[idx];
  if (!bin || (bin !== "curl" && bin !== "wget" && !bin.endsWith("/curl") && !bin.endsWith("/wget"))) {
    return false;
  }

  let isMutatingMethod = false;
  const urls: string[] = [];

  for (let i = idx + 1; i < tokens.length; i += 1) {
    const tok = tokens[i]!;
    const upper = tok.toUpperCase();
    if (
      tok === "-d" ||
      tok === "--data" ||
      tok === "--data-raw" ||
      tok === "--data-binary" ||
      tok === "--data-urlencode" ||
      tok === "-F" ||
      tok === "--form" ||
      tok === "--post-data" ||
      tok === "--post-file"
    ) {
      isMutatingMethod = true;
    } else if (tok === "-X" || tok === "--request") {
      const method = (tokens[i + 1] ?? "").toUpperCase();
      if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        isMutatingMethod = true;
      }
      i += 1;
    } else if (/^-X(?:POST|PUT|PATCH|DELETE)$/i.test(upper) || /^--request=(?:POST|PUT|PATCH|DELETE)$/i.test(upper)) {
      isMutatingMethod = true;
    } else if (/^https?:\/\//i.test(tok)) {
      urls.push(tok);
    }
  }

  if (!isMutatingMethod) {
    return false;
  }

  if (urls.length === 0) {
    return true;
  }

  return urls.some((u) => {
    try {
      const parsed = new URL(u);
      const host = parsed.hostname.toLowerCase();
      return (
        host !== "localhost" &&
        host !== "127.0.0.1" &&
        host !== "::1" &&
        host !== "[::1]" &&
        host !== "0.0.0.0"
      );
    } catch {
      return true;
    }
  });
}

function extractCommandTargetPaths(segment: string): string[] {
  const paths: string[] = [];

  // Output redirection > file or >> file (ignore fd redirects like 2>&1)
  for (const match of segment.matchAll(/(?:^|[^0-9])>>?\s*["']?([^"'\s;|&<>]+)/g)) {
    const target = match[1];
    if (target && !target.startsWith("&") && target !== "/dev/null") {
      paths.push(target);
    }
  }

  const tokens = tokenizeSimple(segment);
  let idx = 0;
  while (
    idx < tokens.length &&
    (tokens[idx] === "sudo" || tokens[idx] === "env" || tokens[idx] === "command")
  ) {
    idx += 1;
  }

  const bin = tokens[idx];
  if (!bin) {
    return paths;
  }

  const base = path.basename(bin);
  if (["tee", "touch", "rm", "cp", "mv", "truncate", "chmod", "chown"].includes(base)) {
    for (let i = idx + 1; i < tokens.length; i += 1) {
      const tok = tokens[i]!;
      if (!tok.startsWith("-")) {
        paths.push(tok);
      }
    }
  } else if (base === "sed") {
    const hasInPlace = tokens.slice(idx + 1).some((t) => t === "-i" || t.startsWith("-i") || t === "--in-place");
    if (hasInPlace) {
      const last = tokens[tokens.length - 1];
      if (last && !last.startsWith("-")) {
        paths.push(last);
      }
    }
  }

  return paths;
}

export function normalizePosixPath(inputPath: string): string {
  const replaced = inputPath.replaceAll("\\", "/").trim();
  const normalized = path.posix.normalize(replaced);
  if (normalized.startsWith("./")) {
    return normalized.slice(2);
  }
  return normalized;
}

export function validateFilePath(
  filePath: string,
  operation: FileOperation = "write",
  projectRoot?: string,
  config?: CompanyOsConfig,
): SafetyDecision {
  const trimmed = filePath.trim();
  if (trimmed.length === 0) {
    return {
      action: "allow",
      category: "safe_local",
      ruleId: "EMPTY_PATH",
      reason: "Empty file path ignored.",
    };
  }

  const normalized = normalizePosixPath(trimmed);

  // Path traversal check
  if (projectRoot) {
    const absRoot = path.resolve(projectRoot);
    const absTarget = path.resolve(absRoot, trimmed);
    const rel = path.relative(absRoot, absTarget);
    const escapesRoot =
      rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);
    if (escapesRoot) {
      return {
        action: "block",
        category: "destructive_or_external",
        ruleId: "BLOCK_PATH_TRAVERSAL",
        reason: `Path "${filePath}" escapes the project root (${absRoot}) and is hard-blocked.`,
        matchedPattern: filePath,
        remediation: "Keep all file reads/writes inside the project workspace.",
      };
    }
  } else {
    if (
      normalized === ".." ||
      normalized.startsWith("../") ||
      /^\/(?:etc|root|var|usr|bin|sbin|boot|sys|proc)(?:\/|$)/i.test(normalized)
    ) {
      return {
        action: "block",
        category: "destructive_or_external",
        ruleId: "BLOCK_PATH_TRAVERSAL",
        reason: `Path "${filePath}" traverses outside the project or targets a system directory.`,
        matchedPattern: filePath,
        remediation: "Use relative paths within the project repository.",
      };
    }
  }

  const blockSensitive = config?.safety.blockSensitivePaths ?? true;
  if (blockSensitive && operation !== "read") {
    const base = path.posix.basename(normalized);
    const isException = SENSITIVE_BASENAME_EXCEPTIONS.some((rx) => rx.test(base));
    if (!isException) {
      for (const rule of SENSITIVE_PATH_PATTERNS) {
        if (rule.pattern.test(normalized) || rule.pattern.test(base)) {
          return {
            action: "block",
            category: "destructive_or_external",
            ruleId: rule.id,
            reason: `Modifying ${rule.label} ("${filePath}") is hard-blocked by safety guardrails.`,
            matchedPattern: rule.pattern.source,
            remediation:
              "Edit templates like .env.example instead, or update real secrets manually outside the AI agent.",
          };
        }
      }
    }
  }

  // Custom blocked patterns from config
  if (config?.safety.customBlockedPatterns.length) {
    for (const rawPattern of config.safety.customBlockedPatterns) {
      try {
        const rx = new RegExp(rawPattern, "i");
        if (rx.test(normalized)) {
          return {
            action: "block",
            category: "destructive_or_external",
            ruleId: "BLOCK_CUSTOM_PATH_PATTERN",
            reason: `Path "${filePath}" matched custom safety policy pattern "${rawPattern}".`,
            matchedPattern: rawPattern,
            remediation: "Update the file manually or adjust customBlockedPatterns in .company-os/config.json.",
          };
        }
      } catch {
        // Ignore invalid user regexes safely
      }
    }
  }

  const highRisk = detectHighRiskPaths([normalized], config?.safety.highRiskPaths);
  if (highRisk.length > 0 && operation !== "read") {
    const cats = highRisk[0]!.categories.join(", ");
    return {
      action: "require_approval",
      category: "high_impact_local",
      ruleId: "APPROVAL_HIGH_RISK_PATH",
      reason: `Modifying high-risk path "${filePath}" (${cats}) requires explicit user approval.`,
      matchedPattern: cats,
      remediation: "Present diff and get explicit user approval before finalizing.",
    };
  }

  return {
    action: "allow",
    category: "safe_local",
    ruleId: "ALLOW_SAFE_PATH",
    reason: "Path is within workspace scope and not restricted.",
  };
}

export function validateCommand(
  command: string,
  config?: CompanyOsConfig,
): SafetyDecision {
  const trimmed = command.trim();
  if (trimmed.length === 0) {
    return {
      action: "allow",
      category: "safe_local",
      ruleId: "EMPTY_COMMAND",
      reason: "Empty command.",
    };
  }

  const segments = splitShellSegments(trimmed);
  const candidates = [trimmed, ...segments];

  // 1. Check hard-blocked rules across full command and every segment
  for (const candidate of candidates) {
    for (const rule of BLOCKED_COMMAND_RULES) {
      if (rule.pattern.test(candidate)) {
        return {
          action: "block",
          category: "destructive_or_external",
          ruleId: rule.id,
          reason: rule.reason,
          matchedPattern: rule.pattern.source,
          remediation: rule.remediation,
        };
      }
    }
  }

  for (const seg of segments) {
    if (isRmRecursiveForce(seg)) {
      return {
        action: "block",
        category: "destructive_or_external",
        ruleId: "BLOCK_RM_RF",
        reason: "Recursive forced deletion (`rm -rf`) is hard-blocked in all modes.",
        matchedPattern: "rm -rf",
        remediation:
          "Remove specific non-critical files individually or run `rm -rf` manually after verification.",
      };
    }

    if (isMutatingExternalHttp(seg)) {
      return {
        action: "block",
        category: "destructive_or_external",
        ruleId: "BLOCK_EXTERNAL_HTTP_MUTATION",
        reason:
          "Mutating HTTP requests (POST/PUT/PATCH/DELETE) to non-localhost URLs are hard-blocked.",
        matchedPattern: seg,
        remediation:
          "Print the curl/HTTP command for the user to verify and run manually.",
      };
    }

    // Direct DB CLI writes or piped SQL execution
    if (DB_CLI_REGEX.test(seg)) {
      const hasWriteVerb = DB_CLI_WRITE_VERBS_REGEX.test(seg) || DB_CLI_WRITE_VERBS_REGEX.test(trimmed);
      const hasFileExec = /(?:^|\s)(?:-f\s*\S+|--file(?:=|\s+)\S+|<\s*\S+\.sql\b)/i.test(seg);
      const pipedToDb = /\|\s*(?:sudo\s+|env\s+)?(?:psql|mysql|mariadb|mongosh|mongo|sqlite3)\b/i.test(trimmed);
      if (hasWriteVerb || hasFileExec || pipedToDb) {
        return {
          action: "block",
          category: "destructive_or_external",
          ruleId: "BLOCK_DB_CLI_WRITE",
          reason:
            "Executing write statements or SQL scripts directly through a database CLI (psql/mysql/mongosh/sqlite3) is hard-blocked.",
          matchedPattern: seg,
          remediation:
            "Save SQL into a reviewed migration file and output the manual CLI command for the user.",
        };
      }
    }

    // Check file paths targeted by redirects or destructive file utilities
    const targetedPaths = extractCommandTargetPaths(seg);
    for (const target of targetedPaths) {
      const pathDecision = validateFilePath(target, "write", undefined, config);
      if (pathDecision.action === "block") {
        return {
          ...pathDecision,
          ruleId: `BLOCK_CMD_SENSITIVE_PATH:${pathDecision.ruleId}`,
          reason: `Shell command targets restricted path "${target}": ${pathDecision.reason}`,
        };
      }
    }
  }

  // Custom user blocked patterns
  if (config?.safety.customBlockedPatterns.length) {
    for (const rawPattern of config.safety.customBlockedPatterns) {
      try {
        const rx = new RegExp(rawPattern, "i");
        if (rx.test(trimmed)) {
          return {
            action: "block",
            category: "destructive_or_external",
            ruleId: "BLOCK_CUSTOM_CMD_PATTERN",
            reason: `Command matched custom blocked pattern "${rawPattern}".`,
            matchedPattern: rawPattern,
            remediation: "Review and run manually if intended.",
          };
        }
      } catch {
        // Ignore malformed user regex
      }
    }
  }

  // 2. Check high-impact local actions (require explicit user approval)
  for (const candidate of candidates) {
    for (const rule of HIGH_IMPACT_COMMAND_RULES) {
      if (rule.pattern.test(candidate)) {
        return {
          action: "require_approval",
          category: "high_impact_local",
          ruleId: rule.id,
          reason: rule.reason,
          matchedPattern: rule.pattern.source,
          remediation: rule.remediation,
        };
      }
    }
  }

  return {
    action: "allow",
    category: "safe_local",
    ruleId: "ALLOW_SAFE_COMMAND",
    reason: "Command is permitted as safe local work.",
  };
}

const HIGH_RISK_MATCHERS: Array<{ category: HighRiskCategory; pattern: RegExp }> = [
  {
    category: "db_migration",
    pattern:
      /(?:^|\/)(?:migrations?|drizzle)(?:\/|$)|(?:^|\/)prisma\/schema\.prisma$|\.sql$/i,
  },
  {
    category: "auth",
    pattern:
      /(?:^|\/)(?:auth|oauth|jwt|rbac|sessions?|sso|login)(?:\/|\.|-|_|$)/i,
  },
  {
    category: "billing",
    pattern:
      /(?:^|\/)(?:billing|stripe|payments?|subscriptions?|checkout|webhooks?)(?:\/|\.|-|_|$)/i,
  },
  {
    category: "secrets",
    pattern:
      /(?:^|\/)\.env|(?:^|\/)(?:secrets?|vault|kms)(?:\/|\.|-|_|$)/i,
  },
  {
    category: "infra",
    pattern:
      /(?:^|\/)(?:terraform|k8s|kubernetes|helm)(?:\/|$)|\.tf$|(?:^|\/)Dockerfile(?:\.|$)|(?:^|\/)docker-compose|(?:^|\/)\.github\/workflows(?:\/|$)/i,
  },
];

export function detectHighRiskPaths(
  files: string[],
  customHighRisk: string[] = [],
): HighRiskMatch[] {
  const matches: HighRiskMatch[] = [];

  for (const file of files) {
    const normalized = normalizePosixPath(file);
    const base = path.posix.basename(normalized);
    const isSafeEnvTemplate = SENSITIVE_BASENAME_EXCEPTIONS.some((rx) =>
      rx.test(base),
    );
    const categories = new Set<HighRiskCategory>();

    for (const matcher of HIGH_RISK_MATCHERS) {
      if (matcher.category === "secrets" && isSafeEnvTemplate) {
        continue;
      }
      if (matcher.pattern.test(normalized)) {
        categories.add(matcher.category);
      }
    }

    for (const custom of customHighRisk) {
      const trimmed = custom.trim();
      if (!trimmed) {
        continue;
      }
      if (normalized.includes(trimmed)) {
        categories.add("custom");
      }
    }

    if (categories.size > 0) {
      matches.push({ file: normalized, categories: [...categories] });
    }
  }

  return matches;
}

export function evaluateToolPayload(
  payload: unknown,
  projectRoot?: string,
  config?: CompanyOsConfig,
): SafetyDecision {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      action: "block",
      category: "destructive_or_external",
      ruleId: "BLOCK_INVALID_PAYLOAD",
      reason: "Invalid PreToolUse payload object.",
    };
  }

  const record = payload as Record<string, unknown>;
  const toolNameRaw =
    typeof record.tool_name === "string"
      ? record.tool_name
      : typeof record.toolName === "string"
        ? record.toolName
        : "";
  const toolName = toolNameRaw.trim().toLowerCase();

  const rawInput =
    record.tool_input && typeof record.tool_input === "object"
      ? (record.tool_input as Record<string, unknown>)
      : record.input && typeof record.input === "object"
        ? (record.input as Record<string, unknown>)
        : record;

  // Shell / Bash tool invocation
  const cmd =
    typeof rawInput.command === "string"
      ? rawInput.command
      : typeof rawInput.CommandLine === "string"
        ? rawInput.CommandLine
        : typeof rawInput.cmd === "string"
          ? rawInput.cmd
          : undefined;

  if (
    cmd !== undefined &&
    (toolName === "" ||
      toolName.includes("bash") ||
      toolName.includes("command") ||
      toolName.includes("shell") ||
      toolName.includes("terminal") ||
      toolName.includes("exec"))
  ) {
    return validateCommand(cmd, config);
  }

  // File write / edit tool invocation
  const filePath =
    typeof rawInput.file_path === "string"
      ? rawInput.file_path
      : typeof rawInput.path === "string"
        ? rawInput.path
        : typeof rawInput.TargetFile === "string"
          ? rawInput.TargetFile
          : typeof rawInput.filePath === "string"
            ? rawInput.filePath
            : undefined;

  if (filePath !== undefined) {
    const isRead = toolName === "read" || toolName === "view_file" || toolName.includes("read");
    const op: FileOperation = isRead ? "read" : "write";
    return validateFilePath(filePath, op, projectRoot, config);
  }

  // Fallback if command exists even with unusual toolName
  if (cmd !== undefined) {
    return validateCommand(cmd, config);
  }

  return {
    action: "allow",
    category: "safe_local",
    ruleId: "ALLOW_UNRECOGNIZED_SAFE",
    reason: "Tool payload contains no restricted command or file target.",
  };
}
