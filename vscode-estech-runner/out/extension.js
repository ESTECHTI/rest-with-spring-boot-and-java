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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const projectScanner_1 = require("./projectScanner");
const configManager_1 = require("./configManager");
const debugProvider_1 = require("./debugProvider");
const webviewPanel_1 = require("./webview/webviewPanel");
const ideaImporter_1 = require("./ideaImporter");
let statusBarItem;
async function activate(context) {
    const configManager = new configManager_1.ConfigManager(context.globalState);
    // Status Bar Button
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBarItem.text = "$(rocket) Estech";
    statusBarItem.tooltip = "Abrir Estech - Spring Run & Debug Configurator";
    statusBarItem.command = "estech.openConfigurator";
    statusBarItem.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
    context.subscriptions.push(statusBarItem);
    // Register debug provider
    const debugProvider = new debugProvider_1.EstechtDebugProvider(configManager);
    context.subscriptions.push(vscode.debug.registerDebugConfigurationProvider("java", debugProvider, vscode.DebugConfigurationProviderTriggerKind.Initial));
    // Auto-scan and activate on spring project open
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (workspaceRoot) {
        statusBarItem.show();
        // Auto-detect on first load if no saved config
        const saved = configManager.getConfig();
        if (!saved) {
            const info = await (0, projectScanner_1.scanProject)(workspaceRoot);
            // Auto-populate config from scan
            await configManager.saveConfig({
                configName: info.artifactId,
                mainClass: info.mainClass,
                springProfile: info.springProfile,
                selectedJdkPath: info.selectedJdk?.path ?? "",
                selectedJdkName: info.selectedJdk?.name ?? "",
                selectedMavenPath: info.selectedMaven?.path ?? "",
                selectedMavenVersion: info.selectedMaven?.version ?? "",
                serverPort: info.serverPort,
                preLaunchMaven: true,
                vmOptions: "-Xms512m -Xmx2048m -Dfile.encoding=UTF-8",
                envVars: [],
            });
            vscode.window.showInformationMessage(`Estech 🚀 detectou: ${info.mainClass || info.artifactId}. Clique para configurar.`, "Abrir Configurador").then(sel => { if (sel) {
                vscode.commands.executeCommand("estech.openConfigurator");
            } });
        }
    }
    // Command: Open Configurator Webview
    context.subscriptions.push(vscode.commands.registerCommand("estech.openConfigurator", async () => {
        const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
        const info = await (0, projectScanner_1.scanProject)(root);
        webviewPanel_1.WebviewPanel.createOrShow(context.extensionUri, info, configManager, async (cfg) => { await configManager.saveConfig(cfg); }, async () => { vscode.commands.executeCommand("estech.runDebug"); });
    }));
    // Command: Run & Debug
    context.subscriptions.push(vscode.commands.registerCommand("estech.runDebug", async () => {
        const cfg = configManager.getConfig();
        const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
        if (!cfg) {
            vscode.window.showWarningMessage("Estech: Configure o projeto primeiro. Abrindo configurador...");
            vscode.commands.executeCommand("estech.openConfigurator");
            return;
        }
        const ok = await debugProvider.runPreLaunchMaven(root, cfg);
        if (!ok) {
            return;
        }
        const debugConfig = debugProvider.resolveDebugConfiguration(vscode.workspace.workspaceFolders?.[0], {});
        if (debugConfig) {
            await vscode.debug.startDebugging(vscode.workspace.workspaceFolders?.[0], debugConfig);
        }
    }));
    // Command: Import from IntelliJ
    context.subscriptions.push(vscode.commands.registerCommand("estech.importIntelliJ", async () => {
        const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
        const ideaCfg = (0, ideaImporter_1.importFromIdea)(root);
        if (!ideaCfg) {
            vscode.window.showWarningMessage("Estech: Nenhuma configuração .idea encontrada no projeto.");
            return;
        }
        const existing = configManager.getConfig();
        await configManager.saveConfig({
            ...(existing ?? {}),
            configName: ideaCfg.configName,
            mainClass: ideaCfg.mainClass,
            vmOptions: ideaCfg.vmOptions,
            envVars: ideaCfg.envVars,
        });
        vscode.window.showInformationMessage(`Estech: ✅ ${ideaCfg.envVars.length} variáveis importadas do IntelliJ! Abrindo configurador...`);
        vscode.commands.executeCommand("estech.openConfigurator");
    }));
}
function deactivate() {
    statusBarItem?.dispose();
}
//# sourceMappingURL=extension.js.map