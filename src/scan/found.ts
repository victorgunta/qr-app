import { isStriped, type CodeType } from '../codes/types';

export type Point = { x: number; y: number };
export type SeenCode = { text: string; type: CodeType; corners: Point[] };

export type FoundState = {
  current: (SeenCode & { seenAt: number }) | null;
  dismissed: { text: string; seenAt: number } | null;
  /** A striped barcode read once, waiting for a second read that matches. */
  candidate: { text: string; type: CodeType; seenAt: number } | null;
};

/** How long a code still counts as in view after the camera last reported it. */
const IN_VIEW_MS = 800;
/** How long a closed code must be out of view before it can show again. */
const CLOSED_MS = 2000;

export const nothingFound: FoundState = { current: null, dismissed: null, candidate: null };

export function isInView({ current }: FoundState, now: number): boolean {
  return current !== null && now - current.seenAt < IN_VIEW_MS;
}

/** The camera reports one code per frame, so with two in view the first one keeps its place. */
export function seen(state: FoundState, code: SeenCode, now: number): FoundState {
  if (!code.text) return state;
  const { current, dismissed, candidate } = state;
  const { text, type, corners } = code;
  if (current?.text === text) return { ...state, current: { ...current, corners, seenAt: now } };
  if (isInView(state, now)) return state;
  if (dismissed?.text === text && now - dismissed.seenAt < CLOSED_MS) {
    return { ...state, dismissed: { text, seenAt: now } };
  }
  const matches =
    candidate?.text === text && candidate.type === type && now - candidate.seenAt < IN_VIEW_MS;
  if (isStriped(type) && !matches) return { ...state, candidate: { text, type, seenAt: now } };
  return { current: { ...code, seenAt: now }, dismissed, candidate: null };
}

export function dismiss(state: FoundState, now: number): FoundState {
  const { current } = state;
  return { ...nothingFound, dismissed: current && { text: current.text, seenAt: now } };
}

/** A photo's code gets a few seconds before the live camera may replace it. */
const PHOTO_HOLD_MS = 4000;

export function fromPhoto(text: string, type: CodeType, now: number): FoundState {
  return { ...nothingFound, current: { text, type, corners: [], seenAt: now + PHOTO_HOLD_MS } };
}

/** The camera also reads codes just outside the screen or behind the sheet. Skip those. */
export function isOnScreen(corners: Point[], width: number, height: number): boolean {
  if (corners.length === 0) return true;
  const { x, y } = middle(corners);
  return x >= 0 && x <= width && y >= 0 && y <= height;
}

export function middle(corners: Point[]): Point {
  return {
    x: corners.reduce((sum, { x }) => sum + x, 0) / corners.length,
    y: corners.reduce((sum, { y }) => sum + y, 0) / corners.length,
  };
}

/** Moves each corner away from the middle by `distance`. */
export function grow(corners: Point[], distance: number): Point[] {
  const { x: midX, y: midY } = middle(corners);
  return corners.map(({ x, y }) => {
    const length = Math.hypot(x - midX, y - midY) || 1;
    return {
      x: x + ((x - midX) / length) * distance,
      y: y + ((y - midY) / length) * distance,
    };
  });
}
