/**
 * Salted PBKDF2-HMAC-SHA256 PIN hashing & verification utilities.
 * Uses Web Crypto API (crypto.subtle) when available, with a pure-JS
 * SHA-256 / PBKDF2 fallback so verification never breaks in restricted contexts.
 *
 * Stored hash format:
 *   pbkdf2$sha256$100000$<32-char hex salt>$<64-char hex derived key>
 */

const PBKDF2_PREFIX = 'pbkdf2';
const PBKDF2_ALGO = 'sha256';
export const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;
export const HASHED_PIN_PLACEHOLDER = 'HASHED';

export function validatePinFormat(pin: string): boolean {
  return /^\d{4,9}$/.test(pin.trim());
}

export function isHashedPin(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const parts = value.split('$');
  if (parts.length !== 5) return false;
  const [prefix, algo, iterStr, saltHex, hashHex] = parts;
  const iters = Number(iterStr);
  return (
    prefix === PBKDF2_PREFIX &&
    algo === PBKDF2_ALGO &&
    Number.isInteger(iters) &&
    iters >= 1000 &&
    /^[0-9a-f]{16,}$/i.test(saltHex) &&
    /^[0-9a-f]{64}$/i.test(hashHex)
  );
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function getRandomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }
  // CSPRNG should always exist in modern browsers; defensive fallback only.
  for (let i = 0; i < length; i++) {
    buf[i] = Math.floor(Math.random() * 256);
  }
  return buf;
}

/**
 * Constant-time string comparison to reduce timing side-channels.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const lenA = a.length;
  const lenB = b.length;
  const maxLen = Math.max(lenA, lenB);
  let diff = lenA ^ lenB;
  for (let i = 0; i < maxLen; i++) {
    const ca = i < lenA ? a.charCodeAt(i) : 0;
    const cb = i < lenB ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

/* -------- Pure-JS SHA-256 + PBKDF2 Fallback -------- */

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Bytes(msg: Uint8Array): Uint8Array {
  const bitLen = msg.length * 8;
  const padLen = ((56 - ((msg.length + 1) % 64)) + 64) % 64;
  const totalLen = msg.length + 1 + padLen + 8;
  const data = new Uint8Array(totalLen);
  data.set(msg, 0);
  data[msg.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h[0],
      b = h[1],
      c = h[2],
      d = h[3],
      e = h[4],
      f = h[5],
      g = h[6],
      hh = h[7];

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outView.setUint32(i * 4, h[i], false);
  return out;
}

function hmacSha256(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const k = key.length > 64 ? sha256Bytes(key) : key;
  const kPad = new Uint8Array(64);
  kPad.set(k, 0);
  const oPad = new Uint8Array(64 + 32);
  const iPad = new Uint8Array(64 + msg.length);
  for (let i = 0; i < 64; i++) {
    oPad[i] = kPad[i] ^ 0x5c;
    iPad[i] = kPad[i] ^ 0x36;
  }
  iPad.set(msg, 64);
  const inner = sha256Bytes(iPad);
  oPad.set(inner, 64);
  return sha256Bytes(oPad);
}

function pbkdf2Sha256Js(
  passwordBytes: Uint8Array,
  saltBytes: Uint8Array,
  iterations: number
): Uint8Array {
  const blockInput = new Uint8Array(saltBytes.length + 4);
  blockInput.set(saltBytes, 0);
  blockInput[saltBytes.length] = 0;
  blockInput[saltBytes.length + 1] = 0;
  blockInput[saltBytes.length + 2] = 0;
  blockInput[saltBytes.length + 3] = 1;

  let u = hmacSha256(passwordBytes, blockInput);
  const t = new Uint8Array(u);
  for (let i = 1; i < iterations; i++) {
    u = hmacSha256(passwordBytes, u);
    for (let j = 0; j < 32; j++) t[j] ^= u[j];
  }
  return t;
}

async function derivePbkdf2Hex(
  pin: string,
  saltBytes: Uint8Array,
  iterations: number
): Promise<string> {
  const encoder = new TextEncoder();
  const pinBytes = encoder.encode(pin.trim());

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    try {
      const keyMaterial = await globalThis.crypto.subtle.importKey(
        'raw',
        pinBytes,
        'PBKDF2',
        false,
        ['deriveBits']
      );
      const saltCopy = new Uint8Array(saltBytes.length);
      saltCopy.set(saltBytes);
      const bits = await globalThis.crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltCopy,
          iterations,
          hash: 'SHA-256',
        },
        keyMaterial,
        HASH_BYTES * 8
      );
      return bytesToHex(new Uint8Array(bits));
    } catch {
      // Fall back cleanly if subtle fails in constrained webviews
    }
  }

  return bytesToHex(pbkdf2Sha256Js(pinBytes, saltBytes, iterations));
}

export async function hashPin(pin: string): Promise<string> {
  const clean = pin.trim();
  if (!validatePinFormat(clean)) {
    throw new Error('PIN must be 4 to 9 numeric digits.');
  }
  const saltBytes = getRandomBytes(SALT_BYTES);
  const saltHex = bytesToHex(saltBytes);
  const hashHex = await derivePbkdf2Hex(clean, saltBytes, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_ALGO}$${PBKDF2_ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function verifyPin(
  pin: string,
  pinHash?: string | null,
  legacyPlainPin?: string | null
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  const cleanPin = pin.trim();
  if (!validatePinFormat(cleanPin)) {
    return { valid: false, needsUpgrade: false };
  }

  if (isHashedPin(pinHash)) {
    const parts = (pinHash as string).split('$');
    const iterations = Number(parts[2]);
    const saltBytes = hexToBytes(parts[3]);
    const expectedHex = parts[4].toLowerCase();
    const actualHex = (
      await derivePbkdf2Hex(cleanPin, saltBytes, iterations)
    ).toLowerCase();
    return {
      valid: constantTimeEqual(actualHex, expectedHex),
      needsUpgrade: false,
    };
  }

  const cleanLegacy = (legacyPlainPin || '').trim();
  if (
    cleanLegacy &&
    cleanLegacy !== HASHED_PIN_PLACEHOLDER &&
    validatePinFormat(cleanLegacy)
  ) {
    const valid = constantTimeEqual(cleanPin, cleanLegacy);
    return { valid, needsUpgrade: valid };
  }

  return { valid: false, needsUpgrade: false };
}

export function generateRandomPin(digits = 6): string {
  const safeDigits = Math.max(4, Math.min(9, digits));
  const bytes = getRandomBytes(safeDigits);
  let out = '';
  for (let i = 0; i < safeDigits; i++) {
    // Avoid leading zero so PIN feels natural as a numeric code
    const digit = i === 0 ? (bytes[i] % 9) + 1 : bytes[i] % 10;
    out += String(digit);
  }
  return out;
}

/**
 * Generates an unguessable 9-digit non-login placeholder for legacy DB rows
 * that still enforce `pin ~ '^[0-9]{4,9}$'` before SQL migration is applied.
 */
export function generateLegacySentinelPin(): string {
  return generateRandomPin(9);
}

/**
 * Strips plaintext PIN from a user object once a salted hash exists,
 * so plaintext credentials are never kept in client state or localStorage.
 */
export function redactPlaintextPin<T extends { pin?: string; pinHash?: string }>(
  user: T
): T {
  if (!user.pin && !user.pinHash) return user;
  if (isHashedPin(user.pinHash)) {
    if (!user.pin) return user;
    return { ...user, pin: '' };
  }
  return user;
}

/* -------- Client Login Brute-Force Rate Limiter -------- */

interface ThrottleEntry {
  failures: number;
  lockedUntil: number;
}

const LOGIN_THROTTLE_KEY = 'dqr_login_throttle_v1';
const MAX_FREE_ATTEMPTS = 5;

function readThrottleMap(): Record<string, ThrottleEntry> {
  try {
    const raw =
      localStorage.getItem(LOGIN_THROTTLE_KEY) ||
      sessionStorage.getItem(LOGIN_THROTTLE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ThrottleEntry>;
  } catch {
    return {};
  }
}

function writeThrottleMap(map: Record<string, ThrottleEntry>): void {
  const serialized = JSON.stringify(map);
  try {
    localStorage.setItem(LOGIN_THROTTLE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  try {
    sessionStorage.setItem(LOGIN_THROTTLE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
}

export function checkLoginThrottle(username: string): {
  blocked: boolean;
  waitSeconds: number;
} {
  const key = username.trim().toLowerCase() || '_global';
  const map = readThrottleMap();
  const entry = map[key];
  if (!entry) return { blocked: false, waitSeconds: 0 };
  const remainingMs = entry.lockedUntil - Date.now();
  if (remainingMs > 0) {
    return { blocked: true, waitSeconds: Math.ceil(remainingMs / 1000) };
  }
  return { blocked: false, waitSeconds: 0 };
}

export function recordLoginFailure(username: string): {
  lockedSeconds: number;
  failures: number;
} {
  const key = username.trim().toLowerCase() || '_global';
  const map = readThrottleMap();
  const prev = map[key] || { failures: 0, lockedUntil: 0 };
  const failures = prev.failures + 1;
  let lockedSeconds = 0;
  if (failures >= MAX_FREE_ATTEMPTS) {
    const step = failures - MAX_FREE_ATTEMPTS;
    lockedSeconds = Math.min(300, 15 * Math.pow(2, step));
  }
  map[key] = {
    failures,
    lockedUntil: lockedSeconds > 0 ? Date.now() + lockedSeconds * 1000 : 0,
  };
  writeThrottleMap(map);
  return { lockedSeconds, failures };
}

export function clearLoginThrottle(username: string): void {
  const key = username.trim().toLowerCase() || '_global';
  const map = readThrottleMap();
  if (key in map) {
    delete map[key];
    writeThrottleMap(map);
  }
}
