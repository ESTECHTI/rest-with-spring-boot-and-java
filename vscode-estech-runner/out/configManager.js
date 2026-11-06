"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigManager = void 0;
class ConfigManager {
    constructor(globalState) {
        this.globalState = globalState;
        this.CONFIG_KEY = "estech.runConfig";
        this.PRESETS_KEY = "estech.presets";
    }
    getConfig() {
        return this.globalState.get(this.CONFIG_KEY);
    }
    async saveConfig(config) {
        await this.globalState.update(this.CONFIG_KEY, config);
    }
    getPresets() {
        return this.globalState.get(this.PRESETS_KEY) ?? this.defaultPresets();
    }
    async savePreset(preset) {
        const presets = this.getPresets();
        const idx = presets.findIndex(p => p.name === preset.name);
        if (idx >= 0) {
            presets[idx] = preset;
        }
        else {
            presets.push(preset);
        }
        await this.globalState.update(this.PRESETS_KEY, presets);
    }
    defaultPresets() {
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
exports.ConfigManager = ConfigManager;
//# sourceMappingURL=configManager.js.map