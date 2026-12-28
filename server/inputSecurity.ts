const UNSAFE_CTRL_INLINE_RE = /[\x00-\x1f\x7f]/g;
const UNSAFE_CTRL_MULTILINE_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

const HTML_ENTITY_NAMED_MAP: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  colon: ':',
  tab: '\t',
  newline: '\n',
};

export function stripUnsafeControlChars(raw: unknown, allowNewlines = false): string {
  const s = String(raw ?? '').normalize('NFC');
  if (!allowNewlines) {
    return s.replace(UNSAFE_CTRL_INLINE_RE, ' ').replace(/[ \t]+/g, ' ').trim();
  }
  return s
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(UNSAFE_CTRL_MULTILINE_RE, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

export function decodeHtmlEntitiesForInspection(raw: string): string {
  return String(raw || '').replace(/&(#x?[0-9a-f]+|[a-z]+);?/gi, (match, body: string) => {
    const lower = body.toLowerCase();
    if (lower.startsWith('#x')) {
      const cp = Number.parseInt(lower.slice(2), 16);
      if (Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff) {
        return String.fromCodePoint(cp);
      }
      return match;
    }
    if (lower.startsWith('#')) {
      const cp = Number.parseInt(lower.slice(1), 10);
      if (Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff) {
        return String.fromCodePoint(cp);
      }
      return match;
    }
    return HTML_ENTITY_NAMED_MAP[lower] ?? match;
  });
}

const ACTIVE_HTML_TAG_RE =
  /<\/?\s*(?:script|iframe|frame|frameset|object|embed|svg|math|style|link|meta|base|form|input|textarea|button|select|option|img|a|video|audio|source|track|body|html|head|applet|marquee|details|dialog|template|noscript|portal)\b/i;

const GENERIC_HTML_TAG_RE = /<\/?[a-z][a-z0-9:-]*(?:\s+[^>]*)?>/i;

const EVENT_HANDLER_ATTR_RE =
  /(?:^|[\s"'/`<>])on(?:abort|afterprint|animation\w*|before\w*|blur|canplay\w*|change|click|contextmenu|copy|cut|dblclick|drag\w*|drop|durationchange|ended|error|focus\w*|formdata|hashchange|input|invalid|key\w*|load\w*|message|mouse\w*|offline|online|page\w*|paste|pause|play\w*|pointer\w*|popstate|progress|ratechange|reset|resize|scroll|search|seek\w*|select|show|stalled|storage|submit|suspend|timeupdate|toggle|touch\w*|transition\w*|unload|volumechange|waiting|wheel)\s*=/i;

const DANGEROUS_SCHEME_RE = /(?:javascript|vbscript|file)\s*:/i;
const DANGEROUS_DATA_URI_RE =
  /data\s*:\s*(?:text\/html|application\/|image\/svg\+xml|text\/javascript|application\/x-javascript)/i;
const ANY_DATA_URI_RE = /(?:^|[\s"'=(])data\s*:[a-z0-9/+.-]+/i;
const BLOB_URI_RE = /(?:^|[\s"'=(])blob\s*:/i;

const DOM_XSS_SINK_RE =
  /\b(?:document\.(?:cookie|domain|write|writeln)|window\.location\s*=|eval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*['"`]|setInterval\s*\(\s*['"`]|(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML\s*\()/i;

const CSS_EXPR_RE = /expression\s*\(|-moz-binding\s*:/i;

export interface DangerCheckOptions {
  strictNoAngleBrackets?: boolean;
  blockAllDataUris?: boolean;
}

export function detectDangerousHtmlOrJs(
  rawText: unknown,
  options: DangerCheckOptions = {},
): { safe: true } | { safe: false; code: string; reason: string } {
  const base = String(rawText ?? '');
  const decoded = decodeHtmlEntitiesForInspection(base);
  const compactSchemes = decoded.replace(/[\x00-\x20]/g, '');

  if (options.strictNoAngleBrackets && (/[<>]/.test(base) || /[<>]/.test(decoded))) {
    return {
      safe: false,
      code: 'html_angle_brackets',
      reason: 'Mengandung karakter tag HTML (< atau >) yang tidak diizinkan.',
    };
  }

  if (
    DANGEROUS_SCHEME_RE.test(decoded) ||
    DANGEROUS_SCHEME_RE.test(compactSchemes) ||
    DANGEROUS_DATA_URI_RE.test(decoded) ||
    DANGEROUS_DATA_URI_RE.test(compactSchemes) ||
    BLOB_URI_RE.test(decoded) ||
    (options.blockAllDataUris && ANY_DATA_URI_RE.test(decoded))
  ) {
    return {
      safe: false,
      code: 'unsafe_uri_scheme',
      reason: 'Skema tautan tidak diizinkan (javascript:, data:, vbscript:, file:, atau blob:).',
    };
  }

  if (
    ACTIVE_HTML_TAG_RE.test(base) ||
    ACTIVE_HTML_TAG_RE.test(decoded) ||
    GENERIC_HTML_TAG_RE.test(base) ||
    GENERIC_HTML_TAG_RE.test(decoded)
  ) {
    return {
      safe: false,
      code: 'html_tag_blocked',
      reason: 'Tag HTML aktif (<script>, <img>, <a>, <svg>, atau tag HTML lain) tidak diizinkan.',
    };
  }

  if (EVENT_HANDLER_ATTR_RE.test(base) || EVENT_HANDLER_ATTR_RE.test(decoded)) {
    return {
      safe: false,
      code: 'event_handler_blocked',
      reason: 'Atribut event handler skrip (seperti onerror=/onload=/onclick=) tidak diizinkan.',
    };
  }

  if (DOM_XSS_SINK_RE.test(decoded) || CSS_EXPR_RE.test(decoded)) {
    return {
      safe: false,
      code: 'dom_script_injection',
      reason: 'Pola injeksi skrip browser tidak diizinkan.',
    };
  }

  return { safe: true };
}

export function validateEntryUrls(
  rawText: string,
  maxUrls = 2,
): { ok: true; urlCount: number } | { ok: false; reason: string } {
  const decoded = decodeHtmlEntitiesForInspection(rawText);
  const compact = decoded.replace(/[\x00-\x20]/g, '');

  if (
    DANGEROUS_SCHEME_RE.test(decoded) ||
    DANGEROUS_SCHEME_RE.test(compact) ||
    ANY_DATA_URI_RE.test(decoded) ||
    ANY_DATA_URI_RE.test(compact) ||
    BLOB_URI_RE.test(decoded)
  ) {
    return {
      ok: false,
      reason: 'Skema tautan tidak aman (javascript/data/vbscript/file/blob) tidak diizinkan.',
    };
  }

  const matches = rawText.match(/https?:\/\/[^\s"'<>`]+/gi) || [];
  if (matches.length > maxUrls) {
    return {
      ok: false,
      reason: maxUrls === 0 ? 'Tautan URL tidak diizinkan pada kolom ini.' : `Maksimal ${maxUrls} tautan http/https aman per catatan.`,
    };
  }

  for (const rawUrl of matches) {
    const cleaned = rawUrl.replace(/[),.;!?]+$/, '');
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { ok: false, reason: 'Hanya tautan http:// atau https:// yang diizinkan.' };
      }
      if (parsed.username || parsed.password) {
        return { ok: false, reason: 'Tautan tidak boleh mengandung kredensial user:password.' };
      }
    } catch {
      return { ok: false, reason: 'Format URL pada catatan tidak valid.' };
    }
  }

  return { ok: true, urlCount: matches.length };
}

export function validateEntryNoteInput(
  rawNote: unknown,
  maxLen = 500,
): { ok: true; text: string } | { ok: false; reason: string } {
  const text = stripUnsafeControlChars(rawNote, true);
  if (text.length < 1 || text.length > maxLen) {
    return { ok: false, reason: `Catatan wajib diisi (maks ${maxLen} karakter).` };
  }
  const danger = detectDangerousHtmlOrJs(text, {
    strictNoAngleBrackets: false,
    blockAllDataUris: true,
  });
  if (!danger.safe) {
    return { ok: false, reason: `Catatan: ${danger.reason}` };
  }
  const urlCheck = validateEntryUrls(text, 2);
  if (!urlCheck.ok) {
    return { ok: false, reason: urlCheck.reason };
  }
  return { ok: true, text };
}

export function validateProfileTextField(
  raw: unknown,
  fieldLabel: string,
  maxLen: number,
  options: { maxUrls?: number; allowEmpty?: boolean } = {},
): { ok: true; text: string } | { ok: false; reason: string } {
  const text = stripUnsafeControlChars(raw, false).slice(0, maxLen);
  if (!text) {
    return options.allowEmpty !== false
      ? { ok: true, text: '' }
      : { ok: false, reason: `${fieldLabel} tidak boleh kosong.` };
  }
  const danger = detectDangerousHtmlOrJs(text, {
    strictNoAngleBrackets: true,
    blockAllDataUris: true,
  });
  if (!danger.safe) {
    return { ok: false, reason: `${fieldLabel}: ${danger.reason}` };
  }
  const urlCheck = validateEntryUrls(text, options.maxUrls ?? 0);
  if (!urlCheck.ok) {
    return { ok: false, reason: `${fieldLabel}: ${urlCheck.reason}` };
  }
  return { ok: true, text };
}

export function sanitizeSafeAvatarUrl(raw: unknown): string {
  const s = stripUnsafeControlChars(raw, false);
  if (!s || s.length > 300) return '';
  if (/[<>"'\s`]/.test(s)) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (/\.svg(?:$|\?)/i.test(parsed.pathname)) return '';
    return parsed.toString().slice(0, 300);
  } catch {
    return '';
  }
}

export function csvSafeCellEnhanced(val: unknown): string {
  let s = String(val ?? '').replace(/\0/g, '');
  if (/^[\s\x00-\x1f]*[=+\-@\t\r\n]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}
