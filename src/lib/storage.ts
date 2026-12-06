import type { InviteState } from './constants';

export type InviteRecord = {
  id: string;
  createdAt: string;
  lang: 'az' | 'en';
  state: InviteState;
};

export type InviteAnswer = {
  answeredAt: string;
  date: string;
  time: string;
  activity: string;
  activityEmoji: string;
};

const INVITES_KEY = 'ik_invites';
const LAST_ID_KEY = 'ik_last_invite_id';
const answerKey = (id: string) => `ik_answer:${id}`;

function readAll(): Record<string, InviteRecord> {
  try {
    const raw = localStorage.getItem(INVITES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, InviteRecord>) : {};
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, InviteRecord>) {
  localStorage.setItem(INVITES_KEY, JSON.stringify(map));
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function cacheInvite(record: InviteRecord) {
  const map = readAll();
  map[record.id] = record;
  writeAll(map);
  try {
    localStorage.setItem(LAST_ID_KEY, record.id);
  } catch {
    /* ignore */
  }
}

async function pushRemoteInvite(record: InviteRecord): Promise<void> {
  const res = await fetch('/api/invites', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ invite: record }),
  });
  if (!res.ok) {
    throw new Error(`invite_save_${res.status}`);
  }
}

export async function fetchRemoteInvite(id: string): Promise<InviteRecord | null> {
  if (!id) return null;
  try {
    const res = await fetch(`/api/invites?id=${encodeURIComponent(id)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`invite_fetch_${res.status}`);
    const data = (await res.json()) as { invite?: InviteRecord };
    if (!data.invite?.id || !data.invite.state) return null;
    return data.invite;
  } catch {
    return null;
  }
}

/** Save locally and publish to the server so other browsers can open the link. */
export async function publishInvite(
  state: InviteState,
  lang: 'az' | 'en',
  id = uid(),
): Promise<InviteRecord> {
  const record: InviteRecord = {
    id,
    createdAt: new Date().toISOString(),
    lang,
    state,
  };
  cacheInvite(record);
  await pushRemoteInvite(record);
  return record;
}

/** @deprecated prefer publishInvite — kept for sync helpers */
export function saveInvite(state: InviteState, lang: 'az' | 'en', id = uid()): InviteRecord {
  const record: InviteRecord = {
    id,
    createdAt: new Date().toISOString(),
    lang,
    state,
  };
  cacheInvite(record);
  void pushRemoteInvite(record).catch(() => undefined);
  return record;
}

export function getInvite(id: string): InviteRecord | null {
  return readAll()[id] ?? null;
}

export function listInvites(): InviteRecord[] {
  return Object.values(readAll()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateInvite(
  id: string,
  state: InviteState,
  lang?: 'az' | 'en',
): Promise<InviteRecord | null> {
  const map = readAll();
  const existing = map[id];
  if (!existing) return null;
  const record: InviteRecord = {
    ...existing,
    lang: lang ?? existing.lang,
    state,
  };
  map[id] = record;
  writeAll(map);
  await pushRemoteInvite(record);
  return record;
}

export async function deleteInvite(id: string) {
  const map = readAll();
  delete map[id];
  writeAll(map);
  clearAnswer(id);
  try {
    if (localStorage.getItem(LAST_ID_KEY) === id) {
      const next = Object.keys(map)[0];
      if (next) localStorage.setItem(LAST_ID_KEY, next);
      else localStorage.removeItem(LAST_ID_KEY);
    }
  } catch {
    /* ignore */
  }
  try {
    await fetch(`/api/invites?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Admin-Secret': 'abracadabra' },
    });
  } catch {
    /* ignore remote failures */
  }
}

export async function duplicateInvite(id: string): Promise<InviteRecord | null> {
  const existing = getInvite(id);
  if (!existing) return null;
  const clone = JSON.parse(JSON.stringify(existing.state)) as InviteState;
  return publishInvite(clone, existing.lang);
}

export function getLastInviteId(): string {
  try {
    return localStorage.getItem(LAST_ID_KEY) || '';
  } catch {
    return '';
  }
}

const ADMIN_SECRET = 'abracadabra';

export function saveAnswer(id: string, answer: InviteAnswer) {
  localStorage.setItem(answerKey(id), JSON.stringify(answer));
}

/** Save locally and publish so the invite creator can see the choice in /admin. */
export async function publishAnswer(id: string, answer: InviteAnswer): Promise<void> {
  saveAnswer(id, answer);
  const res = await fetch('/api/answers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteId: id, ...answer }),
    keepalive: true,
  });
  if (!res.ok) throw new Error(`answer_save_${res.status}`);
}

export function getAnswer(id: string): InviteAnswer | null {
  try {
    const raw = localStorage.getItem(answerKey(id));
    return raw ? (JSON.parse(raw) as InviteAnswer) : null;
  } catch {
    return null;
  }
}

/** Fetch the recipient's answer (admin). Falls back to local cache. */
export async function fetchRemoteAnswer(id: string): Promise<InviteAnswer | null> {
  if (!id) return null;
  try {
    const res = await fetch(`/api/answers?id=${encodeURIComponent(id)}`, {
      headers: { 'X-Admin-Secret': ADMIN_SECRET },
    });
    if (!res.ok) return getAnswer(id);
    const data = (await res.json()) as {
      answer?: (InviteAnswer & { inviteId?: string }) | null;
    };
    if (!data.answer) return null;
    const answer: InviteAnswer = {
      answeredAt: data.answer.answeredAt,
      date: data.answer.date,
      time: data.answer.time,
      activity: data.answer.activity,
      activityEmoji: data.answer.activityEmoji,
    };
    saveAnswer(id, answer);
    return answer;
  } catch {
    return getAnswer(id);
  }
}

export function clearAnswer(id: string) {
  try {
    localStorage.removeItem(answerKey(id));
  } catch {
    /* ignore */
  }
}

export async function clearAnswerRemote(id: string): Promise<void> {
  clearAnswer(id);
  try {
    await fetch(`/api/answers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Admin-Secret': ADMIN_SECRET },
    });
  } catch {
    /* ignore */
  }
}

export function cacheInviteLocally(record: InviteRecord) {
  const map = readAll();
  map[record.id] = record;
  writeAll(map);
}
