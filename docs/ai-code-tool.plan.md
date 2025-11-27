# AI Code Tool - Alternative zu MCP

## Architektur

```
ai-code-tool/
├── packages/
│   ├── runtime/              # Basis-Package mit Sandbox & Tools
│   └── services/
│       ├── echo/             # Minimal-Service zum Testen
│       └── filesystem/       # Beispiel: Dateisystem-Service
├── example/                  # Beispiel-Integration
└── docs/
    └── spec.md               # Spezifikation des Standards
```

## 1. Spezifikation (docs/spec.md)

Definiert:

- Service-Package Struktur (package.json mit `aiCodeTool` Feld)
- TypeScript Definition Format (.d.ts mit JSDoc)
- Keywords-System für Service-Discovery
- Tool-Definitionen (`find_service`, `exec`)

## 2. Runtime Package (packages/runtime)

**Sandbox** (`src/sandbox.ts`):

- Nutzt `isolated-vm` für sichere Code-Ausführung
- Top-level await Support
- Timeout & Memory-Limits
- console.log Capturing

**Service Loader** (`src/service-loader.ts`):

- Lädt Services aus node_modules
- Parsed package.json für Keywords und Type-Pfade
- Baut Keyword-Index für find_service

**Tools** (`src/tools/`):

- `find_service.ts`: Sucht Services nach Keywords, liefert .d.ts Inhalt
- `exec.ts`: Führt Code in Sandbox aus, injiziert angeforderte Services

## 3. Beispiel-Services

**Echo Service** (`packages/services/echo`):

- Minimaler Service zum Testen
- Keywords: `["echo", "test", "debug"]`
- Methoden: `echo(msg)`, `reverse(msg)`

**Filesystem Service** (`packages/services/filesystem`):

- Praktischerer Service
- Keywords: `["filesystem", "files", "fs", "read", "write"]`
- Methoden: `readFile(path)`, `writeFile(path, content)`, `listDir(path)`

## 4. Beispiel-Integration (example/)

Zeigt wie man einen eigenen Service-Stack aufbaut:

- `config.ts` mit Service-Registrierung
- `package.json` mit Dependencies
- Einfaches Test-Script

## Technische Details

- **Sandbox**: `isolated-vm` (wie in chat.md diskutiert)
- **Async**: Top-level await via async wrapper
- **Auth**: Environment-Variablen, Services lesen diese selbst
- **Output**: console.log wird captured und zurückgegeben
