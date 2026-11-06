# Estech - Spring Run & Debug Configurator

> A experiência do IntelliJ IDEA, nativamente no VS Code. Sem arquivos .vscode. Sem complicacoes.

## O que e?

A extensao Estech elimina a necessidade de editar manualmente launch.json, tasks.json e settings.json.
Ela detecta automaticamente seu projeto Spring Boot e injeta as configuracoes de debug no menu Run & Debug.

## Funcionalidades

- Auto-Discovery: Detecta @SpringBootApplication, versao do JDK e Maven ao abrir o projeto.
- Interface Visual: Tela estilo IntelliJ para editar configuracoes e variaveis de ambiente.
- Sem pasta .vscode: Configuracoes injetadas na memoria - repositorio 100% limpo.
- Presets Corporativos: Salve e reutilize configuracoes em todos os microsservicos.
- Importador IntelliJ: Importa configuracoes do .idea/workspace.xml com 1 clique.

## Como usar

1. Instale a extensao (.vsix) via "Install from VSIX..." no VS Code.
2. Abra qualquer projeto Spring Boot com pom.xml.
3. A extensao detecta automaticamente e notifica.
4. Clique em Estech na barra de status para abrir o configurador.
5. Edite o que precisar e clique em Salvar - ou apenas aperte F5!

## Build e Empacotamento

cd vscode-estech-runner
npm install
npm run compile
npm run package
