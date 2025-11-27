# Creating Services

This guide walks you through creating a new service for AI Code Tool.

## Overview

A service is a Node.js package that exposes functionality to AI models through the `exec` tool. Services are discovered via keywords and their TypeScript definitions are provided to the AI for understanding available methods.

## Quick Start

### 1. Create the Package Structure

```bash
mkdir -p packages/services/my-service/{src,types}
cd packages/services/my-service
```

### 2. Create package.json

```json
{
  "name": "@ai-code-tool/my-service",
  "version": "1.0.0",
  "type": "module",
  "description": "My custom service for AI Code Tool",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "aiCodeTool": {
    "keywords": ["myservice", "custom"],
    "types": "./types/index.d.ts",
    "main": "./dist/index.js"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}
```

**Important fields:**

| Field | Description |
|-------|-------------|
| `aiCodeTool.keywords` | Keywords for service discovery (used by `find_service`) |
| `aiCodeTool.types` | Path to TypeScript definitions (shown to AI) |
| `aiCodeTool.main` | Path to compiled JavaScript implementation |

### 3. Create tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "declaration": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### 4. Create TypeScript Definitions

Create `types/index.d.ts` with JSDoc documentation:

```typescript
/**
 * My Service - A brief description of what this service does.
 *
 * @example
 * // Basic usage example
 * const result = await myService.doSomething("input");
 * console.log(result);
 */
declare const myService: {
  /**
   * Does something useful.
   * @param input - Description of the input parameter
   * @returns Description of what is returned
   *
   * @example
   * const result = await myService.doSomething("hello");
   * console.log(result); // "processed: hello"
   */
  doSomething(input: string): Promise<string>;

  /**
   * Another method with multiple parameters.
   * @param a - First number
   * @param b - Second number
   * @returns The sum of a and b
   */
  add(a: number, b: number): number;
};

export = myService;
```

**Best practices for type definitions:**

- Add a module-level JSDoc comment explaining what the service does
- Include `@example` tags showing typical usage
- Document all parameters with `@param`
- Document return values with `@returns`
- Use clear, descriptive method names

### 5. Implement the Service

Create `src/index.ts`:

```typescript
const myService = {
  async doSomething(input: string): Promise<string> {
    // Your implementation here
    return `processed: ${input}`;
  },

  add(a: number, b: number): number {
    return a + b;
  },
};

export default myService;
```

### 6. Add to Workspace

Add your service to `pnpm-workspace.yaml` if not already covered:

```yaml
packages:
  - "packages/runtime"
  - "packages/services/*"  # This covers all services
  - "packages/mcp-server"
  - "example"
```

### 7. Add to MCP Server

Update `packages/mcp-server/src/index.ts` to include your service:

```typescript
const runtime = createRuntime({
  services: [
    "@ai-code-tool/echo",
    "@ai-code-tool/filesystem",
    "@ai-code-tool/my-service",  // Add your service
  ],
  timeout: 30000,
});
```

### 8. Build and Test

```bash
# From project root
pnpm install
pnpm build

# Test with the example
pnpm test
```

## Advanced Topics

### Async Methods

All service methods can be async. The sandbox supports top-level await:

```typescript
const myService = {
  async fetchData(url: string): Promise<object> {
    const response = await fetch(url);
    return response.json();
  },
};
```

### Environment Variables

Services can read configuration from environment variables:

```typescript
const apiKey = process.env.MY_SERVICE_API_KEY;

const myService = {
  async callApi(): Promise<string> {
    if (!apiKey) {
      throw new Error("MY_SERVICE_API_KEY environment variable not set");
    }
    // Use apiKey...
  },
};
```

### Error Handling

Throw descriptive errors that help the AI understand what went wrong:

```typescript
const myService = {
  async getUser(id: string): Promise<User> {
    if (!id) {
      throw new Error("User ID is required");
    }
    
    const user = await database.findUser(id);
    if (!user) {
      throw new Error(`User not found: ${id}`);
    }
    
    return user;
  },
};
```

### Complex Types

For complex return types, define interfaces in your type definitions:

```typescript
// types/index.d.ts

interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface ListUsersOptions {
  limit?: number;
  offset?: number;
  filter?: string;
}

declare const userService: {
  /**
   * Gets a user by ID.
   * @param id - The user's unique identifier
   * @returns The user object
   * @throws Error if user not found
   */
  getUser(id: string): Promise<User>;

  /**
   * Lists all users with optional filtering.
   * @param options - Pagination and filter options
   * @returns Array of users
   */
  listUsers(options?: ListUsersOptions): Promise<User[]>;
};

export = userService;
```

### Choosing Good Keywords

Keywords help the AI find your service. Choose keywords that:

- Describe the service's domain (e.g., "database", "http", "email")
- Include common synonyms (e.g., "db" for database)
- Are specific enough to avoid false matches
- Include the service name itself

Example for a database service:
```json
"keywords": ["database", "db", "sql", "query", "postgres"]
```

## Example: Weather Service

Here's a complete example of a weather service:

**package.json:**
```json
{
  "name": "@ai-code-tool/weather",
  "version": "1.0.0",
  "type": "module",
  "aiCodeTool": {
    "keywords": ["weather", "forecast", "temperature"],
    "types": "./types/index.d.ts",
    "main": "./dist/index.js"
  }
}
```

**types/index.d.ts:**
```typescript
/**
 * Weather Service - Get weather information for any location.
 *
 * @example
 * const weather = await weather.getCurrent("London");
 * console.log(`Temperature: ${weather.temperature}°C`);
 */

interface WeatherData {
  location: string;
  temperature: number;
  humidity: number;
  description: string;
}

declare const weather: {
  /**
   * Gets current weather for a location.
   * @param location - City name or coordinates
   * @returns Current weather data
   */
  getCurrent(location: string): Promise<WeatherData>;

  /**
   * Gets weather forecast for the next days.
   * @param location - City name or coordinates
   * @param days - Number of days (1-7)
   * @returns Array of daily forecasts
   */
  getForecast(location: string, days?: number): Promise<WeatherData[]>;
};

export = weather;
```

**src/index.ts:**
```typescript
interface WeatherData {
  location: string;
  temperature: number;
  humidity: number;
  description: string;
}

const weatherService = {
  async getCurrent(location: string): Promise<WeatherData> {
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      throw new Error("WEATHER_API_KEY not configured");
    }

    const response = await fetch(
      `https://api.weather.com/current?q=${encodeURIComponent(location)}&key=${apiKey}`
    );

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();
    return {
      location: data.location.name,
      temperature: data.current.temp_c,
      humidity: data.current.humidity,
      description: data.current.condition.text,
    };
  },

  async getForecast(location: string, days: number = 3): Promise<WeatherData[]> {
    // Implementation...
  },
};

export default weatherService;
```

## Testing Your Service

Create a test script or use the example project:

```typescript
import { createRuntime } from "@ai-code-tool/runtime";

const runtime = createRuntime({
  services: ["@ai-code-tool/my-service"],
});

await runtime.initialize(process.cwd());

const result = await runtime.exec(
  `
  const result = await myService.doSomething("test");
  console.log(result);
  `,
  ["myService"]
);

console.log(result.output);
```

## Checklist

Before publishing your service:

- [ ] `package.json` has correct `aiCodeTool` configuration
- [ ] TypeScript definitions have JSDoc comments
- [ ] All methods have `@param` and `@returns` documentation
- [ ] Examples are included in JSDoc
- [ ] Keywords are relevant and specific
- [ ] Error messages are descriptive
- [ ] Service builds without errors
- [ ] Service works in the sandbox environment

