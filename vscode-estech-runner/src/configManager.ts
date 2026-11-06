import * as vscode from "vscode";

export interface EnvVar { key: string; value: string; }

export interface EstechtConfig {
  configName: string;
  mainClass: string;
  springProfile: string;
  selectedJdkPath: string;
  selectedJdkName: string;
  selectedMavenPath: string;
  selectedMavenVersion: string;
  serverPort: string;
  preLaunchMaven: boolean;
  vmOptions: string;
  envVars: EnvVar[];
}

export interface Preset {
  name: string;
  description: string;
  envVars: EnvVar[];
  springProfile: string;
  vmOptions: string;
}

export class ConfigManager {
  private readonly CONFIG_KEY = "estech.runConfig";
  private readonly PRESETS_KEY = "estech.presets";

  constructor(private readonly globalState: vscode.Memento) {}

  getConfig(): EstechtConfig | undefined {
    return this.globalState.get<EstechtConfig>(this.CONFIG_KEY);
  }

  async saveConfig(config: EstechtConfig): Promise<void> {
    await this.globalState.update(this.CONFIG_KEY, config);
  }

  getPresets(): Preset[] {
    return this.globalState.get<Preset[]>(this.PRESETS_KEY) ?? this.defaultPresets();
  }

  async savePreset(preset: Preset): Promise<void> {
    const presets = this.getPresets();
    const idx = presets.findIndex(p => p.name === preset.name);
    if (idx >= 0) { presets[idx] = preset; } else { presets.push(preset); }
    await this.globalState.update(this.PRESETS_KEY, presets);
  }

  private defaultPresets(): Preset[] {
    return [
      {
        name: "Padrão Backend Caixa",
        description: "12 variáveis corporativas da Caixa",
        springProfile: "development",
        vmOptions: "-Xms512m -Xmx2048m -Dfile.encoding=UTF-8",
        envVars: [
          { key: "AMBIENTE", value: "NACIONAL" },
          { key: "LOG_LEVEL", value: "INFO" },
          { key: "SSL_DISABLED", value: "true" },
          { key: "SPRING_PROFILES_ACTIVE", value: "development" },
        ],
      },
      {
        name: "Ambiente Local (Docker)",
        description: "Perfil local com containers Docker",
        springProfile: "local",
        vmOptions: "-Xms256m -Xmx1024m",
        envVars: [
          { key: "SPRING_PROFILES_ACTIVE", value: "local" },
          { key: "LOG_LEVEL", value: "DEBUG" },
        ],
      },
    ];
  }
}
