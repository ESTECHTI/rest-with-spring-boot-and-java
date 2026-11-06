import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";
import { XMLParser } from "fast-xml-parser";

export interface JdkInfo { name: string; path: string; }
export interface MavenInfo { version: string; path: string; }
export interface ProjectInfo {
  artifactId: string;
  javaVersion: string;
  mainClass: string;
  jdks: JdkInfo[];
  selectedJdk: JdkInfo | null;
  mavens: MavenInfo[];
  selectedMaven: MavenInfo | null;
  serverPort: string;
  springProfile: string;
  workspaceRoot: string;
}

/** Reads pom.xml and returns artifactId + java version */
function parsePom(workspaceRoot: string): { artifactId: string; javaVersion: string } {
  const pomPath = path.join(workspaceRoot, "pom.xml");
  if (!fs.existsSync(pomPath)) { return { artifactId: "my-spring-app", javaVersion: "21" }; }
  const raw = fs.readFileSync(pomPath, "utf8");
  const parser = new XMLParser();
  const obj = parser.parse(raw);
  const proj = obj?.project ?? {};
  const artifactId = proj.artifactId ?? "my-spring-app";
  const javaVersion = proj.properties?.["java.version"]?.toString() ?? "21";
  return { artifactId, javaVersion };
}

/** Recursively scan src/main/java for @SpringBootApplication or main(String[]) */
function findMainClass(workspaceRoot: string): string {
  const srcMain = path.join(workspaceRoot, "src", "main", "java");
  if (!fs.existsSync(srcMain)) { return ""; }
  const result: string[] = [];
  function walk(dir: string) {
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      if (fs.statSync(full).isDirectory()) { walk(full); continue; }
      if (!f.endsWith(".java")) { continue; }
      const content = fs.readFileSync(full, "utf8");
      if (content.includes("@SpringBootApplication") || /public\s+static\s+void\s+main\s*\(/.test(content)) {
        // Build package from relative path
        const rel = path.relative(srcMain, full).replace(/\\/g, "/").replace(/\.java$/, "").replace(/\//g, ".");
        result.push(rel);
      }
    }
  }
  walk(srcMain);
  return result[0] ?? "";
}

/** Scans for JDKs in known Windows locations + JAVA_HOME */
function detectJdks(): JdkInfo[] {
  const candidates: string[] = [];
  const knownRoots = [
    "C:\\dev\\Versões do Java",
    "C:\\Program Files\\Java",
    "C:\\Program Files\\Eclipse Adoptium",
    "C:\\Program Files\\Microsoft",
  ];
  const javaHome = process.env["JAVA_HOME"];
  if (javaHome) { candidates.push(javaHome); }
  for (const root of knownRoots) {
    if (!fs.existsSync(root)) { continue; }
    for (const dir of fs.readdirSync(root)) {
      const full = path.join(root, dir);
      if (fs.statSync(full).isDirectory() && fs.existsSync(path.join(full, "bin", "java.exe"))) {
        candidates.push(full);
      }
    }
  }
  return candidates.map(p => ({ name: path.basename(p), path: p }));
}

/** Scans for Maven installations */
function detectMavens(): MavenInfo[] {
  const candidates: string[] = [];
  const knownRoots = [
    "C:\\dev\\Versões do Maven",
    "C:\\tools\\maven",
    "C:\\Program Files\\Apache\\maven",
  ];
  for (const root of knownRoots) {
    if (!fs.existsSync(root)) { continue; }
    for (const dir of fs.readdirSync(root)) {
      const full = path.join(root, dir);
      const mvnCmd = path.join(full, "bin", "mvn.cmd");
      if (fs.statSync(full).isDirectory() && fs.existsSync(mvnCmd)) {
        candidates.push(full);
      }
    }
  }
  return candidates.map(p => ({ version: path.basename(p), path: path.join(p, "bin", "mvn.cmd") }));
}

/** Reads application.properties/.yml for server.port and spring.profiles.active */
function readAppProps(workspaceRoot: string): { port: string; profile: string } {
  const propsPath = path.join(workspaceRoot, "src", "main", "resources", "application.properties");
  const ymlPath   = path.join(workspaceRoot, "src", "main", "resources", "application.yml");
  let port = "8080"; let profile = "development";
  if (fs.existsSync(propsPath)) {
    const lines = fs.readFileSync(propsPath, "utf8").split("\n");
    for (const line of lines) {
      if (line.startsWith("server.port")) { port = line.split("=")[1]?.trim() ?? port; }
      if (line.startsWith("spring.profiles.active")) { profile = line.split("=")[1]?.trim() ?? profile; }
    }
  }
  return { port, profile };
}

/** Main entry: scan everything and return a ProjectInfo object */
export async function scanProject(workspaceRoot: string): Promise<ProjectInfo> {
  const { artifactId, javaVersion } = parsePom(workspaceRoot);
  const mainClass = findMainClass(workspaceRoot);
  const jdks = detectJdks();
  const mavens = detectMavens();
  const { port, profile } = readAppProps(workspaceRoot);

  // Select best matching JDK based on java version in pom
  const selectedJdk = jdks.find(j => j.name.includes(javaVersion)) ?? jdks[0] ?? null;
  const selectedMaven = mavens[0] ?? null;

  return {
    artifactId, javaVersion, mainClass,
    jdks, selectedJdk,
    mavens, selectedMaven,
    serverPort: port,
    springProfile: profile,
    workspaceRoot
  };
}
