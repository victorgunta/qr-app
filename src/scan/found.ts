export type Point = { x: number; y: number };
export type SeenCode = { text: string; corners: Point[] };

export type FoundState = {
  current: (SeenCode & { seenAt: number }) | null;
  dismissed: { text: string; seenAt: number } | null;
};

/** How long a code still counts as in view after the camera last reported it. */
const IN_VIEW_MS = 800;
/** How long a closed code must be out of view before it can show again. */
const CLOSED_MS = 2000;

export const nothingFound: FoundState = { current: null, dismissed: null };

export function isInView({ current }: FoundState, now: number): boolean {
  return current !== null && now - current.seenAt < IN_VIEW_MS;
}

/** The camera reports one code per frame, so with two in view the first one keeps its place. */
export function seen(state: FoundState, code: SeenCode, now: number): FoundState {
  if (!code.text) return state;
  const { current, dismissed } = state;
  if (current && current.text !== code.text && isInView(state, now)) return state;
  if (dismissed?.text === code.text && now - dismissed.seenAt < CLOSED_MS) {
    return { ...state, dismissed: { ...dismissed, seenAt: now } };
  }
  return { current: { ...code, seenAt: now }, dismissed };
}

export function dismiss(state: FoundState, now: number): FoundState {
  return { current: null, dismissed: state.current && { text: state.current.text, seenAt: now } };
}
