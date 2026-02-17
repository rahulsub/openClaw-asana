import type { AsanaTokens } from "../types/asana-api.js";
import { loadTokens, storeTokens, clearTokens } from "./token-store.js";

const ASANA_TOKEN_URL = "https://app.asana.com/-/oauth_token";
const REFRESH_BUFFER_MS = 5 * 60 * 1000; // 5 minutes before expiry

let currentTokens: AsanaTokens | null = null;
let refreshPromise: Promise<AsanaTokens> | null = null;

/**
 * Get a valid access token, refreshing if needed.
 * Returns null if no tokens are stored (user needs to authenticate).
 */
export async function getValidToken(): Promise<string | null> {
  if (!currentTokens) {
    currentTokens = await loadTokens();
    if (!currentTokens) return null;
  }

  if (currentTokens.expires_at - REFRESH_BUFFER_MS > Date.now()) {
    return currentTokens.access_token;
  }

  // Token is expired or about to expire — refresh
  // Deduplicate concurrent refresh attempts
  if (!refreshPromise) {
    refreshPromise = refreshTokens(currentTokens);
  }

  try {
    currentTokens = await refreshPromise;
    return currentTokens.access_token;
  } catch {
    // Refresh failed — clear tokens and signal re-auth needed
    currentTokens = null;
    await clearTokens();
    return null;
  } finally {
    refreshPromise = null;
  }
}

async function refreshTokens(tokens: AsanaTokens): Promise<AsanaTokens> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: tokens.client_id,
    refresh_token: tokens.refresh_token,
  });

  const response = await fetch(ASANA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(`Token refresh failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    token_type: string;
  };

  const newTokens: AsanaTokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + data.expires_in * 1000,
    client_id: tokens.client_id,
    token_type: data.token_type,
  };

  await storeTokens(newTokens);
  return newTokens;
}

/**
 * Force-reload tokens from storage (e.g., after initial auth flow).
 */
export function invalidateTokenCache(): void {
  currentTokens = null;
  refreshPromise = null;
}
