import type { EncryptedEnvelope } from '../types/mail';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatFingerprint(hex: string): string {
  return hex
    .slice(0, 32)
    .toUpperCase()
    .match(/.{1,4}/g)
    ?.join(':') ?? hex.toUpperCase();
}

export async function generateMailboxKey(): Promise<{
  key: CryptoKey;
  jwk: JsonWebKey;
  fingerprint: string;
}> {
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const jwk = await crypto.subtle.exportKey('jwk', key);
  const raw = await crypto.subtle.exportKey('raw', key);
  const hash = await crypto.subtle.digest('SHA-256', raw);
  return {
    key,
    jwk,
    fingerprint: formatFingerprint(bufferToHex(hash)),
  };
}

export async function importMailboxKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPayload(
  key: CryptoKey,
  plaintext: string
): Promise<EncryptedEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  return {
    algorithm: 'AES-256-GCM',
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    encryptedAt: Date.now(),
  };
}

export async function decryptPayload(
  key: CryptoKey,
  envelope: EncryptedEnvelope
): Promise<string> {
  const iv = base64ToBytes(envelope.iv);
  const data = base64ToBytes(envelope.ciphertext);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );
  return new TextDecoder().decode(decrypted);
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return bufferToHex(digest);
}

export function downloadKeyBackupFile(
  address: string,
  fingerprint: string,
  jwk: JsonWebKey
): void {
  const bundle = {
    format: 'saskamail-e2ee-key-v1',
    algorithm: 'AES-256-GCM',
    address,
    fingerprint,
    exportedAt: new Date().toISOString(),
    jwk,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeAddr = address.replace(/[^a-z0-9@._-]/gi, '_');
  anchor.href = url;
  anchor.download = `saskamail-key-${safeAddr}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
