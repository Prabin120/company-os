import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function readPackageVersion(): string {
  try {
    const thisDir = path.dirname(fileURLToPath(import.meta.url));
    const pkgPath = path.resolve(thisDir, "..", "package.json");
    if (!existsSync(pkgPath)) {
      return "0.1.0";
    }
    const parsed = JSON.parse(readFileSync(pkgPath, "utf8")) as {
      version?: unknown;
    };
    return typeof parsed.version === "string" && parsed.version.trim().length > 0
      ? parsed.version.trim()
      : "0.1.0";
  } catch {
    return "0.1.0";
  }
}

export const PACKAGE_VERSION = readPackageVersion();
