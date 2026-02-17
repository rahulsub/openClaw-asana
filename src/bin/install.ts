#!/usr/bin/env node

/**
 * Interactive installer for the Asana MCP plugin.
 *
 * Steps:
 * 1. Prompt for Asana Client ID (from https://app.asana.com/0/my-apps)
 * 2. Optionally prompt for Client Secret (for non-PKCE fallback)
 * 3. Run OAuth 2.0 PKCE flow
 * 4. Verify authentication
 * 5. Register MCP server in Claude Code settings
 */

import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import * as readline from "node:readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

async function main(): Promise<void> {
  console.log("\n╔════════════════════════════════════════╗");
  console.log("║   Asana Plugin Installer for Claude    ║");
  console.log("╚════════════════════════════════════════╝\n");

  // Step 1: Get Client ID
  console.log("Step 1: Create an Asana app at https://app.asana.com/0/my-apps");
  console.log("        Set the redirect URI to: http://localhost:9876/callback\n");

  const clientId = await ask("Enter your Asana Client ID: ");
  if (!clientId) {
    console.error("Error: Client ID is required.");
    process.exit(1);
  }

  // Step 2: Optional Client Secret
  const clientSecret = await ask(
    "Enter your Client Secret (press Enter to skip for PKCE-only): "
  );

  // Step 3: Run OAuth flow
  console.log("\nStep 2: Authenticating with Asana...\n");

  // Dynamic import of the MCP server's auth module
  const { runOAuthFlow } = await import(
    "../../mcp-server/src/auth/oauth.js"
  );

  try {
    const tokens = await runOAuthFlow({
      clientId,
      clientSecret: clientSecret || undefined,
      port: 9876,
    });

    console.log("\nAuthentication successful!\n");

    // Step 4: Verify by fetching current user
    const meRes = await fetch("https://app.asana.com/api/1.0/users/me", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (meRes.ok) {
      const me = (await meRes.json()) as {
        data: { name: string; email: string };
      };
      console.log(`Logged in as: ${me.data.name} (${me.data.email})`);
    }

    // Step 5: Register MCP server in Claude Code settings
    console.log("\nStep 3: Registering MCP server...\n");

    const mpcServerDir = path.resolve(
      import.meta.dirname ?? __dirname,
      "../../mcp-server"
    );
    const serverCommand = "node";
    const serverArgs = [path.join(mpcServerDir, "dist/index.js")];

    const claudeConfigDir = path.join(os.homedir(), ".claude");
    const claudeConfigFile = path.join(claudeConfigDir, "settings.json");

    let settings: Record<string, unknown> = {};
    if (fs.existsSync(claudeConfigFile)) {
      try {
        settings = JSON.parse(fs.readFileSync(claudeConfigFile, "utf8"));
      } catch {
        // Start fresh
      }
    }

    const mcpServers = (settings.mcpServers ?? {}) as Record<
      string,
      unknown
    >;
    mcpServers.asana = {
      command: serverCommand,
      args: serverArgs,
    };
    settings.mcpServers = mcpServers;

    fs.mkdirSync(claudeConfigDir, { recursive: true });
    fs.writeFileSync(claudeConfigFile, JSON.stringify(settings, null, 2));
    console.log(`MCP server registered in ${claudeConfigFile}`);

    console.log("\n✓ Installation complete!");
    console.log("\nYou can now use Asana tools in Claude Code.");
    console.log(
      'Try: asana_auth_status to verify, or asana_list_workspaces to get started.\n'
    );
  } catch (err) {
    console.error(
      `\nAuthentication failed: ${err instanceof Error ? err.message : err}`
    );
    process.exit(1);
  } finally {
    rl.close();
  }
}

main();
