import { router } from 'expo-router';

import type { Kind } from './make/encode';

export type Photo = { uri: string; width: number; height: number };
export type Draft = { text: string; kind: Kind; photo?: Photo; fromText?: boolean };

// Kept here because the router decodes percent codes in its parameters,
// which would quietly change links such as https://example.com/a%20b.
const drafts = new Map<string, Draft>();

function keep(draft: Draft): string {
  const id = String(drafts.size + 1);
  drafts.set(id, draft);
  return id;
}

export function getDraft(id: string): Draft | null {
  return drafts.get(id) ?? null;
}

export function openText(draft: Draft): void {
  router.push({ pathname: '/text', params: { draft: keep(draft) } });
}

export function openCode(draft: Draft): void {
  router.push({ pathname: '/code', params: { draft: keep(draft) } });
}
