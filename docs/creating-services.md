# Creating Services

This guide walks you through creating a new service for AI Code Tool.

## Overview

A service is a Node.js package that exposes functionality to AI models through the `exec` tool. Services are discovered via the `aiCodeTool` keywords field in package.json.

## Quick Start

### 1. Create the Package Structure

```bash
mkdir -p packages/services/my-service/src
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
  "aiCodeTool": ["myservice", "custom", "example"],
  "keywords": ["ai-code-tool", "service"],
  "devDependencies": {
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}
```

**Key fields:**

| Field        | Description                                          |
| ------------ | ---------------------------------------------------- |
| `main`       | Standard npm field - path to compiled JavaScript     |
| `types`      | Standard npm field - path to TypeScript declarations |
| `aiCodeTool` | **Array of keywords** for service discovery          |

The `aiCodeTool` field:

- Identifies the package as an AI Code Tool service
- Contains keywords used by `find_service` for discovery
- Should include terms that describe what the service does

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

**Important:** `declaration: true` generates `.d.ts` files with JSDoc comments preserved.

### 4. Implement the Service with JSDoc

Create `src/index.ts` with comprehensive JSDoc documentation:

```typescript
/**
 * My Service - A brief description of what this service does.
 *
 * @example
 * const result = await myService.doSomething("input");
 * console.log(result);
 */
const myService = {
  /**
   * Does something useful.
   * @param input - Description of the input parameter
   * @returns Description of what is returned
   *
   * @example
   * const result = await myService.doSomething("hello");
   * console.log(result); // "processed: hello"
   */
  async doSomething(input: string): Promise<string> {
    return `processed: ${input}`;
  },

  /**
   * Another method with multiple parameters.
   * @param a - First number
   * @param b - Second number
   * @returns The sum of a and b
   */
  add(a: number, b: number): number {
    return a + b;
  },
};

export default myService;
```

**JSDoc best practices:**

- Add a module-level JSDoc comment explaining the service
- Include `@example` tags showing typical usage
- Document all parameters with `@param`
- Document return values with `@returns`
- Use clear, descriptive method names

### 5. Add to MCP Server

Update `packages/mcp-server/src/index.ts`:

```typescript
const runtime = createRuntime({
  services: [
    "@ai-code-tool/echo",
    "@ai-code-tool/filesystem",
    "@ai-code-tool/my-service", // Add your service
  ],
  timeout: 30000,
});
```

### 6. Build and Test

```bash
# From project root
pnpm install
pnpm build
pnpm test
```

## Choosing Keywords

Keywords help the AI find your service. Choose keywords that:

- Describe the service's domain (e.g., `"database"`, `"http"`, `"email"`)
- Include common synonyms (e.g., `"db"` for database)
- Are specific enough to avoid false matches
- Include the service name itself

Example for a database service:

```json
"aiCodeTool": ["database", "db", "sql", "query", "postgres"]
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

### Exported Interfaces

Export interfaces that are used in return types:

```typescript
/**
 * User information.
 */
export interface User {
  /** Unique identifier */
  id: string;
  /** Display name */
  name: string;
  /** Email address */
  email: string;
}

const userService = {
  /**
   * Gets a user by ID.
   * @param id - The user's unique identifier
   * @returns The user object
   */
  async getUser(id: string): Promise<User> {
    // Implementation...
  },
};

export default userService;
```

## Complete Example: Weather Service

**package.json:**

```json
{
  "name": "@ai-code-tool/weather",
  "version": "1.0.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc"
  },
  "aiCodeTool": ["weather", "forecast", "temperature", "climate"]
}
```

**src/index.ts:**

```typescript
/**
 * Weather information.
 */
export interface WeatherData {
  /** Location name */
  location: string;
  /** Temperature in Celsius */
  temperature: number;
  /** Humidity percentage */
  humidity: number;
  /** Weather description */
  description: string;
}

/**
 * Weather Service - Get weather information for any location.
 *
 * @example
 * const weather = await weather.getCurrent("London");
 * console.log(`Temperature: ${weather.temperature}°C`);
 */
const weatherService = {
  /**
   * Gets current weather for a location.
   * @param location - City name or coordinates
   * @returns Current weather data
   *
   * @example
   * const data = await weather.getCurrent("New York");
   * console.log(data.description);
   */
  async getCurrent(location: string): Promise<WeatherData> {
    const apiKey = process.env.WEATHER_API_KEY;
    if (!apiKey) {
      throw new Error("WEATHER_API_KEY not configured");
    }

    const response = await fetch(
      `https://api.weather.com/current?q=${encodeURIComponent(
        location
      )}&key=${apiKey}`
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

  /**
   * Gets weather forecast for upcoming days.
   * @param location - City name or coordinates
   * @param days - Number of days (1-7, default: 3)
   * @returns Array of daily forecasts
   */
  async getForecast(
    location: string,
    days: number = 3
  ): Promise<WeatherData[]> {
    // Implementation...
    return [];
  },
};

export default weatherService;
```

## Checklist

Before publishing your service:

- [ ] `package.json` has `aiCodeTool` array with relevant keywords
- [ ] `package.json` has standard `main` and `types` fields
- [ ] `tsconfig.json` has `declaration: true`
- [ ] Source code has comprehensive JSDoc comments
- [ ] All methods have `@param` and `@returns` documentation
- [ ] Examples are included in JSDoc
- [ ] Keywords are relevant and specific
- [ ] Error messages are descriptive
- [ ] Service builds without errors (`pnpm build`)
- [ ] Service is added to MCP server configuration
