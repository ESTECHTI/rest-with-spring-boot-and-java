"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.scanProject = scanProject;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const fast_xml_parser_1 = require("fast-xml-parser");
/** Reads pom.xml and returns artifactId + java version */
function parsePom(workspaceRoot) {
    const pomPath = path.join(workspaceRoot, "pom.xml");
    if (!fs.existsSync(pomPath)) {
        return { artifactId: "my-spring-app", javaVersion: "21" };
    }
    const raw = fs.readFileSync(pomPath, "utf8");
    const parser = new fast_xml_parser_1.XMLParser();
    const obj = parser.parse(raw);
    const proj = obj?.project ?? {};
    const artifactId = proj.artifactId ?? "my-spring-app";
    const javaVersion = proj.properties?.["java.version"]?.toString() ?? "21";
    return { artifactId, javaVersion };
}
/** Recursively scan src/main/java for @SpringBootApplication or main(String[]) */
function findMainClass(workspaceRoot) {
    const srcMain = path.join(workspaceRoot, "src", "main", "java");
    if (!fs.existsSync(srcMain)) {
        return "";
    }
    const result = [];
    function walk(dir) {
        for (const f of fs.readdirSync(dir)) {
            const full = path.join(dir, f);
            if (fs.statSync(full).isDirectory()) {
                walk(full);
                continue;
            }
            if (!f.endsWith(".java")) {
                continue;
            }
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
function detectJdks() {
    const candidates = [];
    const knownRoots = [
        "C:\\dev\\Versões do Java",
        "C:\\Program Files\\Java",
        "C:\\Program Files\\Eclipse Adoptium",
        "C:\\Program Files\\Microsoft",
    ];
    const javaHome = process.env["JAVA_HOME"];
    if (javaHome) {
        candidates.push(javaHome);
    }
    for (const root of knownRoots) {
        if (!fs.existsSync(root)) {
            continue;
        }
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
function detectMavens() {
    const candidates = [];
    const knownRoots = [
        "C:\\dev\\Versões do Maven",
        "C:\\tools\\maven",
        "C:\\Program Files\\Apache\\maven",
    ];
    for (const root of knownRoots) {
        if (!fs.existsSync(root)) {
            continue;
        }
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
function readAppProps(workspaceRoot) {
    const propsPath = path.join(workspaceRoot, "src", "main", "resources", "application.properties");
    const ymlPath = path.join(workspaceRoot, "src", "main", "resources", "application.yml");
    let port = "8080";
    let profile = "development";
    if (fs.existsSync(propsPath)) {
        const lines = fs.readFileSync(propsPath, "utf8").split("\n");
        for (const line of lines) {
            if (line.startsWith("server.port")) {
                port = line.split("=")[1]?.trim() ?? port;
            }
            if (line.startsWith("spring.profiles.active")) {
                profile = line.split("=")[1]?.trim() ?? profile;
            }
        }
    }
    return { port, profile };
}
/** Main entry: scan everything and return a ProjectInfo object */
async function scanProject(workspaceRoot) {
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
//# sourceMappingURL=projectScanner.js.map