> Gibt es in Javascript die Möglichkeit, ein Javascript von einem User in einer Gesicherten Umgebung auszuführen? Ich möchte gerne ein Script (als String hochgeladen) von einem User ausführen, möchte aber die Imports einschränken, z.B. darf er nur mein internes Module "./services.js" importieren und nutzen, nicht aber irgend einen anderen Import (z.B. node modules usw, es sei denn ich erlaube sie explizit)

Ja, es gibt mehrere Möglichkeiten, JavaScript-Code von Benutzern in einer gesicherten Umgebung (Sandbox) auszuführen. Hier sind die wichtigsten Ansätze:

## 1. **Node.js VM Module** (Basis-Lösung)

Das eingebaute `vm` Module bietet grundlegende Isolation, hat aber Limitierungen:

```javascript
const vm = require("vm");
const fs = require("fs");

// Dein internes Modul
const services = {
  getData: () => "Sichere Daten",
  calculate: (a, b) => a + b,
};

// Sandbox-Context erstellen
const sandbox = {
  console: console,
  services: services,
  // Nur erlaubte Funktionen/Module hier
};

// User-Code ausführen
const userCode = `
  console.log(services.getData());
  const result = services.calculate(5, 3);
  console.log('Ergebnis:', result);
`;

try {
  vm.createContext(sandbox);
  vm.runInContext(userCode, sandbox, {
    timeout: 1000, // Timeout in ms
    displayErrors: true,
  });
} catch (err) {
  console.error("Fehler beim Ausführen:", err);
}
```

⚠️ **Wichtig**: Das native `vm` Module ist NICHT komplett sicher gegen Break-outs!

## 2. **Isolated-VM** (Empfohlen für Production)

Eine sicherere Alternative mit echter Isolation:

```bash
npm install isolated-vm
```

```javascript
const ivm = require("isolated-vm");

async function runUserCode(userCode) {
  // Neue Isolate erstellen
  const isolate = new ivm.Isolate({ memoryLimit: 128 });
  const context = await isolate.createContext();

  // Globale Objekte registrieren
  const jail = context.global;
  await jail.set("global", jail.derefInto());

  // Deine Services als Proxy bereitstellen
  await jail.set(
    "services",
    new ivm.Reference({
      getData: () => "Sichere Daten",
      calculate: (a, b) => a + b,
    })
  );

  // Console für Debugging
  await jail.set(
    "log",
    new ivm.Callback((...args) => {
      console.log(...args);
    })
  );

  // User-Code ausführen
  const hostile = await isolate.compileScript(userCode);
  const result = await hostile.run(context, {
    timeout: 1000,
    release: true,
  });

  return result;
}

// Verwendung
const userCode = `
  log(services.getData());
  services.calculate(10, 20);
`;

runUserCode(userCode).then((result) => {
  console.log("Ergebnis:", result);
});
```

## 3. **QuickJS-Emscripten** (Browser & Node.js)

QuickJS bietet eine JavaScript-Engine in WebAssembly:

```bash
npm install quickjs-emscripten
```

```javascript
import { getQuickJS } from "quickjs-emscripten";

async function runSandboxed(userCode) {
  const QuickJS = await getQuickJS();
  const vm = QuickJS.newContext();

  // Services bereitstellen
  const services = {
    getData: () => "Sichere Daten",
    calculate: (a, b) => a + b,
  };

  // Services in VM registrieren
  const servicesHandle = vm.newObject();

  const getDataFn = vm.newFunction("getData", () => {
    return vm.newString("Sichere Daten");
  });
  vm.setProp(servicesHandle, "getData", getDataFn);

  const calculateFn = vm.newFunction("calculate", (a, b) => {
    return vm.newNumber(vm.getNumber(a) + vm.getNumber(b));
  });
  vm.setProp(servicesHandle, "calculate", calculateFn);

  vm.setProp(vm.global, "services", servicesHandle);

  // Code ausführen
  const result = vm.evalCode(userCode);

  if (result.error) {
    const error = vm.dump(result.error);
    result.error.dispose();
    throw new Error(error);
  }

  const value = vm.dump(result.value);
  result.value.dispose();

  // Cleanup
  vm.dispose();

  return value;
}
```

## 4. **Custom Sandbox mit Proxy** (Einfache Lösung)

Für einfachere Fälle kannst du auch einen eigenen Sandbox-Ansatz mit Proxies bauen:

```javascript
function createSandbox(allowedModules) {
  return new Proxy(
    {},
    {
      has: () => true,
      get: (target, key) => {
        if (key === "services") return allowedModules.services;
        if (key === "console") return console;
        // Alle anderen Zugriffe blockieren
        throw new Error(`Zugriff auf '${String(key)}' nicht erlaubt`);
      },
      set: () => {
        throw new Error("Schreibzugriff nicht erlaubt");
      },
    }
  );
}

function executeInSandbox(code, sandbox) {
  const func = new Function(
    "sandbox",
    `
    with (sandbox) {
      ${code}
    }
  `
  );
  return func(sandbox);
}

// Verwendung
const sandbox = createSandbox({
  services: {
    getData: () => "Sichere Daten",
    calculate: (a, b) => a + b,
  },
});

try {
  executeInSandbox(
    `
    console.log(services.getData());
    const result = services.calculate(5, 10);
    console.log('Ergebnis:', result);
  `,
    sandbox
  );
} catch (err) {
  console.error("Fehler:", err);
}
```

## Sicherheits-Best-Practices:

1. **Timeouts setzen**: Verhindere Endlosschleifen
2. **Memory Limits**: Begrenze Speichernutzung
3. **Keine eval() oder Function() in Production** ohne zusätzliche Sicherheitsmaßnahmen
4. **Input-Validierung**: Prüfe User-Code vor Ausführung
5. **Whitelist-Ansatz**: Erlaube nur explizit freigegebene Funktionen
6. **Isolation**: Nutze separate Prozesse/Worker wenn möglich
7. **CSP Headers**: Im Browser Content Security Policy nutzen

## Empfehlung:

Für Production-Umgebungen empfehle ich **isolated-vm** oder **QuickJS**, da diese echte Isolation bieten. Das native `vm` Module von Node.js ist bekannt dafür, dass es umgangen werden kann und sollte nur für vertrauenswürdigen Code verwendet werden.

> Das letzte würde mir theoretisch reichen. Ist das komplett sicher?

**Nein, die Custom Sandbox mit Proxy ist NICHT komplett sicher!** ⚠️

Diese Lösung hat mehrere kritische Sicherheitslücken:

## Hauptprobleme:

### 1. **`with` Statement ist unsicher**

```javascript
// User kann ausbrechen:
const maliciousCode = `
  this.constructor.constructor('return process')().exit()
`;
```

### 2. **Prototype Chain Zugriff**

```javascript
// User kann über Prototypes an globale Objekte:
const maliciousCode = `
  services.constructor.constructor('return this')().process.exit()
  // oder
  ({}).__proto__.constructor.constructor('return process')()
`;
```

### 3. **Function Constructor Escape**

```javascript
// Zugriff auf den globalen Scope:
const maliciousCode = `
  const GlobalThis = [].constructor.constructor('return this')();
  GlobalThis.process.mainModule.require('fs').writeFileSync('/etc/passwd', 'hacked');
`;
```

### 4. **Symbol und WeakMap Bypasses**

```javascript
// Proxies können umgangen werden:
const maliciousCode = `
  const sym = Symbol.for('nodejs.util.inspect.custom');
  services[sym] = () => console.log(process);
`;
```

## Warum ist es unsicher?

- `new Function()` ist praktisch `eval()` mit anderem Namen
- JavaScript's dynamische Natur macht es schwer, alle Escape-Routen zu blockieren
- `with` Statement gibt Zugriff auf die Scope Chain
- Prototype Pollution ist möglich

## Was wäre wirklich sicher?

### Option 1: **Isolated-VM** (Empfohlen)

```javascript
const ivm = require("isolated-vm");

async function secureSandbox(userCode) {
  const isolate = new ivm.Isolate({
    memoryLimit: 8, // 8 MB
    inspector: false, // Kein debugging
  });

  const context = await isolate.createContext();
  const jail = context.global;

  // NUR spezifische Funktionen freigeben
  await jail.set(
    "services",
    new ivm.Reference({
      getData: () => "safe data",
    })
  );

  try {
    const hostile = await isolate.compileScript(userCode);
    return await hostile.run(context, {
      timeout: 100, // 100ms timeout
    });
  } finally {
    isolate.dispose();
  }
}
```

### Option 2: **Worker Threads** (Mittlere Sicherheit)

```javascript
// worker.js
const { parentPort, workerData } = require("worker_threads");
const vm = require("vm");

const sandbox = {
  services: workerData.services,
};

try {
  const result = vm.runInNewContext(workerData.code, sandbox, {
    timeout: 100,
    breakOnSigint: true,
  });
  parentPort.postMessage({ result });
} catch (error) {
  parentPort.postMessage({ error: error.message });
}

// main.js
const { Worker } = require("worker_threads");

function runInWorker(code) {
  return new Promise((resolve, reject) => {
    const worker = new Worker("./worker.js", {
      workerData: {
        code,
        services: { getData: () => "safe" },
      },
    });

    worker.on("message", (data) => {
      if (data.error) reject(data.error);
      else resolve(data.result);
    });

    // Kill worker nach 1 Sekunde
    setTimeout(() => worker.terminate(), 1000);
  });
}
```

### Option 3: **Separater Prozess** (Höchste Sicherheit)

```javascript
const { spawn } = require("child_process");

function runInProcess(code) {
  const child = spawn("node", ["--no-warnings"], {
    stdio: ["pipe", "pipe", "pipe"],
    env: {}, // Leere Environment
    cwd: "/tmp/sandbox", // Isoliertes Verzeichnis
    uid: 1001, // Unprivilegierter User (Linux)
    gid: 1001,
  });

  child.stdin.write(`
    const services = { getData: () => "safe" };
    ${code}
  `);
  child.stdin.end();

  // Timeout
  setTimeout(() => child.kill("SIGKILL"), 1000);

  return new Promise((resolve, reject) => {
    let output = "";
    child.stdout.on("data", (data) => (output += data));
    child.on("exit", () => resolve(output));
  });
}
```

## Fazit:

Die Proxy-Lösung ist nur für:

- Demos und Prototypen
- Vollständig vertrauenswürdigen Code
- Lern-/Testzwecke

Für Production IMMER:

- **Isolated-VM** (beste Balance)
- **QuickJS** (WebAssembly-basiert)
- **Separate Prozesse** mit Linux-Namespaces/Docker
- **WebAssembly Sandboxes** (Wasmtime, Wasmer)

**Regel**: Wenn du User-generierten Code ausführst, gehe IMMER vom schlimmsten Fall aus!
