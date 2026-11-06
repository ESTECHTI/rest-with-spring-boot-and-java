import * as fs from "fs";
import * as path from "path";
import { XMLParser } from "fast-xml-parser";

export interface EnvVar { key: string; value: string; }
export interface IdeaConfig {
  configName: string;
  mainClass: string;
  envVars: EnvVar[];
  vmOptions: string;
  workingDir: string;
}

/** Scans .idea folder and extracts Run/Debug configurations */
export function importFromIdea(workspaceRoot: string): IdeaConfig | null {
  // Strategy 1: .idea/workspace.xml
  const workspacePath = path.join(workspaceRoot, ".idea", "workspace.xml");
  if (fs.existsSync(workspacePath)) {
    return parseWorkspaceXml(workspacePath, workspaceRoot);
  }
  // Strategy 2: .idea/runConfigurations/*.xml
  const runConfigDir = path.join(workspaceRoot, ".idea", "runConfigurations");
  if (fs.existsSync(runConfigDir)) {
    const xmlFiles = fs.readdirSync(runConfigDir).filter(f => f.endsWith(".xml"));
    if (xmlFiles.length > 0) {
      return parseRunConfigXml(path.join(runConfigDir, xmlFiles[0]), workspaceRoot);
    }
  }
  return null;
}

function parseWorkspaceXml(filePath: string, workspaceRoot: string): IdeaConfig | null {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
    const obj = parser.parse(raw);
    const components = obj?.project?.component;
    const compArr = Array.isArray(components) ? components : [components];

    for (const comp of compArr) {
      if (comp?.["@_name"] !== "RunManager") { continue; }
      const configs = comp?.configuration;
      const cfgArr = Array.isArray(configs) ? configs : [configs];
      for (const cfg of cfgArr) {
        if (!cfg) { continue; }
        const envVars: EnvVar[] = [];
        const envs = cfg?.envs?.env;
        const envArr = Array.isArray(envs) ? envs : (envs ? [envs] : []);
        for (const env of envArr) {
          if (env?.["@_name"] && env?.["@_value"]) {
            envVars.push({ key: env["@_name"], value: env["@_value"] });
          }
        }
        return {
          configName: cfg["@_name"] ?? "Imported Config",
          mainClass: cfg?.["@_MAIN_CLASS_NAME"] ?? "",
          envVars,
          vmOptions: cfg?.option?.find?.((o: any) => o["@_name"] === "VM_PARAMETERS")?.["@_value"] ?? "",
          workingDir: cfg?.option?.find?.((o: any) => o["@_name"] === "WORKING_DIRECTORY")?.["@_value"] ?? workspaceRoot,
        };
      }
    }
  } catch (_) {}
  return null;
}

function parseRunConfigXml(filePath: string, workspaceRoot: string): IdeaConfig | null {
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
    const obj = parser.parse(raw);
    const cfg = obj?.component?.configuration;
    if (!cfg) { return null; }
    const envVars: EnvVar[] = [];
    const envs = cfg?.envs?.env;
    const envArr = Array.isArray(envs) ? envs : (envs ? [envs] : []);
    for (const env of envArr) {
      if (env?.["@_name"] && env?.["@_value"]) {
        envVars.push({ key: env["@_name"], value: env["@_value"] });
      }
    }
    return {
      configName: cfg["@_name"] ?? "Imported Config",
      mainClass: cfg?.["@_MAIN_CLASS_NAME"] ?? "",
      envVars,
      vmOptions: "",
      workingDir: workspaceRoot,
    };
  } catch (_) {}
  return null;
}
