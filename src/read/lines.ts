export type Frame = { x: number; y: number; width: number; height: number };
export type Line = { text: string; frame: Frame };

/** The reader gives blocks in no promised order. The lines inside a block belong together. */
export function inReadingOrder(blocks: { frame: Frame; lines: Line[] }[]): Line[] {
  return [...blocks]
    .sort((a, b) => a.frame.y - b.frame.y || a.frame.x - b.frame.x)
    .flatMap(({ lines }) => lines)
    .map(({ text, frame }) => ({ text: text.trim(), frame }))
    .filter(({ text }) => text !== '');
}

export function hasLine(text: string, line: string): boolean {
  return text.split('\n').includes(line);
}

/** Adds the line on its own row, or takes that row out. Everything else in the text stays. */
export function toggleLine(text: string, line: string): string {
  const rows = text.split('\n');
  const at = rows.indexOf(line);
  if (at >= 0) return rows.filter((_, i) => i !== at).join('\n');
  const kept = text.trimEnd();
  return kept ? `${kept}\n${line}` : line;
}
