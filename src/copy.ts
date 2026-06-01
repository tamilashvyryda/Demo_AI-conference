import copyTree from './content/copy.en.json';
import type { CopyTree } from './types';

const TREE = copyTree as CopyTree;

/**
 * t(key) — typed copy lookup. Dot-namespaced (e.g. "b.cta.ask", "chrome.sidebar.title").
 * Returns the key itself if the path is missing — that surfaces missing strings
 * in the UI rather than rendering "undefined".
 */
export function t(key: string): string {
  const parts = key.split('.');
  let cursor: string | CopyTree | undefined = TREE;
  for (const p of parts) {
    if (cursor && typeof cursor === 'object' && p in cursor) {
      cursor = (cursor as CopyTree)[p];
    } else {
      return `[${key}]`;
    }
  }
  return typeof cursor === 'string' ? cursor : `[${key}]`;
}

/** Variant of `t` that returns null if the key is missing — for optional copy. */
export function maybe(key: string | null | undefined): string | null {
  if (!key) return null;
  const parts = key.split('.');
  let cursor: string | CopyTree | undefined = TREE;
  for (const p of parts) {
    if (cursor && typeof cursor === 'object' && p in cursor) {
      cursor = (cursor as CopyTree)[p];
    } else {
      return null;
    }
  }
  return typeof cursor === 'string' ? cursor : null;
}
