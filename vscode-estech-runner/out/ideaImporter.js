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
exports.importFromIdea = importFromIdea;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const fast_xml_parser_1 = require("fast-xml-parser");
/** Scans .idea folder and extracts Run/Debug configurations */
function importFromIdea(workspaceRoot) {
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
function parseWorkspaceXml(filePath, workspaceRoot) {
    try {
        const raw = fs.readFileSync(filePath, "utf8");
        const parser = new fast_xml_parser_1.XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
        const obj = parser.parse(raw);
        const components = obj?.project?.component;
        const compArr = Array.isArray(components) ? components : [components];
        for (const comp of compArr) {
            if (comp?.["@_name"] !== "RunManager") {
                continue;
            }
            const configs = comp?.configuration;
            const cfgArr = Array.isArray(configs) ? configs : [configs];
            for (const cfg of cfgArr) {
                if (!cfg) {
                    continue;
                }
                const envVars = [];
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
                    vmOptions: cfg?.option?.find?.((o) => o["@_name"] === "VM_PARAMETERS")?.["@_value"] ?? "",
                    workingDir: cfg?.option?.find?.((o) => o["@_name"] === "WORKING_DIRECTORY")?.["@_value"] ?? workspaceRoot,
                };
            }
        }
    }
    catch (_) { }
    return null;
}
function parseRunConfigXml(filePath, workspaceRoot) {
    try {
        const raw = fs.readFileSync(filePath, "utf8");
        const parser = new fast_xml_parser_1.XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
        const obj = parser.parse(raw);
        const cfg = obj?.component?.configuration;
        if (!cfg) {
            return null;
        }
        const envVars = [];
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
    }
    catch (_) { }
    return null;
}
//# sourceMappingURL=ideaImporter.js.map