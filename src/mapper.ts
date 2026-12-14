import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { type CompanyOsConfig, getCompanyOsDir } from "./config.js";

const DEFAULT_IGNORE_DIRS = new Set([
  ".git",
  ".company-os",
  ".claude",
  ".claude-plugin",
  ".agents",
  ".cursor",
  ".github",
  "node_modules",
  "dist",
  "build",
  "out",
  ".next",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  "vendor",
  ".turbo",
  ".cache",
]);

const CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".rb",
  ".php",
  ".cs",
  ".swift",
  ".sql",
  ".prisma",
  ".graphql",
  ".gql",
  ".sh",
  ".css",
  ".scss",
]);

const MAX_FILE_SIZE_BYTES = 512 * 1024;

export interface FileEntrySummary {
  relPath: string;
  feature: string;
  subFeature: string;
  lines: number;
  summary: string;
  exports: string[];
}

export interface FeatureSummary {
  name: string;
  fileCount: number;
  totalLines: number;
  keySymbols: string[];
  subFeatures: string[];
}

export interface MapMeta {
  version: number;
  lastSyncedCommit: string;
  updatedAt: string;
  fileToFeature: Record<string, string>;
  features: Record<string, FeatureSummary>;
}

export interface MapResult {
  mode: "full" | "incremental";
  knowledgeDir: string;
  indexPath: string;
  lastSyncedCommit: string;
  totalFiles: number;
  totalFeatures: number;
  updatedFeatures: string[];
  deletedFeatures: string[];
  skippedFeatures: string[];
  estimatedIndexTokens: number;
}

function getKnowledgeDir(projectRoot: string): string {
  return path.join(getCompanyOsDir(projectRoot), "knowledge");
}

function toKebabCase(value: string): string {
  const cleaned = value
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!cleaned) {
    return "core";
  }
  if (cleaned === "index") {
    return "index-module";
  }
  return cleaned;
}

function resolveFeatureSlug(relPosixPath: string): string {
  const parts = relPosixPath.split("/").filter(Boolean);
  if (parts.length <= 1) {
    return "root";
  }

  const first = parts[0]!;
  const lowerFirst = first.toLowerCase();

  if (
    lowerFirst === "tests" ||
    lowerFirst === "test" ||
    lowerFirst === "__tests__"
  ) {
    return "tests";
  }

  const groupRoots = new Set([
    "src",
    "app",
    "lib",
    "packages",
    "services",
    "modules",
    "server",
    "client",
    "api",
    "components",
  ]);

  if (groupRoots.has(lowerFirst)) {
    if (parts.length === 2) {
      return "core";
    }
    return toKebabCase(parts[1]!);
  }

  return toKebabCase(first);
}

function resolveSubFeature(relPosixPath: string): string {
  const base = path.posix.basename(relPosixPath);
  const ext = path.posix.extname(base);
  const stem = base.slice(0, base.length - ext.length);
  if (stem.toLowerCase() === "index" && relPosixPath.includes("/")) {
    const parent = path.posix.basename(path.posix.dirname(relPosixPath));
    return toKebabCase(parent);
  }
  return toKebabCase(stem);
}

function isSupportedCodeFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (lower.includes(".min.")) {
    return false;
  }
  const ext = path.posix.extname(lower);
  return CODE_EXTENSIONS.has(ext);
}

function collectCodeFiles(
  projectRoot: string,
  ignoreDirs: Set<string>,
): string[] {
  const results: string[] = [];

  function walk(absDir: string, relPrefix: string): void {
    let entries;
    try {
      entries = readdirSync(absDir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (entry.isSymbolicLink()) {
        continue;
      }

      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      const absPath = path.join(absDir, entry.name);

      if (entry.isDirectory()) {
        if (ignoreDirs.has(entry.name)) {
          continue;
        }
        walk(absPath, relPath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      if (!isSupportedCodeFile(entry.name)) {
        continue;
      }

      try {
        const stat = statSync(absPath);
        if (stat.size <= MAX_FILE_SIZE_BYTES) {
          results.push(relPath);
        }
      } catch {
        // Ignore transient unreadable files
      }
    }
  }

  walk(projectRoot, "");
  return results;
}

function cleanCommentText(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s*\/\*\*?/, "")
        .replace(/\*\/\s*$/, "")
        .replace(/^\s*\*\s?/, "")
        .replace(/^\s*(?:\/\/|#|--)\s?/, "")
        .replace(/^\s*(?:"""|''')|(?:\s*(?:"""|'''))\s*$/g, "")
        .trim(),
    )
    .filter(
      (line) =>
        line.length > 0 &&
        !line.startsWith("@") &&
        !/^(?:eslint|prettier|ts-|@ts-|pragma|coding:|-\*-)/i.test(line),
    );

  const joined = lines.join(" ").replace(/\s+/g, " ").trim();
  if (!joined) {
    return "";
  }
  if (joined.length > 140) {
    return `${joined.slice(0, 137)}...`;
  }
  return joined;
}

function extractTopSummary(content: string, fallbackName: string): string {
  const lines = content.split(/\r?\n/);
  let idx = 0;

  // Skip shebang and blank lines
  if (lines[0]?.startsWith("#!")) {
    idx = 1;
  }
  while (idx < lines.length && lines[idx]!.trim() === "") {
    idx += 1;
  }

  // Skip "use strict" / "use client" / "use server"
  if (
    idx < lines.length &&
    /^['"]use\s+(?:strict|client|server)['"];?\s*$/.test(lines[idx]!.trim())
  ) {
    idx += 1;
    while (idx < lines.length && lines[idx]!.trim() === "") {
      idx += 1;
    }
  }

  const headSlice = lines.slice(idx, idx + 25).join("\n");

  // JSDoc / block comment /* ... */
  const blockMatch = headSlice.match(/^\/\*\*?([\s\S]*?)\*\//);
  if (blockMatch && blockMatch[1]) {
    const cleaned = cleanCommentText(blockMatch[1]);
    if (cleaned) {
      return cleaned;
    }
  }

  // Python triple-quoted module docstring
  const pyMatch = headSlice.match(/^(?:"""([\s\S]*?)"""|'''([\s\S]*?)''')/);
  if (pyMatch) {
    const body = pyMatch[1] ?? pyMatch[2] ?? "";
    const cleaned = cleanCommentText(body);
    if (cleaned) {
      return cleaned;
    }
  }

  // Leading consecutive //, #, or -- comment lines
  const singleLineComments: string[] = [];
  for (let i = idx; i < Math.min(lines.length, idx + 8); i += 1) {
    const trimmed = lines[i]!.trim();
    if (/^(?:\/\/|#|--)\s*\S/.test(trimmed)) {
      singleLineComments.push(trimmed);
    } else if (singleLineComments.length > 0 || trimmed.length > 0) {
      break;
    }
  }

  if (singleLineComments.length > 0) {
    const cleaned = cleanCommentText(singleLineComments.join("\n"));
    if (cleaned) {
      return cleaned;
    }
  }

  return `Implements ${fallbackName} module.`;
}

function extractExportedSymbols(content: string, ext: string): string[] {
  const symbols = new Set<string>();
  const add = (name: string | undefined) => {
    if (name && /^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      symbols.add(name);
    }
  };

  if ([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"].includes(ext)) {
    const patterns = [
      /^\s*export\s+(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
      /^\s*export\s+(?:abstract\s+)?class\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
      /^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
      /^\s*export\s+(?:interface|type|enum)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
      /^\s*export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm,
      /^\s*module\.exports\.([A-Za-z_$][A-Za-z0-9_$]*)\s*=/gm,
    ];
    for (const rx of patterns) {
      for (const m of content.matchAll(rx)) {
        add(m[1]);
      }
    }
    for (const m of content.matchAll(/^\s*export\s*\{([^}]+)\}/gm)) {
      const inner = m[1] ?? "";
      for (const part of inner.split(",")) {
        const cleaned = part
          .trim()
          .replace(/^type\s+/, "")
          .split(/\s+as\s+/)[0]
          ?.trim();
        add(cleaned);
      }
    }
  } else if (ext === ".py") {
    for (const m of content.matchAll(/^(?:async\s+)?def\s+([A-Za-z][A-Za-z0-9_]*)/gm)) {
      add(m[1]);
    }
    for (const m of content.matchAll(/^class\s+([A-Za-z][A-Za-z0-9_]*)/gm)) {
      add(m[1]);
    }
  } else if (ext === ".go") {
    for (const m of content.matchAll(
      /^func\s+(?:\([^)]+\)\s*)?([A-Z][A-Za-z0-9_]*)/gm,
    )) {
      add(m[1]);
    }
    for (const m of content.matchAll(/^type\s+([A-Z][A-Za-z0-9_]*)/gm)) {
      add(m[1]);
    }
  } else if (ext === ".rs") {
    for (const m of content.matchAll(
      /^\s*pub(?:\([^)]+\))?\s+(?:async\s+)?(?:fn|struct|enum|trait|type|const)\s+([A-Za-z_][A-Za-z0-9_]*)/gm,
    )) {
      add(m[1]);
    }
  } else if (ext === ".prisma") {
    for (const m of content.matchAll(/^\s*(?:model|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/gm)) {
      add(m[1]);
    }
  } else if (ext === ".sql") {
    for (const m of content.matchAll(
      /CREATE\s+(?:TABLE|VIEW|FUNCTION|TYPE)\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:[a-zA-Z0-9_"]+\.)?([a-zA-Z0-9_"]+)/gi,
    )) {
      add(m[1]?.replaceAll('"', ""));
    }
  } else if ([".java", ".kt", ".cs", ".swift", ".php"].includes(ext)) {
    for (const m of content.matchAll(
      /\bpublic\s+(?:static\s+|final\s+|abstract\s+|async\s+)*(?:class|interface|enum|struct|record|func|fn)\s+([A-Za-z_][A-Za-z0-9_]*)/gm,
    )) {
      add(m[1]);
    }
  } else if (ext === ".rb") {
    for (const m of content.matchAll(/^\s*(?:class|module|def)\s+([A-Za-z_][A-Za-z0-9_]*)/gm)) {
      add(m[1]);
    }
  }

  return [...symbols].slice(0, 8);
}

function analyzeFile(projectRoot: string, relPosixPath: string): FileEntrySummary | null {
  const absPath = path.join(projectRoot, ...relPosixPath.split("/"));
  let content: string;
  try {
    content = readFileSync(absPath, "utf8");
  } catch {
    return null;
  }

  const lineCount = content.length === 0 ? 0 : content.split(/\r?\n/).length;
  const feature = resolveFeatureSlug(relPosixPath);
  const subFeature = resolveSubFeature(relPosixPath);
  const ext = path.posix.extname(relPosixPath).toLowerCase();
  const summary = extractTopSummary(content, subFeature);
  const exportsList = extractExportedSymbols(content, ext);

  return {
    relPath: relPosixPath,
    feature,
    subFeature,
    lines: lineCount,
    summary,
    exports: exportsList,
  };
}

function runGit(
  projectRoot: string,
  args: string[],
  preserveLeadingWhitespace = false,
): string | null {
  try {
    const out = execFileSync("git", args, {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return preserveLeadingWhitespace ? out.replace(/[\r\n]+$/, "") : out.trim();
  } catch {
    return null;
  }
}

function resolveCurrentCommit(projectRoot: string): string {
  const sha = runGit(projectRoot, ["rev-parse", "--short", "HEAD"]);
  return sha && sha.length > 0 ? sha : "uncommitted";
}

function isCommitReachable(projectRoot: string, commit: string): boolean {
  if (!commit || commit === "uncommitted") {
    return false;
  }
  const out = runGit(projectRoot, ["cat-file", "-t", commit]);
  return out === "commit";
}

function parseGitDiffAndStatusPaths(
  projectRoot: string,
  prevCommit: string,
): string[] | null {
  if (!isCommitReachable(projectRoot, prevCommit)) {
    return null;
  }

  const changed = new Set<string>();

  const diffOut = runGit(projectRoot, [
    "diff",
    "--name-status",
    `${prevCommit}..HEAD`,
  ]);
  if (diffOut === null) {
    return null;
  }

  for (const line of diffOut.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    const cols = trimmed.split(/\t+/);
    // R100 old new -> both old and new affect features
    for (let i = 1; i < cols.length; i += 1) {
      const p = cols[i]!.trim().replaceAll("\\", "/");
      if (p) {
        changed.add(p);
      }
    }
  }

  const statusOut = runGit(projectRoot, ["status", "--porcelain", "-uall"], true);
  if (statusOut !== null) {
    for (const line of statusOut.split(/\r?\n/)) {
      if (line.length < 4) {
        continue;
      }
      const rest = line.slice(3).trim();
      if (!rest) {
        continue;
      }
      if (rest.includes(" -> ")) {
        const [fromPath, toPath] = rest.split(" -> ");
        if (fromPath) changed.add(fromPath.trim().replaceAll("\\", "/"));
        if (toPath) changed.add(toPath.trim().replaceAll("\\", "/"));
      } else {
        changed.add(rest.replaceAll("\\", "/"));
      }
    }
  }

  return [...changed];
}

function renderFeatureMarkdown(
  featureName: string,
  entries: FileEntrySummary[],
  commitSha: string,
): { markdown: string; summary: FeatureSummary } {
  const sortedEntries = [...entries].sort((a, b) =>
    a.relPath.localeCompare(b.relPath),
  );
  const subFeatureMap = new Map<string, FileEntrySummary[]>();
  const allSymbols: string[] = [];
  const seenSymbols = new Set<string>();
  let totalLines = 0;

  for (const entry of sortedEntries) {
    totalLines += entry.lines;
    const list = subFeatureMap.get(entry.subFeature) ?? [];
    list.push(entry);
    subFeatureMap.set(entry.subFeature, list);
    for (const sym of entry.exports) {
      if (!seenSymbols.has(sym)) {
        seenSymbols.add(sym);
        allSymbols.push(sym);
      }
    }
  }

  const subFeatures = [...subFeatureMap.keys()];
  const keySymbols = allSymbols.slice(0, 6);
  const symbolsPhrase =
    keySymbols.length > 0 ? `; key symbols: ${keySymbols.join(", ")}` : "";
  const description = `Covers ${featureName} (${sortedEntries.length} file${sortedEntries.length === 1 ? "" : "s"}${symbolsPhrase}).`;

  const lines: string[] = [
    "---",
    `name: ${featureName}`,
    `description: ${description}`,
    "features:",
    ...subFeatures.map((sf) => `  - ${sf}`),
    `last_synced_commit: ${commitSha}`,
    "---",
    "",
    "## Feature Details",
  ];

  for (const sf of subFeatures) {
    const sfEntries = subFeatureMap.get(sf) ?? [];
    const primarySummary = sfEntries[0]?.summary ?? `Implements ${sf}.`;
    lines.push(`- **${sf}**: ${primarySummary}`);
  }

  lines.push("", "## Covered Files");
  for (const entry of sortedEntries) {
    const exportsSuffix =
      entry.exports.length > 0
        ? ` Exports: ${entry.exports.map((e) => `\`${e}\``).join(", ")}.`
        : "";
    lines.push(
      `- \`${entry.relPath}\` (${entry.lines} lines) — ${entry.summary}${exportsSuffix}`,
    );
  }
  lines.push("");

  return {
    markdown: lines.join("\n"),
    summary: {
      name: featureName,
      fileCount: sortedEntries.length,
      totalLines,
      keySymbols,
      subFeatures,
    },
  };
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function renderIndexMarkdown(
  commitSha: string,
  summaries: FeatureSummary[],
  totalFiles: number,
): { markdown: string; estimatedTokens: number } {
  const sorted = [...summaries].sort((a, b) => a.name.localeCompare(b.name));

  const buildTable = (maxSymbolsPerRow: number): string => {
    const header = [
      "# Company OS Codebase Knowledge Index",
      "",
      `last_synced_commit: ${commitSha} | features: ${sorted.length} | files: ${totalFiles}`,
      "",
      "Read this index first (~300-500 tokens), then open only the 1-2 `.company-os/knowledge/<feature>.md` files relevant to the current task.",
      "",
      "| Feature | Files | Key Symbols | Map |",
      "| --- | ---: | --- | --- |",
    ];

    const rows = sorted.map((item) => {
      const symbols =
        maxSymbolsPerRow > 0 && item.keySymbols.length > 0
          ? item.keySymbols.slice(0, maxSymbolsPerRow).join(", ")
          : "-";
      return `| ${item.name} | ${item.fileCount} | ${symbols} | \`${item.name}.md\` |`;
    });

    return `${[...header, ...rows].join("\n")}\n`;
  };

  let markdown = buildTable(3);
  if (estimateTokens(markdown) > 480) {
    markdown = buildTable(1);
  }
  if (estimateTokens(markdown) > 480) {
    markdown = buildTable(0);
  }

  return {
    markdown,
    estimatedTokens: estimateTokens(markdown),
  };
}

export function mapRepository(
  projectRoot: string,
  options: { incremental?: boolean; config?: CompanyOsConfig } = {},
): MapResult {
  const knowledgeDir = getKnowledgeDir(projectRoot);
  const metaPath = path.join(knowledgeDir, ".meta.json");
  const indexPath = path.join(knowledgeDir, "INDEX.md");
  mkdirSync(knowledgeDir, { recursive: true });

  const ignoreDirs = new Set(DEFAULT_IGNORE_DIRS);
  if (options.config?.mapper.ignoreDirs) {
    for (const dir of options.config.mapper.ignoreDirs) {
      ignoreDirs.add(dir);
    }
  }

  const currentCommit = resolveCurrentCommit(projectRoot);
  const allCodeFiles = collectCodeFiles(projectRoot, ignoreDirs);

  // Build current file -> feature map
  const currentFeatureToFiles = new Map<string, string[]>();
  const currentFileToFeature: Record<string, string> = {};
  for (const relPath of allCodeFiles) {
    const feature = resolveFeatureSlug(relPath);
    currentFileToFeature[relPath] = feature;
    const list = currentFeatureToFiles.get(feature) ?? [];
    list.push(relPath);
    currentFeatureToFiles.set(feature, list);
  }

  let prevMeta: MapMeta | null = null;
  if (options.incremental && existsSync(metaPath)) {
    try {
      prevMeta = JSON.parse(readFileSync(metaPath, "utf8")) as MapMeta;
    } catch {
      prevMeta = null;
    }
  }

  let mode: "full" | "incremental" = "full";
  let affectedFeatures: Set<string> | null = null;

  if (options.incremental && prevMeta) {
    const changedPaths = parseGitDiffAndStatusPaths(
      projectRoot,
      prevMeta.lastSyncedCommit,
    );
    if (changedPaths !== null) {
      mode = "incremental";
      affectedFeatures = new Set<string>();
      for (const changed of changedPaths) {
        const prevFeat = prevMeta.fileToFeature[changed];
        if (prevFeat) {
          affectedFeatures.add(prevFeat);
        }
        const currFeat = currentFileToFeature[changed];
        if (currFeat) {
          affectedFeatures.add(currFeat);
        } else if (isSupportedCodeFile(path.posix.basename(changed))) {
          affectedFeatures.add(resolveFeatureSlug(changed));
        }
      }
    }
  }

  const updatedFeatures: string[] = [];
  const deletedFeatures: string[] = [];
  const skippedFeatures: string[] = [];
  const featureSummaries: FeatureSummary[] = [];

  // Delete obsolete feature .md files
  const existingMdFiles = readdirSync(knowledgeDir).filter(
    (name) => name.endsWith(".md") && name !== "INDEX.md",
  );
  for (const fileName of existingMdFiles) {
    const featureName = fileName.slice(0, -3);
    if (!currentFeatureToFiles.has(featureName)) {
      rmSync(path.join(knowledgeDir, fileName), { force: true });
      deletedFeatures.push(featureName);
    }
  }

  // Write affected (or all) feature maps
  for (const [featureName, files] of [...currentFeatureToFiles.entries()].sort(
    (a, b) => a[0].localeCompare(b[0]),
  )) {
    const featureMdPath = path.join(knowledgeDir, `${featureName}.md`);
    const cachedSummary = prevMeta?.features[featureName];
    const shouldSkip =
      mode === "incremental" &&
      affectedFeatures !== null &&
      !affectedFeatures.has(featureName) &&
      cachedSummary !== undefined &&
      existsSync(featureMdPath);

    if (shouldSkip) {
      skippedFeatures.push(featureName);
      featureSummaries.push(cachedSummary);
      continue;
    }

    const analyzed: FileEntrySummary[] = [];
    for (const relPath of files) {
      const entry = analyzeFile(projectRoot, relPath);
      if (entry) {
        analyzed.push(entry);
      }
    }

    const rendered = renderFeatureMarkdown(
      featureName,
      analyzed,
      currentCommit,
    );
    writeFileSync(featureMdPath, rendered.markdown, "utf8");
    updatedFeatures.push(featureName);
    featureSummaries.push(rendered.summary);
  }

  const indexRendered = renderIndexMarkdown(
    currentCommit,
    featureSummaries,
    allCodeFiles.length,
  );
  writeFileSync(indexPath, indexRendered.markdown, "utf8");

  const nextFeaturesRecord: Record<string, FeatureSummary> = {};
  for (const summary of featureSummaries) {
    nextFeaturesRecord[summary.name] = summary;
  }

  const nextMeta: MapMeta = {
    version: 1,
    lastSyncedCommit: currentCommit,
    updatedAt: new Date().toISOString(),
    fileToFeature: currentFileToFeature,
    features: nextFeaturesRecord,
  };
  writeFileSync(metaPath, `${JSON.stringify(nextMeta, null, 2)}\n`, "utf8");

  return {
    mode,
    knowledgeDir,
    indexPath,
    lastSyncedCommit: currentCommit,
    totalFiles: allCodeFiles.length,
    totalFeatures: featureSummaries.length,
    updatedFeatures,
    deletedFeatures,
    skippedFeatures,
    estimatedIndexTokens: indexRendered.estimatedTokens,
  };
}
