import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";
import { ProjectInfo } from "../projectScanner";
import { ConfigManager, EstechtConfig, Preset } from "../configManager";

export class WebviewPanel {
  private static currentPanel: WebviewPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private _disposables: vscode.Disposable[] = [];

  static createOrShow(
    extensionUri: vscode.Uri,
    projectInfo: ProjectInfo,
    configManager: ConfigManager,
    onSave: (config: EstechtConfig) => void,
    onRun: () => void
  ): void {
    const column = vscode.ViewColumn.One;
    if (WebviewPanel.currentPanel) {
      WebviewPanel.currentPanel._panel.reveal(column);
      WebviewPanel.currentPanel._update(projectInfo, configManager);
      return;
    }
    const panel = vscode.window.createWebviewPanel("estechConfigurator", "Estech Configurator", column, {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(extensionUri, "src", "webview", "ui"),
        vscode.Uri.joinPath(extensionUri, "resources"),
      ],
    });
    WebviewPanel.currentPanel = new WebviewPanel(panel, extensionUri, projectInfo, configManager, onSave, onRun);
  }

  private constructor(
    panel: vscode.WebviewPanel,
    private readonly extensionUri: vscode.Uri,
    projectInfo: ProjectInfo,
    private configManager: ConfigManager,
    private onSave: (config: EstechtConfig) => void,
    private onRun: () => void
  ) {
    this._panel = panel;
    this._update(projectInfo, configManager);

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    this._panel.webview.onDidReceiveMessage(
      (msg) => this._handleMessage(msg),
      null, this._disposables
    );
  }

  private _handleMessage(msg: { command: string; data?: any }) {
    switch (msg.command) {
      case "save":
        this.onSave(msg.data as EstechtConfig);
        vscode.window.showInformationMessage("Estech: ✅ Configurações salvas no Run & Debug!");
        break;
      case "run":
        this.onRun();
        break;
      case "getPresets":
        const presets = this.configManager.getPresets();
        this._panel.webview.postMessage({ command: "presetsLoaded", data: presets });
        break;
      case "savePreset":
        this.configManager.savePreset(msg.data as Preset);
        vscode.window.showInformationMessage(`Estech: ⭐ Preset "${msg.data.name}" salvo!`);
        break;
    }
  }

  private _update(projectInfo: ProjectInfo, configManager: ConfigManager) {
    const webview = this._panel.webview;
    const iconUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "resources", "icon.png"));
    const saved = configManager.getConfig();
    const presets = configManager.getPresets();
    webview.html = this._getHtml(webview, projectInfo, saved, presets, iconUri.toString());
  }

  private _getHtml(
    webview: vscode.Webview,
    info: ProjectInfo,
    saved: EstechtConfig | undefined,
    presets: Preset[],
    iconUri: string
  ): string {
    const uiPath = path.join(this.extensionUri.fsPath, "src", "webview", "ui", "index.html");
    let html = fs.readFileSync(uiPath, "utf8");

    // Inject the nonce + CSP + initial data
    const nonce = getNonce();
    const initData = JSON.stringify({ info, saved, presets });
    html = html
      .replace(/{{ICON_URI}}/g, iconUri)
      .replace(/{{NONCE}}/g, nonce)
      .replace(/"{{INIT_DATA}}"/g, initData);
    return html;
  }

  dispose() {
    WebviewPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const x = this._disposables.pop();
      if (x) { x.dispose(); }
    }
  }
}

function getNonce() {
  let text = "";
  const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < 32; i++) { text += possible.charAt(Math.floor(Math.random() * possible.length)); }
  return text;
}
