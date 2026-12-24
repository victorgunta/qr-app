export type Suggestion = {
  label: 'opensLink' | 'writesEmail' | 'callsNumber';
  /** What the QR code holds when the person accepts. */
  encoded: string;
  /** Whether it starts switched on. */
  on: boolean;
};

const LINK = /^([a-z0-9-]+\.)+([a-z]{2,})(:\d+)?([/?#]\S*)?$/i;
const FILE =
  /^(pdf|docx?|xlsx?|pptx?|odt|csv|txt|zip|rar|jpe?g|png|gif|webp|svg|mp[34]|html?|php|js)$/i;
const EMAIL = /^[^\s@:/?]+@([a-z0-9-]+\.)+[a-z]{2,}$/i;

/** Offers to make a QR code act on a bare link, email or phone number when scanned. */
export function suggest(input: string): Suggestion | null {
  const text = input.trim();
  const link = LINK.exec(text);
  if (link && !(FILE.test(link[2]) && !link[4])) {
    return { label: 'opensLink', encoded: `https://${text}`, on: true };
  }
  if (EMAIL.test(text)) return { label: 'writesEmail', encoded: `mailto:${text}`, on: true };
  // Off at first: a stock or product number can look like a phone number.
  const number = text.replace(/[ ()-]/g, '');
  if (/^[+\d(][\d ()-]*$/.test(text) && /^\+?\d{9,15}$/.test(number)) {
    return { label: 'callsNumber', encoded: `tel:${number}`, on: false };
  }
  return null;
}
