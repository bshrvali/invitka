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

export function saveInvite(state: InviteState, lang: 'az' | 'en', id = uid()): InviteRecord {
  const record: InviteRecord = {
    id,
    createdAt: new Date().toISOString(),
    lang,
    state,
  };
  const map = readAll();
  map[id] = record;
  writeAll(map);
  localStorage.setItem(LAST_ID_KEY, id);
  return record;
}

export function getInvite(id: string): InviteRecord | null {
  return readAll()[id] ?? null;
}

export function listInvites(): InviteRecord[] {
  return Object.values(readAll()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function updateInvite(
  id: string,
  state: InviteState,
  lang?: 'az' | 'en',
): InviteRecord | null {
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
  return record;
}

export function deleteInvite(id: string) {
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
}

export function duplicateInvite(id: string): InviteRecord | null {
  const existing = getInvite(id);
  if (!existing) return null;
  const clone = JSON.parse(JSON.stringify(existing.state)) as InviteState;
  return saveInvite(clone, existing.lang);
}

export function getLastInviteId(): string {
  try {
    return localStorage.getItem(LAST_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAnswer(id: string, answer: InviteAnswer) {
  localStorage.setItem(answerKey(id), JSON.stringify(answer));
}

export function getAnswer(id: string): InviteAnswer | null {
  try {
    const raw = localStorage.getItem(answerKey(id));
    return raw ? (JSON.parse(raw) as InviteAnswer) : null;
  } catch {
    return null;
  }
}

export function clearAnswer(id: string) {
  try {
    localStorage.removeItem(answerKey(id));
  } catch {
    /* ignore */
  }
}
