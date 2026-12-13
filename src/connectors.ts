import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getCompanyOsDir } from "./config.js";
import type { SuiteId } from "./registry.js";

export interface ConnectorCatalogEntry {
  id: string;
  name: string;
  description: string;
  suites: SuiteId[];
  readOnlyDefault: boolean;
  requiredEnvVars: string[];
  templateFile: string;
}

export interface InstalledConnectorResult {
  id: string;
  destPath: string;
  requiredEnvVars: string[];
  readOnlyDefault: boolean;
}

export interface RemoveConnectorResult {
  id: string;
  removed: boolean;
}

const PLACEHOLDER_RX = /^\$\{[A-Z0-9_]+\}$/;
const SECRET_KEY_NAME_RX = /(?:KEY|TOKEN|SECRET|PASSWORD|URL)$/i;

function getConnectorsTemplatesDir(): string {
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(thisDir, "..", "templates", "connectors");
}

export function getProjectConnectorsDir(projectRoot: string): string {
  return path.join(getCompanyOsDir(projectRoot), "connectors");
}

export function listConnectorCatalog(): ConnectorCatalogEntry[] {
  const catalogPath = path.join(getConnectorsTemplatesDir(), "catalog.json");
  if (!existsSync(catalogPath)) {
    throw new Error(`Connector catalog not found at ${catalogPath}`);
  }
  const raw = JSON.parse(readFileSync(catalogPath, "utf8"));
  if (!Array.isArray(raw)) {
    throw new Error("Invalid connector catalog format.");
  }
  return raw as ConnectorCatalogEntry[];
}

export function listInstalledConnectors(projectRoot: string): string[] {
  const dir = getProjectConnectorsDir(projectRoot);
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mcp.json"))
    .map((f) => f.slice(0, -".mcp.json".length))
    .sort();
}

export function findHardcodedSecretsInConnector(parsed: unknown): string[] {
  const violations: string[] = [];
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return ["Root connector config must be a JSON object."];
  }
  const root = parsed as Record<string, unknown>;
  const servers = root.mcpServers;
  if (!servers || typeof servers !== "object" || Array.isArray(servers)) {
    return ["Missing mcpServers object in connector config."];
  }

  for (const [serverName, serverDef] of Object.entries(
    servers as Record<string, unknown>,
  )) {
    if (!serverDef || typeof serverDef !== "object" || Array.isArray(serverDef)) {
      continue;
    }
    const env = (serverDef as Record<string, unknown>).env;
    if (env && typeof env === "object" && !Array.isArray(env)) {
      for (const [envKey, envVal] of Object.entries(
        env as Record<string, unknown>,
      )) {
        if (typeof envVal !== "string") {
          violations.push(
            `Connector "${serverName}" env.${envKey} must be an \${ENV_VAR} placeholder string.`,
          );
          continue;
        }
        if (SECRET_KEY_NAME_RX.test(envKey) && !PLACEHOLDER_RX.test(envVal)) {
          violations.push(
            `Connector "${serverName}" env.${envKey} must use an \${ENV_VAR} placeholder instead of a literal value.`,
          );
        }
      }
    }
  }
  return violations;
}

export function installConnectorTemplate(
  projectRoot: string,
  connectorId: string,
): InstalledConnectorResult {
  const catalog = listConnectorCatalog();
  const entry = catalog.find((c) => c.id === connectorId);
  if (!entry) {
    throw new Error(
      `Unknown connector "${connectorId}". Available: ${catalog.map((c) => c.id).join(", ")}.`,
    );
  }

  const srcPath = path.join(getConnectorsTemplatesDir(), entry.templateFile);
  if (!existsSync(srcPath)) {
    throw new Error(`Connector template file missing: ${srcPath}`);
  }

  const parsed = JSON.parse(readFileSync(srcPath, "utf8")) as unknown;
  const secretViolations = findHardcodedSecretsInConnector(parsed);
  if (secretViolations.length > 0) {
    throw new Error(
      `Connector template failed safety validation: ${secretViolations.join("; ")}`,
    );
  }

  const destDir = getProjectConnectorsDir(projectRoot);
  mkdirSync(destDir, { recursive: true });
  const destPath = path.join(destDir, `${entry.id}.mcp.json`);
  cpSync(srcPath, destPath, { force: true });

  return {
    id: entry.id,
    destPath,
    requiredEnvVars: entry.requiredEnvVars,
    readOnlyDefault: entry.readOnlyDefault,
  };
}

export function removeConnectorTemplate(
  projectRoot: string,
  connectorId: string,
): RemoveConnectorResult {
  const catalog = listConnectorCatalog();
  const known = catalog.some((c) => c.id === connectorId);
  if (!known) {
    throw new Error(
      `Unknown connector "${connectorId}". Available: ${catalog.map((c) => c.id).join(", ")}.`,
    );
  }

  const destPath = path.join(
    getProjectConnectorsDir(projectRoot),
    `${connectorId}.mcp.json`,
  );
  if (!existsSync(destPath)) {
    return { id: connectorId, removed: false };
  }
  rmSync(destPath, { force: true });
  return { id: connectorId, removed: true };
}
