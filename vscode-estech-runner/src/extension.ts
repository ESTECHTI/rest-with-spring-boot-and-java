import * as vscode from "vscode";
import { scanProject } from "./projectScanner";
import { ConfigManager } from "./configManager";
import { EstechtDebugProvider } from "./debugProvider";
import { WebviewPanel } from "./webview/webviewPanel";
import { importFromIdea } from "./ideaImporter";

let statusBarItem: vscode.StatusBarItem;

export async function activate(context: vscode.ExtensionContext) {
  const configManager = new ConfigManager(context.globalState);

  // Status Bar Button
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.text = "$(rocket) Estech";
  statusBarItem.tooltip = "Abrir Estech - Spring Run & Debug Configurator";
  statusBarItem.command = "estech.openConfigurator";
  statusBarItem.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
  context.subscriptions.push(statusBarItem);

  // Register debug provider
  const debugProvider = new EstechtDebugProvider(configManager);
  context.subscriptions.push(
    vscode.debug.registerDebugConfigurationProvider("java", debugProvider, vscode.DebugConfigurationProviderTriggerKind.Initial)
  );

  // Auto-scan and activate on spring project open
  const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (workspaceRoot) {
    statusBarItem.show();
    // Auto-detect on first load if no saved config
    const saved = configManager.getConfig();
    if (!saved) {
      const info = await scanProject(workspaceRoot);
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
      vscode.window.showInformationMessage(
        `Estech 🚀 detectou: ${info.mainClass || info.artifactId}. Clique para configurar.`,
        "Abrir Configurador"
      ).then(sel => { if (sel) { vscode.commands.executeCommand("estech.openConfigurator"); } });
    }
  }

  // Command: Open Configurator Webview
  context.subscriptions.push(
    vscode.commands.registerCommand("estech.openConfigurator", async () => {
      const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
      const info = await scanProject(root);
      WebviewPanel.createOrShow(
        context.extensionUri,
        info,
        configManager,
        async (cfg) => { await configManager.saveConfig(cfg); },
        async () => { vscode.commands.executeCommand("estech.runDebug"); }
      );
    })
  );

  // Command: Run & Debug
  context.subscriptions.push(
    vscode.commands.registerCommand("estech.runDebug", async () => {
      const cfg = configManager.getConfig();
      const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
      if (!cfg) {
        vscode.window.showWarningMessage("Estech: Configure o projeto primeiro. Abrindo configurador...");
        vscode.commands.executeCommand("estech.openConfigurator");
        return;
      }
      const ok = await debugProvider.runPreLaunchMaven(root, cfg);
      if (!ok) { return; }
      const debugConfig = debugProvider.resolveDebugConfiguration(
        vscode.workspace.workspaceFolders?.[0], {} as any
      );
      if (debugConfig) {
        await vscode.debug.startDebugging(vscode.workspace.workspaceFolders?.[0], debugConfig);
      }
    })
  );

  // Command: Import from IntelliJ
  context.subscriptions.push(
    vscode.commands.registerCommand("estech.importIntelliJ", async () => {
      const root = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? "";
      const ideaCfg = importFromIdea(root);
      if (!ideaCfg) {
        vscode.window.showWarningMessage("Estech: Nenhuma configuração .idea encontrada no projeto.");
        return;
      }
      const existing = configManager.getConfig();
      await configManager.saveConfig({
        ...(existing ?? {} as any),
        configName: ideaCfg.configName,
        mainClass: ideaCfg.mainClass,
        vmOptions: ideaCfg.vmOptions,
        envVars: ideaCfg.envVars,
      });
      vscode.window.showInformationMessage(
        `Estech: ✅ ${ideaCfg.envVars.length} variáveis importadas do IntelliJ! Abrindo configurador...`
      );
      vscode.commands.executeCommand("estech.openConfigurator");
    })
  );
}

export function deactivate() {
  statusBarItem?.dispose();
}
