import punycode from 'punycode/';

export type ParsedCode = {
  /** The decoded text, unchanged. This is what Copy and Share use. */
  raw: string;
  /** The large text on screen. */
  label: string;
} &
  /** `address` is the full link, safe to show. `url` is the one to open. */
  (
    | { kind: 'link'; url: string; address: string }
    | { kind: 'phone'; url: string }
    | { kind: 'email'; url: string }
    | { kind: 'wifi'; password: string | null }
    | { kind: 'text' }
  );

export function parseCode(raw: string): ParsedCode {
  const text = raw.trim();
  return (
    parseLink(raw, text) ??
    parsePhone(raw, text) ??
    parseEmail(raw, text) ??
    parseWifi(raw, text) ?? { kind: 'text', raw, label: text }
  );
}

// Split by hand: the phone's own URL class can behave differently from Node's.
function parseLink(raw: string, text: string): ParsedCode | null {
  const match = /^(https?:\/\/)([^/?#\\\s]+)(\S*)$/i.exec(text);
  if (!match) return null;
  const [, scheme, authority, rest] = match;
  // What comes before the last @ is a user name, often used to imitate another site.
  const userEnd = authority.lastIndexOf('@') + 1;
  const host = punycode.toASCII(authority.slice(userEnd).toLowerCase());
  if (!host) return null;
  return {
    kind: 'link',
    raw,
    url: text,
    label: plainOrder(host + (rest === '/' ? '' : rest)),
    address: plainOrder(scheme + authority.slice(0, userEnd) + host + rest),
  };
}

// Invisible characters, and letters written right to left, can reorder an address on screen
// so that it seems to start with another site's name. Browsers encode them the same way.
const REORDERING =
  /[\u0000-\u001F\u007F-\u009F\u00AD\u0590-\u08FF\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFB1D-\uFDFF\uFE70-\uFEFF]/g;

function plainOrder(address: string): string {
  return address.replace(REORDERING, encodeURIComponent);
}

function parsePhone(raw: string, text: string): ParsedCode | null {
  const number = /^tel:(.+)$/i.exec(text)?.[1];
  return number ? { kind: 'phone', raw, url: `tel:${number}`, label: number } : null;
}

function parseEmail(raw: string, text: string): ParsedCode | null {
  const mailto = /^mailto:([^?]+)(\?.*)?$/i.exec(text);
  if (mailto) {
    return {
      kind: 'email',
      raw,
      url: `mailto:${mailto[1]}${mailto[2] ?? ''}`,
      label: mailto[1],
    };
  }
  const address = /^MATMSG:/i.test(text) ? readFields(text.slice(7)).TO : undefined;
  return address ? { kind: 'email', raw, url: `mailto:${address}`, label: address } : null;
}

function parseWifi(raw: string, text: string): ParsedCode | null {
  if (!/^WIFI:/i.test(text)) return null;
  const { S: name, P: password } = readFields(text.slice(5));
  return name ? { kind: 'wifi', raw, label: name, password: password || null } : null;
}

/** Reads `KEY:value;KEY:value;;`, where a backslash keeps the next character as it is. */
function readFields(body: string): Record<string, string | undefined> {
  const fields: Record<string, string | undefined> = {};
  let key: string | null = null;
  let part = '';
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (char === '\\' && i + 1 < body.length) {
      part += body[++i];
    } else if (char === ':' && key === null) {
      key = part.toUpperCase();
      part = '';
    } else if (char === ';') {
      if (key !== null) fields[key] ??= part;
      key = null;
      part = '';
    } else {
      part += char;
    }
  }
  if (key !== null) fields[key] ??= part;
  return fields;
}
