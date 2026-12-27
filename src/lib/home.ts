/** Rules for what the homepage shows. Kept free of the database so they can be tested on their own. */

type Dated = { id: number; publishedAt: Date | null };

/** Beside the lead, a story older than this no longer counts as news. */
export const FRESH_DAYS = 14;
/** With fewer fresh stories than this, the homepage drops its headline column for the quieter layout. */
export const MIN_FRESH_STACK = 3;

export function isFresh(story: Dated, now = Date.now()) {
  return story.publishedAt !== null && now - story.publishedAt.getTime() <= FRESH_DAYS * 864e5;
}

/**
 * The stories beside the lead. A busy front keeps the headline column, without anything stale unless an editor pinned it.
 * A quiet front shows at most four stories in a row under the lead, so a slow week doesn't fill a column with old news.
 */
export function frontLayout<T extends Dated>(stack: T[], pinnedIds: ReadonlySet<number>, now = Date.now()): { quiet: boolean; stories: T[] } {
  // A pin keeps a story on the page, but an old pinned story doesn't make it a busy day.
  if (stack.filter((s) => isFresh(s, now)).length >= MIN_FRESH_STACK) {
    return { quiet: false, stories: stack.filter((s) => pinnedIds.has(s.id) || isFresh(s, now)) };
  }
  const pinned = stack.filter((s) => pinnedIds.has(s.id));
  const kept = new Set([...pinned, ...stack.filter((s) => !pinnedIds.has(s.id))].slice(0, 4));
  return { quiet: true, stories: stack.filter((s) => kept.has(s)) };
}

/** True when two stories were published within 30 days of each other. */
export function sameRun(a: Dated, b: Dated) {
  return a.publishedAt !== null && b.publishedAt !== null && Math.abs(a.publishedAt.getTime() - b.publishedAt.getTime()) <= 30 * 864e5;
}

/** The first `limit` stories that aren't already on the page. */
export function unseen<T extends { id: number }>(stories: T[], shown: ReadonlySet<number>, limit: number): T[] {
  return stories.filter((s) => !shown.has(s.id)).slice(0, limit);
}

/** Cuts a list to full rows of three (at most two rows), so no block sits alone. Fewer than three share one row. */
export function fullRows<T>(blocks: T[]): T[] {
  return blocks.length < 3 ? blocks : blocks.slice(0, Math.min(6, Math.floor(blocks.length / 3) * 3));
}
