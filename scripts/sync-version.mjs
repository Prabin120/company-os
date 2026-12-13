#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const pkg = JSON.parse(
  readFileSync(path.join(REPO_ROOT, "package.json"), "utf8"),
);
const version = pkg.version;

if (typeof version !== "string" || !version.trim()) {
  throw new Error("Invalid or missing version in package.json.");
}

const manifestFiles = [
  "manifests/claude-code-marketplace.json",
  "manifests/antigravity-marketplace.json",
  "manifests/skills-sh.json",
];

for (const relPath of manifestFiles) {
  const absPath = path.join(REPO_ROOT, relPath);
  const data = JSON.parse(readFileSync(absPath, "utf8"));
  if (data.version !== version) {
    data.version = version;
    writeFileSync(absPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    console.log(`Updated ${relPath} -> ${version}`);
  } else {
    console.log(`${relPath} already at ${version}`);
  }
}
