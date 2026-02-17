import * as crypto from "node:crypto";
import * as http from "node:http";
import { URL } from "node:url";
import { exec } from "node:child_process";
import type { AsanaTokens } from "../types/asana-api.js";
import { storeTokens } from "./token-store.js";

const ASANA_AUTHORIZE_URL = "https://app.asana.com/-/oauth_authorize";
const ASANA_TOKEN_URL = "https://app.asana.com/-/oauth_token";

// ── PKCE helpers ─────────────────────────────────────────────────────

function generateCodeVerifier(): string {
  return crypto.randomBytes(96).toString("base64url");
}

function generateCodeChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

function generateState(): string {
  return crypto.randomBytes(32).toString("base64url");
}

// ── Open browser (macOS / Linux / Windows) ───────────────────────────

function openBrowser(url: string): void {
  const cmd =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "start"
        : "xdg-open";
  exec(`${cmd} "${url}"`);
}

// ── Token exchange ───────────────────────────────────────────────────

async function exchangeCode(params: {
  clientId: string;
  code: string;
  redirectUri: string;
  codeVerifier: string;
  clientSecret?: string;
}): Promise<AsanaTokens> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: params.clientId,
    code: params.code,
    redirect_uri: params.redirectUri,
    code_verifier: params.codeVerifier,
  });

  if (params.clientSecret) {
    body.set("client_secret", params.clientSecret);
  }

  const response = await fetch(ASANA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Token exchange failed (${response.status}): ${errorBody}`
    );
  }

  const data = (await response.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    token_type: string;
  };

  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + data.expires_in * 1000,
    client_id: params.clientId,
    token_type: data.token_type,
  };
}

// ── Main OAuth flow ──────────────────────────────────────────────────

export interface OAuthOptions {
  clientId: string;
  clientSecret?: string;
  port?: number;
}

export async function runOAuthFlow(
  options: OAuthOptions
): Promise<AsanaTokens> {
  const { clientId, clientSecret } = options;
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = generateState();

  return new Promise<AsanaTokens>((resolve, reject) => {
    const server = http.createServer();
    let resolved = false;

    // Time out after 5 minutes
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        server.close();
        reject(new Error("OAuth flow timed out after 5 minutes"));
      }
    }, 5 * 60 * 1000);

    server.on("request", async (req, res) => {
      if (resolved) return;

      const url = new URL(req.url ?? "/", `http://localhost`);

      if (url.pathname !== "/callback") {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const receivedState = url.searchParams.get("state");
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error");

      if (error) {
        resolved = true;
        clearTimeout(timeout);
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(errorPage(error));
        server.close();
        reject(new Error(`OAuth error: ${error}`));
        return;
      }

      if (receivedState !== state) {
        resolved = true;
        clearTimeout(timeout);
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(errorPage("State mismatch — possible CSRF attack"));
        server.close();
        reject(new Error("OAuth state mismatch"));
        return;
      }

      if (!code) {
        resolved = true;
        clearTimeout(timeout);
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(errorPage("No authorization code received"));
        server.close();
        reject(new Error("No authorization code"));
        return;
      }

      try {
        const port = (server.address() as { port: number }).port;
        const tokens = await exchangeCode({
          clientId,
          code,
          redirectUri: `http://localhost:${port}/callback`,
          codeVerifier,
          clientSecret,
        });

        // Fetch user email for keychain account name
        let account = "default";
        try {
          const meRes = await fetch("https://app.asana.com/api/1.0/users/me", {
            headers: { Authorization: `Bearer ${tokens.access_token}` },
          });
          if (meRes.ok) {
            const me = (await meRes.json()) as { data: { email?: string } };
            if (me.data.email) account = me.data.email;
          }
        } catch {
          // Use default account name
        }

        await storeTokens(tokens, account);

        resolved = true;
        clearTimeout(timeout);
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(successPage());
        server.close();
        resolve(tokens);
      } catch (err) {
        resolved = true;
        clearTimeout(timeout);
        res.writeHead(500, { "Content-Type": "text/html" });
        res.end(errorPage(String(err)));
        server.close();
        reject(err);
      }
    });

    // Listen on requested port or random available port
    server.listen(options.port ?? 0, "127.0.0.1", () => {
      const port = (server.address() as { port: number }).port;
      const redirectUri = `http://localhost:${port}/callback`;

      const authUrl = new URL(ASANA_AUTHORIZE_URL);
      authUrl.searchParams.set("client_id", clientId);
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("state", state);
      authUrl.searchParams.set("code_challenge", codeChallenge);
      authUrl.searchParams.set("code_challenge_method", "S256");

      console.error(
        `\nOpening browser for Asana authorization...\n` +
          `If the browser doesn't open, visit:\n${authUrl.toString()}\n`
      );

      openBrowser(authUrl.toString());
    });
  });
}

// ── HTML responses ───────────────────────────────────────────────────

function successPage(): string {
  return `<!DOCTYPE html>
<html><head><title>Asana Authorization</title>
<style>body{font-family:system-ui;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#f8f9fa}
.card{background:#fff;padding:2rem;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.1);text-align:center;max-width:400px}
h1{color:#2ea44f;font-size:1.5rem}p{color:#666}</style></head>
<body><div class="card"><h1>Authorization Successful</h1>
<p>You can close this window and return to the terminal.</p></div></body></html>`;
}

function errorPage(error: string): string {
  return `<!DOCTYPE html>
<html><head><title>Asana Authorization Error</title>
<style>body{font-family:system-ui;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background:#f8f9fa}
.card{background:#fff;padding:2rem;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.1);text-align:center;max-width:400px}
h1{color:#d73a49;font-size:1.5rem}p{color:#666}</style></head>
<body><div class="card"><h1>Authorization Failed</h1>
<p>${error}</p></div></body></html>`;
}
