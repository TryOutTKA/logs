import crypto from 'node:crypto';
import QRCode from 'qrcode';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const RECOVERY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function encodeBase32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < buf.length; i += 1) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

export function decodeBase32(input: string): Buffer {
  const clean = String(input || '')
    .toUpperCase()
    .replace(/[\s=-]+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) throw new Error('Invalid Base32 character');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return encodeBase32(crypto.randomBytes(20));
}

export function buildOtpAuthUri(params: {
  secret: string;
  accountLabel: string;
  issuer?: string;
}): string {
  const issuer = (params.issuer || 'logs.my.id').trim();
  const label = params.accountLabel.trim() || 'admin';
  const qs = new URLSearchParams({
    secret: params.secret,
    issuer,
    algorithm: 'SHA1',
    digits: '6',
    period: '30',
  });
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(label)}?${qs.toString()}`;
}

export async function generateQrDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    width: 220,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export function computeTotpAtStep(secretBase32: string, counterStep: number): string {
  const key = decodeBase32(secretBase32);
  const msg = Buffer.alloc(8);
  const hi = Math.floor(counterStep / 0x100000000);
  const lo = counterStep >>> 0;
  msg.writeUInt32BE(hi, 0);
  msg.writeUInt32BE(lo, 4);

  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(
  secretBase32: string,
  rawCode: unknown,
  lastAcceptedStep = -1,
  windowSteps = 1,
): { ok: boolean; matchedStep: number } {
  const code = String(rawCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(code)) return { ok: false, matchedStep: -1 };
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  const codeBuf = Buffer.from(code, 'utf8');

  for (let offset = -windowSteps; offset <= windowSteps; offset += 1) {
    const step = currentStep + offset;
    if (step <= lastAcceptedStep) continue;
    const expected = computeTotpAtStep(secretBase32, step);
    const expBuf = Buffer.from(expected, 'utf8');
    if (expBuf.length === codeBuf.length && crypto.timingSafeEqual(codeBuf, expBuf)) {
      return { ok: true, matchedStep: step };
    }
  }
  return { ok: false, matchedStep: -1 };
}

export function normalizeRecoveryCode(raw: unknown): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function hashRecoveryCode(normalizedCode: string): string {
  return crypto.createHash('sha256').update(normalizedCode).digest('hex');
}

export function generateRecoveryCodes(count = 8): Array<{ code: string; hash: string }> {
  const out: Array<{ code: string; hash: string }> = [];
  for (let i = 0; i < count; i += 1) {
    let raw = '';
    for (let j = 0; j < 8; j += 1) {
      raw += RECOVERY_ALPHABET[crypto.randomInt(0, RECOVERY_ALPHABET.length)];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    out.push({
      code: formatted,
      hash: hashRecoveryCode(raw),
    });
  }
  return out;
}

export function consumeRecoveryCode(
  rawInput: unknown,
  storedHashes: string[],
): { ok: boolean; remainingHashes: string[] } {
  const norm = normalizeRecoveryCode(rawInput);
  if (norm.length < 8) return { ok: false, remainingHashes: storedHashes };
  const candidateHashBuf = Buffer.from(hashRecoveryCode(norm), 'hex');
  let matchedIdx = -1;
  for (let i = 0; i < storedHashes.length; i += 1) {
    const storedBuf = Buffer.from(storedHashes[i], 'hex');
    if (
      storedBuf.length === candidateHashBuf.length &&
      crypto.timingSafeEqual(storedBuf, candidateHashBuf)
    ) {
      matchedIdx = i;
      break;
    }
  }
  if (matchedIdx === -1) return { ok: false, remainingHashes: storedHashes };
  const remainingHashes = storedHashes.filter((_, idx) => idx !== matchedIdx);
  return { ok: true, remainingHashes };
}

function deriveAesKey(seed: string): Buffer {
  return crypto.createHash('sha256').update(`logs_totp_aes_v1:${seed}`).digest();
}

export function encryptSecret(plaintext: string, seed: string): string {
  const key = deriveAesKey(seed);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload: string, seed: string): string {
  const parts = String(payload || '').split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted secret payload');
  const key = deriveAesKey(seed);
  const iv = Buffer.from(parts[0], 'hex');
  const tag = Buffer.from(parts[1], 'hex');
  const data = Buffer.from(parts[2], 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, hex] = parts;
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = crypto.scryptSync(passcode, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
