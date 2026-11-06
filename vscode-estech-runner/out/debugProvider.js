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
exports.EstechtDebugProvider = void 0;
const vscode = __importStar(require("vscode"));
const cp = __importStar(require("child_process"));
const path = __importStar(require("path"));
class EstechtDebugProvider {
    constructor(configManager) {
        this.configManager = configManager;
    }
    provideDebugConfigurations(folder) {
        const saved = this.configManager.getConfig();
        if (!saved) {
            return [];
        }
        return [this.buildConfig(saved, folder?.uri.fsPath ?? "")];
    }
    resolveDebugConfiguration(folder, config) {
        const saved = this.configManager.getConfig();
        if (!saved) {
            return config;
        }
        return this.buildConfig(saved, folder?.uri.fsPath ?? "");
    }
    buildConfig(cfg, cwd) {
        // Build env record
        const env = {};
        env["JAVA_HOME"] = path.dirname(path.dirname(cfg.selectedJdkPath + "\\bin\\java.exe"));
        for (const v of cfg.envVars) {
            env[v.key] = v.value;
        }
        const vmArgs = (cfg.vmOptions ?? "").split(" ").filter(Boolean);
        return {
            type: "java",
            name: `Estech: ${cfg.configName}`,
            request: "launch",
            mainClass: cfg.mainClass,
            projectName: cfg.configName,
            javaExec: path.join(cfg.selectedJdkPath, "bin", "java.exe"),
            env,
            vmArgs: vmArgs.join(" "),
            cwd,
        };
    }
    /** Run mvn compile before debug session */
    async runPreLaunchMaven(workspaceRoot, cfg) {
        if (!cfg.preLaunchMaven || !cfg.selectedMavenPath) {
            return true;
        }
        return new Promise((resolve) => {
            vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Estech: Compilando com Maven...", cancellable: false }, async () => {
                const env = { ...process.env, JAVA_HOME: cfg.selectedJdkPath };
                const proc = cp.spawn(cfg.selectedMavenPath, ["compile", "-DskipTests"], { cwd: workspaceRoot, env, shell: true });
                proc.on("close", (code) => {
                    if (code === 0) {
                        vscode.window.showInformationMessage("Estech: ✅ Maven compile concluído!");
                        resolve(true);
                    }
                    else {
                        vscode.window.showErrorMessage(`Estech: ❌ Maven compile falhou (code ${code})`);
                        resolve(false);
                    }
                });
            });
        });
    }
}
exports.EstechtDebugProvider = EstechtDebugProvider;
//# sourceMappingURL=debugProvider.js.map