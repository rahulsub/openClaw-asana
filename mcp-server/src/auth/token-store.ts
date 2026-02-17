import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { AsanaTokens } from "../types/asana-api.js";

const SERVICE_NAME = "com.openclaw.asana-plugin";
const FALLBACK_DIR = path.join(os.homedir(), ".asana-clawd");
const FALLBACK_FILE = path.join(FALLBACK_DIR, "tokens.enc");

// ── Keytar (optional native dep) ─────────────────────────────────────

let keytar: typeof import("keytar") | null = null;

async function loadKeytar(): Promise<typeof import("keytar") | null> {
  if (keytar) return keytar;
  try {
    keytar = await import("keytar");
    return keytar;
  } catch {
    return null;
  }
}

// ── Encrypted-file fallback ──────────────────────────────────────────

function deriveKey(salt: Buffer): Buffer {
  const machineId = `${os.hostname()}:${os.userInfo().username}`;
  return crypto.scryptSync(machineId, salt, 32);
}

function encryptToFile(data: string): void {
  const salt = crypto.randomBytes(16);
  const key = deriveKey(salt);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const encrypted = Buffer.concat([
    cipher.update(data, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // Format: salt(16) | iv(12) | authTag(16) | ciphertext
  const combined = Buffer.concat([salt, iv, authTag, encrypted]);

  fs.mkdirSync(FALLBACK_DIR, { recursive: true, mode: 0o700 });
  fs.writeFileSync(FALLBACK_FILE, combined, { mode: 0o600 });
}

function decryptFromFile(): string | null {
  if (!fs.existsSync(FALLBACK_FILE)) return null;

  const combined = fs.readFileSync(FALLBACK_FILE);
  if (combined.length < 44) return null; // 16 + 12 + 16 minimum

  const salt = combined.subarray(0, 16);
  const iv = combined.subarray(16, 28);
  const authTag = combined.subarray(28, 44);
  const encrypted = combined.subarray(44);

  const key = deriveKey(salt);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  try {
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

// ── Public API ───────────────────────────────────────────────────────

export async function storeTokens(
  tokens: AsanaTokens,
  account: string = "default"
): Promise<void> {
  const json = JSON.stringify(tokens);
  const kt = await loadKeytar();

  if (kt) {
    try {
      await kt.setPassword(SERVICE_NAME, account, json);
      return;
    } catch {
      // Fall through to file-based storage
    }
  }

  encryptToFile(json);
}

export async function loadTokens(
  account: string = "default"
): Promise<AsanaTokens | null> {
  const kt = await loadKeytar();

  if (kt) {
    try {
      const raw = await kt.getPassword(SERVICE_NAME, account);
      if (raw) {
        const parsed = AsanaTokens.safeParse(JSON.parse(raw));
        if (parsed.success) return parsed.data;
      }
    } catch {
      // Fall through to file-based storage
    }
  }

  const raw = decryptFromFile();
  if (!raw) return null;

  try {
    const parsed = AsanaTokens.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function clearTokens(
  account: string = "default"
): Promise<void> {
  const kt = await loadKeytar();

  if (kt) {
    try {
      await kt.deletePassword(SERVICE_NAME, account);
    } catch {
      // Ignore
    }
  }

  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      fs.unlinkSync(FALLBACK_FILE);
    }
  } catch {
    // Ignore
  }
}
