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

export type Area = { left: number; top: number; width: number; height: number };

const FINGER = 48;

/**
 * Where each line takes taps: a finger tall when there is room, but never past
 * halfway to its neighbours, so small print still picks the line that was tapped.
 */
export function touchAreas(lines: Line[], scale: number, room: number): Area[] {
  const boxes = lines.map(({ frame }) => {
    const left = Math.max(4, frame.x * scale - 8);
    return {
      left,
      width: Math.min(frame.width * scale + 24, room - left - 4),
      middle: (frame.y + frame.height / 2) * scale,
      half: Math.max(FINGER / 2, (frame.height * scale) / 2 + 4),
    };
  });
  return boxes.map((box, i) => {
    let above = box.half;
    let below = box.half;
    boxes.forEach((other, j) => {
      const [here, there] = [lines[i].frame, lines[j].frame];
      const beside = there.x >= here.x + here.width || here.x >= there.x + there.width;
      if (i === j || beside) return;
      const gap = (other.middle - box.middle) / 2;
      if (gap > 0) below = Math.min(below, gap);
      if (gap < 0) above = Math.min(above, -gap);
    });
    const { left, width, middle } = box;
    return { left, width, top: middle - above, height: above + below };
  });
}
