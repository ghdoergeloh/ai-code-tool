/**
 * Test script demonstrating the AI Code Tool runtime.
 */
import { createRuntime } from "@ai-code-tool/runtime";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("=== AI Code Tool - Example Test ===\n");

  // Create runtime with our services
  const runtime = createRuntime({
    services: ["@ai-code-tool/echo", "@ai-code-tool/filesystem"],
    timeout: 10000,
  });

  // Initialize the runtime
  console.log("Initializing runtime...");
  await runtime.initialize(path.resolve(__dirname, ".."));

  // Show loaded services
  console.log("\nLoaded services:");
  for (const service of runtime.getLoadedServices()) {
    console.log(`  - ${service.shortName} (${service.keywords.join(", ")})`);
  }

  // Show keyword stats
  console.log("\nKeyword index:");
  for (const entry of runtime.getKeywordStats()) {
    console.log(`  - ${entry.keyword}: ${entry.count} service(s)`);
  }

  // Show tool definitions
  console.log("\nTool definitions:");
  const tools = runtime.getToolDefinitions();
  for (const tool of tools) {
    console.log(`  - ${(tool as { name: string }).name}`);
  }

  // Test find_service
  console.log("\n--- Test: find_service('echo') ---");
  const findResult = runtime.findService("echo");
  console.log(`Found ${findResult.services.length} service(s):`);
  for (const service of findResult.services) {
    console.log(`  - ${service.name}`);
    console.log(`    Keywords: ${service.keywords.join(", ")}`);
    console.log(
      `    Types (first 200 chars): ${service.types.slice(0, 200)}...`
    );
  }

  // Test exec with echo service
  console.log("\n--- Test: exec (echo service) ---");
  const echoResult = await runtime.exec(
    `
    const msg = echo.echo("Hello from AI Code Tool!");
    console.log(msg);
    
    const reversed = echo.reverse("Hello");
    console.log("Reversed:", reversed);
    
    const repeated = echo.repeat("Hi", 3);
    console.log("Repeated:", repeated);
    
    console.log("Length of 'test':", echo.length("test"));
    `,
    ["echo"]
  );

  console.log("Output:");
  console.log(echoResult.output);
  if (echoResult.error) {
    console.log("Error:", echoResult.error);
  }

  // Test exec with filesystem service
  console.log("\n--- Test: exec (filesystem service) ---");
  const fsResult = await runtime.exec(
    `
    // Check if package.json exists
    const exists = await filesystem.exists("package.json");
    console.log("package.json exists:", exists);
    
    // List the current directory
    const entries = await filesystem.listDir(".");
    console.log("\\nDirectory contents:");
    for (const entry of entries) {
      const type = entry.type === "directory" ? "[DIR]" : "[FILE]";
      console.log(\`  \${type} \${entry.name}\`);
    }
    `,
    ["filesystem"]
  );

  console.log("Output:");
  console.log(fsResult.output);
  if (fsResult.error) {
    console.log("Error:", fsResult.error);
  }

  // Test exec with both services
  console.log("\n--- Test: exec (both services) ---");
  const bothResult = await runtime.exec(
    `
    // Read package.json and transform the name
    const content = await filesystem.readFile("package.json");
    const pkg = JSON.parse(content);
    
    console.log("Package name:", pkg.name);
    console.log("Reversed name:", echo.reverse(pkg.name));
    console.log("Uppercase name:", echo.toUpperCase(pkg.name));
    `,
    ["echo", "filesystem"]
  );

  console.log("Output:");
  console.log(bothResult.output);
  if (bothResult.error) {
    console.log("Error:", bothResult.error);
  }

  // Test handleToolCall (simulating AI tool calls)
  console.log("\n--- Test: handleToolCall (simulating AI) ---");

  // AI calls find_service
  const toolResult1 = await runtime.handleToolCall("find_service", {
    keyword: "test",
  });
  console.log(
    "find_service('test') found:",
    (toolResult1 as { services: unknown[] }).services.length,
    "service(s)"
  );

  // AI calls exec
  const toolResult2 = await runtime.handleToolCall("exec", {
    code: `
      console.log("AI executing code!");
      const upper = echo.toUpperCase("hello world");
      console.log("Result:", upper);
    `,
    services: ["echo"],
  });
  console.log("exec result:");
  console.log((toolResult2 as { output: string }).output);

  // Test error handling
  console.log("\n--- Test: Error handling ---");
  const errorResult = await runtime.exec(
    `
    // This will throw an error
    throw new Error("Test error from sandbox");
    `,
    ["echo"]
  );
  console.log("Error result:", errorResult.error);

  console.log("\n=== All tests completed ===");
}

main().catch(console.error);
