import { getValidToken } from "../auth/refresh.js";

const BASE_URL = "https://app.asana.com/api/1.0";
const MAX_RETRIES = 3;
const RATE_LIMIT_RPM = 150;

// ── Token bucket rate limiter ────────────────────────────────────────

class TokenBucket {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private capacity: number,
    private refillRate: number // tokens per ms
  ) {
    this.tokens = capacity;
    this.lastRefill = Date.now();
  }

  async acquire(): Promise<void> {
    this.refill();
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }
    // Wait for a token to become available
    const waitMs = (1 - this.tokens) / this.refillRate;
    await sleep(waitMs);
    this.refill();
    this.tokens -= 1;
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillRate);
    this.lastRefill = now;
  }
}

const bucket = new TokenBucket(RATE_LIMIT_RPM, RATE_LIMIT_RPM / 60_000);

// ── Helpers ──────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeError(message: string): string {
  return message.replace(/Bearer\s+[A-Za-z0-9/+=._-]+/gi, "Bearer [REDACTED]");
}

export class AsanaApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public asanaErrors?: unknown[]
  ) {
    super(sanitizeError(message));
    this.name = "AsanaApiError";
  }
}

// ── Core request function ────────────────────────────────────────────

interface RequestOptions {
  method?: string;
  body?: Record<string, unknown>;
  query?: Record<string, string | string[] | boolean | number | undefined>;
}

async function makeRequest<T>(
  path: string,
  options: RequestOptions = {},
  retryCount = 0
): Promise<T> {
  const token = await getValidToken();
  if (!token) {
    throw new AsanaApiError(
      "Not authenticated. Run the Asana installer to authenticate.",
      401
    );
  }

  await bucket.acquire();

  const url = new URL(`${BASE_URL}${path}`);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        url.searchParams.set(key, value.join(","));
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  let fetchBody: string | undefined;
  if (options.body) {
    headers["Content-Type"] = "application/json";
    fetchBody = JSON.stringify({ data: options.body });
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: options.method ?? "GET",
      headers,
      body: fetchBody,
    });
  } catch (err) {
    throw new AsanaApiError(
      `Cannot reach Asana API. Check your network connection. (${err})`,
      0
    );
  }

  // ── Rate limited ─────────────────────────────────────────────────
  if (response.status === 429 && retryCount < MAX_RETRIES) {
    const retryAfter = response.headers.get("Retry-After");
    const waitMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : 1000 * 2 ** retryCount;
    await sleep(waitMs);
    return makeRequest<T>(path, options, retryCount + 1);
  }

  // ── Server errors ────────────────────────────────────────────────
  if (response.status >= 500 && retryCount < 1) {
    await sleep(2000);
    return makeRequest<T>(path, options, retryCount + 1);
  }

  // ── Parse response ───────────────────────────────────────────────
  const text = await response.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    if (!response.ok) {
      throw new AsanaApiError(
        `Asana API error (${response.status}): ${text.slice(0, 200)}`,
        response.status
      );
    }
    return {} as T;
  }

  if (!response.ok) {
    const body = json as { errors?: Array<{ message: string }> };
    const errorMessage =
      body.errors?.map((e) => e.message).join("; ") ??
      `HTTP ${response.status}`;
    throw new AsanaApiError(
      `Asana API error: ${errorMessage}`,
      response.status,
      body.errors
    );
  }

  return json as T;
}

// ── Public API ───────────────────────────────────────────────────────

export async function asanaGet<T = unknown>(
  path: string,
  query?: RequestOptions["query"]
): Promise<T> {
  return makeRequest<T>(path, { query });
}

export async function asanaPost<T = unknown>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  return makeRequest<T>(path, { method: "POST", body });
}

export async function asanaPut<T = unknown>(
  path: string,
  body: Record<string, unknown>
): Promise<T> {
  return makeRequest<T>(path, { method: "PUT", body });
}

export async function asanaDelete<T = unknown>(path: string): Promise<T> {
  return makeRequest<T>(path, { method: "DELETE" });
}

// ── Pagination helper ────────────────────────────────────────────────

interface PagedResponse<T> {
  data: T[];
  next_page?: { offset: string; path: string; uri: string } | null;
}

export async function asanaGetAll<T = unknown>(
  path: string,
  query?: RequestOptions["query"],
  maxPages = 10
): Promise<T[]> {
  const results: T[] = [];
  let offset: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    const q = { ...query, ...(offset ? { offset } : {}) };
    const response = await asanaGet<PagedResponse<T>>(path, q);

    results.push(...response.data);

    if (!response.next_page?.offset) break;
    offset = response.next_page.offset;
  }

  return results;
}
