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
exports.WebviewPanel = void 0;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
class WebviewPanel {
    static createOrShow(extensionUri, projectInfo, configManager, onSave, onRun) {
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
    constructor(panel, extensionUri, projectInfo, configManager, onSave, onRun) {
        this.extensionUri = extensionUri;
        this.configManager = configManager;
        this.onSave = onSave;
        this.onRun = onRun;
        this._disposables = [];
        this._panel = panel;
        this._update(projectInfo, configManager);
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.onDidReceiveMessage((msg) => this._handleMessage(msg), null, this._disposables);
    }
    _handleMessage(msg) {
        switch (msg.command) {
            case "save":
                this.onSave(msg.data);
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
                this.configManager.savePreset(msg.data);
                vscode.window.showInformationMessage(`Estech: ⭐ Preset "${msg.data.name}" salvo!`);
                break;
        }
    }
    _update(projectInfo, configManager) {
        const webview = this._panel.webview;
        const iconUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "resources", "icon.png"));
        const saved = configManager.getConfig();
        const presets = configManager.getPresets();
        webview.html = this._getHtml(webview, projectInfo, saved, presets, iconUri.toString());
    }
    _getHtml(webview, info, saved, presets, iconUri) {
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
            if (x) {
                x.dispose();
            }
        }
    }
}
exports.WebviewPanel = WebviewPanel;
function getNonce() {
    let text = "";
    const possible = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}
//# sourceMappingURL=webviewPanel.js.map