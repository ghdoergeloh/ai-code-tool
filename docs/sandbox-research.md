# JavaScript Sandbox Research

This document summarizes research on secure JavaScript execution environments for running user-provided code.

## Overview

When executing user-provided JavaScript code, security is critical. Several approaches exist with varying levels of isolation and security guarantees.

## Approaches Evaluated

### 1. Node.js VM Module (Basic)

The built-in `vm` module provides basic isolation but has known security limitations.

```javascript
const vm = require("vm");

const sandbox = {
  console: console,
  services: myServices,
};

vm.createContext(sandbox);
vm.runInContext(userCode, sandbox, { timeout: 1000 });
```

**Limitations:**

- NOT completely secure against sandbox escapes
- Prototype chain access possible
- Known bypass techniques exist

### 2. Isolated-VM (Recommended for Production)

Provides true V8 isolate separation with strong security guarantees.

```javascript
const ivm = require("isolated-vm");

const isolate = new ivm.Isolate({ memoryLimit: 128 });
const context = await isolate.createContext();

// Inject services via References
await jail.set("services", new ivm.Reference({ ... }));

const script = await isolate.compileScript(userCode);
await script.run(context, { timeout: 1000 });
```

**Advantages:**

- True memory isolation
- Configurable memory limits
- Timeout support
- No prototype chain access to host

**Disadvantages:**

- Complex async handling with References
- Native module (requires compilation)

### 3. QuickJS-Emscripten (WebAssembly)

JavaScript engine compiled to WebAssembly for browser and Node.js.

```javascript
import { getQuickJS } from "quickjs-emscripten";

const QuickJS = await getQuickJS();
const vm = QuickJS.newContext();
// Register functions, execute code
vm.dispose();
```

**Advantages:**

- Works in browser and Node.js
- Strong isolation via WebAssembly
- No native compilation needed

### 4. Proxy-based Sandbox (Not Secure)

Custom sandbox using JavaScript Proxies - **NOT RECOMMENDED** for untrusted code.

**Known vulnerabilities:**

- `with` statement bypasses
- Prototype chain access
- Function constructor escapes
- Symbol and WeakMap bypasses

## Security Considerations

### Known Attack Vectors

1. **Prototype Chain Access**

   ```javascript
   services.constructor.constructor("return this")().process.exit();
   ```

2. **Function Constructor Escape**

   ```javascript
   [].constructor.constructor("return this")().process;
   ```

3. **`with` Statement Exploits**
   ```javascript
   this.constructor.constructor("return process")();
   ```

### Best Practices

1. **Timeouts** - Prevent infinite loops
2. **Memory Limits** - Prevent memory exhaustion
3. **Whitelist Approach** - Only allow explicitly permitted APIs
4. **Input Validation** - Validate code before execution
5. **Process Isolation** - Use separate processes/workers when possible

## Chosen Approach

For AI Code Tool, we use Node.js `vm` module because:

1. **Trusted Code Source** - Code is AI-generated, not arbitrary user input
2. **Simplicity** - No native dependencies
3. **Async Support** - Works well with async/await
4. **Sufficient for Use Case** - AI models don't intentionally try to escape

For production deployments with untrusted code, upgrade to:

- `isolated-vm` with proper async handling
- Separate processes/containers
- WebAssembly-based sandboxes

## References

- [Node.js VM Module](https://nodejs.org/api/vm.html)
- [isolated-vm](https://github.com/laverdet/isolated-vm)
- [quickjs-emscripten](https://github.com/aspect-build/aspect-cli)
