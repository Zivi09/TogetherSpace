import { readJson, writeJson } from './storage';

const LAST_SEEN_KEY = '@ts_memos_last_seen_v1';

export async function getLastSeenMemoAt(spaceId: string | null): Promise<string | null> {
  const map = await readJson<Record<string, string>>(LAST_SEEN_KEY, {});
  return map[spaceId || 'personal'] ?? null;
}

export async function markMemosSeen(spaceId: string | null, isoTimestamp: string): Promise<void> {
  const map = await readJson<Record<string, string>>(LAST_SEEN_KEY, {});
  const key = spaceId || 'personal';
  if (!map[key] || isoTimestamp > map[key]) {
    map[key] = isoTimestamp;
    await writeJson(LAST_SEEN_KEY, map);
  }
}
