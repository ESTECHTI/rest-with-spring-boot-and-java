import * as vscode from "vscode";
import * as cp from "child_process";
import * as path from "path";
import { ConfigManager, EstechtConfig } from "./configManager";

export class EstechtDebugProvider implements vscode.DebugConfigurationProvider {
  constructor(private configManager: ConfigManager) {}

  provideDebugConfigurations(
    folder: vscode.WorkspaceFolder | undefined
  ): vscode.DebugConfiguration[] {
    const saved = this.configManager.getConfig();
    if (!saved) { return []; }
    return [this.buildConfig(saved, folder?.uri.fsPath ?? "")];
  }

  resolveDebugConfiguration(
    folder: vscode.WorkspaceFolder | undefined,
    config: vscode.DebugConfiguration
  ): vscode.DebugConfiguration | null {
    const saved = this.configManager.getConfig();
    if (!saved) { return config; }
    return this.buildConfig(saved, folder?.uri.fsPath ?? "");
  }

  private buildConfig(cfg: EstechtConfig, cwd: string): vscode.DebugConfiguration {
    // Build env record
    const env: Record<string, string> = {};
    env["JAVA_HOME"] = path.dirname(path.dirname(cfg.selectedJdkPath + "\\bin\\java.exe"));
    for (const v of cfg.envVars) { env[v.key] = v.value; }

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
  async runPreLaunchMaven(workspaceRoot: string, cfg: EstechtConfig): Promise<boolean> {
    if (!cfg.preLaunchMaven || !cfg.selectedMavenPath) { return true; }
    return new Promise((resolve) => {
      vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: "Estech: Compilando com Maven...", cancellable: false },
        async () => {
          const env = { ...process.env, JAVA_HOME: cfg.selectedJdkPath };
          const proc = cp.spawn(cfg.selectedMavenPath, ["compile", "-DskipTests"], { cwd: workspaceRoot, env, shell: true });
          proc.on("close", (code) => {
            if (code === 0) {
              vscode.window.showInformationMessage("Estech: ✅ Maven compile concluído!");
              resolve(true);
            } else {
              vscode.window.showErrorMessage(`Estech: ❌ Maven compile falhou (code ${code})`);
              resolve(false);
            }
          });
        }
      );
    });
  }
}
