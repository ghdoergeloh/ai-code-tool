# AI Code Tool

Eine effiziente Alternative zu MCP (Model Context Protocol) für die Interaktion zwischen KI-Modellen und externen Services.

## Motivation

MCP benötigt für komplexe Aufgaben oft viele einzelne Tool-Calls. Jeder Tool-Call kostet Token – sowohl für den Request als auch für die Response. Bei iterativen Aufgaben wie "Liste alle Repositories einer Organisation und zeige die letzten Commits" entstehen schnell dutzende Tool-Calls.

**AI Code Tool** löst dieses Problem, indem die KI JavaScript-Code schreiben kann, der mehrere Operationen in einem einzigen Aufruf ausführt. Die KI kann dabei:

- Variablen verwenden, um Zwischenergebnisse zu speichern
- Schleifen nutzen, um über Daten zu iterieren
- Bedingungen einsetzen, um Logik abzubilden
- Ergebnisse auf das Wesentliche reduzieren (via `console.log`)

## Konzept

### Services statt Tools

Anstatt viele einzelne Tools zu definieren, werden **Services** bereitgestellt. Ein Service entspricht konzeptionell einem MCP-Server (z.B. GitHub, GitLab, Datenbank, Browser), ist aber als normales Node.js-Modul implementiert.

Ein Service besteht aus:

- **JavaScript-Modul**: Die eigentliche Implementierung
- **TypeScript-Definitionen**: `.d.ts` Datei mit JSDoc-Dokumentation
- **Keywords**: Suchbegriffe für die Service-Discovery

### Zwei Basis-Tools

Die KI erhält nur zwei grundlegende Tools:

#### 1. `find_service`

Sucht nach Services anhand von Keywords und liefert die TypeScript-Definitionen.

```
find_service("github")
→ Liefert github.d.ts mit allen verfügbaren Methoden und Dokumentation

find_service("git")
→ Liefert alle Services mit dem Keyword "git" (z.B. github.d.ts, gitlab.d.ts)
```

Die Tool-Beschreibung enthält eine Liste aller verfügbaren Keywords mit der Anzahl der zugehörigen Services, damit die KI gezielt suchen kann und nicht unnötig viele Services lädt.

#### 2. `exec`

Führt JavaScript-Code in einer sicheren Sandbox aus. Die KI gibt an, welche Services sie verwenden möchte, und diese werden automatisch als globale Variablen bereitgestellt.

```javascript
// Beispiel: Alle Mitglieder einer GitHub-Organisation auflisten
const org = await github.getOrg("acme");
for (const member of org.members) {
  console.log(`${member.name} (${member.email})`);
}
```

Der Output von `console.log` wird als Ergebnis an die KI zurückgegeben.

## Architektur

### Service-Package Struktur

Ein Service ist ein normales npm-Package mit zusätzlichen Metadaten:

```json
{
  "name": "@ai-code-tool/github",
  "aiCodeTool": {
    "keywords": ["github", "git", "repository", "pr", "issues"],
    "types": "./types/index.d.ts",
    "main": "./dist/index.js"
  }
}
```

### Service Stack

Ein eigener Service Stack wird als Node-Package definiert:

```
my-ai-tools/
├── package.json          # Dependencies auf Runtime + Services
├── config.ts             # Service-Registrierung
└── node_modules/
    ├── @ai-code-tool/runtime
    ├── @ai-code-tool/github
    └── @ai-code-tool/filesystem
```

### Sichere Ausführungsumgebung

Code wird in einer isolierten Sandbox ausgeführt (`isolated-vm`), die:

- Keinen Zugriff auf das Host-Dateisystem hat
- Keinen Zugriff auf Netzwerk hat (außer über Services)
- Timeout- und Memory-Limits hat
- Nur explizit freigegebene Services nutzen kann

## Technische Entscheidungen

| Aspekt                | Entscheidung                                         |
| --------------------- | ---------------------------------------------------- |
| **Async/Await**       | Top-level `await` wird unterstützt                   |
| **State**             | Jeder `exec`-Aufruf startet mit frischem State       |
| **Output**            | `console.log` wird captured und zurückgegeben        |
| **Authentifizierung** | Services lesen Credentials aus Environment-Variablen |
| **Versionierung**     | Keine spezielle Versionierung – normale npm-Semantik |

## Beispiel-Workflow

**1. KI erhält eine Aufgabe:**

> "Liste alle offenen PRs im Repository acme/webapp und zeige, welche älter als 7 Tage sind"

**2. KI sucht passenden Service:**

```
find_service("github")
```

**3. KI erhält TypeScript-Definitionen:**

```typescript
declare const github: {
  /**
   * Listet alle Pull Requests eines Repositories
   * @param owner - Repository-Owner
   * @param repo - Repository-Name
   * @param state - Filter: 'open' | 'closed' | 'all'
   */
  listPullRequests(
    owner: string,
    repo: string,
    state?: string
  ): Promise<PullRequest[]>;
  // ...
};
```

**4. KI schreibt und führt Code aus:**

```javascript
const prs = await github.listPullRequests("acme", "webapp", "open");
const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

for (const pr of prs) {
  const age = Date.now() - new Date(pr.createdAt).getTime();
  const days = Math.floor(age / (24 * 60 * 60 * 1000));

  if (age > sevenDaysAgo) {
    console.log(`#${pr.number}: ${pr.title} (${days} Tage alt)`);
  }
}
```

**5. KI erhält Ergebnis:**

```
#142: Fix login bug (12 Tage alt)
#138: Update dependencies (9 Tage alt)
```

## Vorteile gegenüber MCP

| MCP                                | AI Code Tool                             |
| ---------------------------------- | ---------------------------------------- |
| 1 Tool-Call pro Operation          | Beliebig viele Operationen pro exec      |
| Kein State zwischen Calls          | Variablen innerhalb eines exec           |
| Viele Tool-Definitionen im Kontext | Nur benötigte Services laden             |
| Einfache sequentielle Logik        | Schleifen, Bedingungen, Transformationen |
| Vollständige Daten als Response    | Gefilterte Ausgabe via console.log       |
