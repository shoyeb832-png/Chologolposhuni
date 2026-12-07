/**
 * End-to-End Client-Side AES-GCM Encryption (Web Crypto API)
 * Used to encrypt private reader notes before syncing to Firestore.
 */

const SALT_PREFIX = 'cgs-vault-v1:';

async function deriveKey(passphrase: string, saltBytes: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptVaultText(plainText: string, passphrase: string): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(plainText)
  );
  const payload = {
    s: btoa(String.fromCharCode(...salt)),
    i: btoa(String.fromCharCode(...iv)),
    d: btoa(String.fromCharCode(...new Uint8Array(cipherBuffer))),
  };
  return `${SALT_PREFIX}${JSON.stringify(payload)}`;
}

export async function decryptVaultText(cipherPayload: string, passphrase: string): Promise<string> {
  if (!cipherPayload.startsWith(SALT_PREFIX)) {
    return cipherPayload;
  }
  const raw = cipherPayload.slice(SALT_PREFIX.length);
  const parsed = JSON.parse(raw) as { s: string; i: string; d: string };
  const salt = Uint8Array.from(atob(parsed.s), (c) => c.charCodeAt(0));
  const iv = Uint8Array.from(atob(parsed.i), (c) => c.charCodeAt(0));
  const data = Uint8Array.from(atob(parsed.d), (c) => c.charCodeAt(0));
  const key = await deriveKey(passphrase, salt);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );
  return new TextDecoder().decode(plainBuffer);
}
