# Guerra dos Tronos RPG — Foundry VTT v14

Sistema não oficial para **Foundry VTT v14** baseado em **Guerra dos Tronos RPG — Módulo Básico** (Jambô Editora / *A Song of Ice and Fire Roleplaying*, Green Ronin).

## Arquitetura (Foundry VTT v14)
- **Modelos de Dados (`TypeDataModel`):** sem `template.json` legado; todos os tipos declarados em `documentTypes` no `system.json` (`Actor`: `character`, `house`, `unit`, `mount`; `Item`: `weapon`, `armor`, `equipment`, `poison`, `benefit`, `drawback`, `holding`, `event`).
- **Interface (`ApplicationV2`):** fichas com `ActorSheetV2` / `ItemSheetV2`, diálogos com `DialogV2` e edição de texto rico via `<prose-mirror>`.
- **Desacoplamento de idioma:** todas as 19 habilidades, especialidades, qualidades, posturas e ordens usam chaves canônicas internas (`module/config.mjs`), exibidas em português via `lang/pt-BR.json` (com suporte a `lang/en.json`).
- **Rolagens com Graus de Sucesso:** `Xd6` + dados bônus, rerrolagem de 1s, `kh` descontando penalidade de dados, modificador numérico e cálculo automático de **Dificuldade** e **Graus de Sucesso (1 a 4+)**.

## Instalação no Foundry VTT v14

### Via Manifest URL (Recomendado)
No Foundry VTT, acesse **Game Systems → Install System → Manifest URL** e cole:

```text
https://github.com/diogolabs/got-rpg/releases/latest/download/system.json
```

### Instalação Manual / Desenvolvimento
1. Copie ou crie um link simbólico da pasta `got-rpg` para `<FoundryData>/Data/systems/got-rpg`.
2. (Opcional) Para empacotar os arquivos fonte de `src/packs/<nome>/<nome>.json` em bancos LevelDB em `packs/<nome>`:
   ```bash
   npx @foundryvtt/foundryvtt-cli package pack <nome> --in src/packs/<nome> --out packs/<nome> --type <Actor|Item>
   ```
3. Crie um novo mundo no Foundry VTT v14 selecionando **Guerra dos Tronos RPG**.

## Macros & Ferramentas de Encontro
Execute no console ou em uma Macro de Script no Foundry VTT:
```js
// Rastreador de Intriga (Cap. 8)
new game.got.encounters.IntrigueTrackerV2().render(true);

// Assistente de Torneio / Justa (Cap. 9)
new game.got.encounters.TournamentHelperV2().render(true);

// Rastreador de Guerra (Cap. 10)
new game.got.encounters.WarfareTrackerV2().render(true);
```

## Testes Automatizados
```bash
npm test
```
