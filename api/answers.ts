import { del, get, put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const ADMIN_SECRET = 'abracadabra';

export type AnswerRecord = {
  inviteId: string;
  answeredAt: string;
  date: string;
  time: string;
  activity: string;
  activityEmoji: string;
};

function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret');
}

function blobPath(inviteId: string) {
  return `answers/${inviteId}.json`;
}

function isValidId(id: string) {
  return /^[a-zA-Z0-9_-]{4,64}$/.test(id);
}

function isAuthed(req: VercelRequest) {
  const header = req.headers['x-admin-secret'];
  const fromHeader = typeof header === 'string' ? header : '';
  const fromQuery = typeof req.query.secret === 'string' ? req.query.secret : '';
  return fromHeader === ADMIN_SECRET || fromQuery === ADMIN_SECRET;
}

async function readAnswer(inviteId: string): Promise<AnswerRecord | null> {
  try {
    const file = await get(blobPath(inviteId), { access: 'private', useCache: false });
    if (!file || file.statusCode !== 200 || !file.stream) return null;
    const text = await new Response(file.stream).text();
    const parsed = JSON.parse(text) as AnswerRecord;
    if (!parsed || parsed.inviteId !== inviteId) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeAnswer(record: AnswerRecord) {
  await put(blobPath(record.inviteId), JSON.stringify(record), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
  });
}

function sanitizeAnswer(body: Record<string, unknown>, inviteId: string): AnswerRecord | null {
  const date = String(body.date ?? '').trim().slice(0, 32);
  const time = String(body.time ?? '').trim().slice(0, 16);
  const activity = String(body.activity ?? '').trim().slice(0, 400);
  const activityEmoji = String(body.activityEmoji ?? '').trim().slice(0, 64);
  if (!date && !time && !activity) return null;
  return {
    inviteId,
    answeredAt: new Date().toISOString(),
    date,
    time,
    activity,
    activityEmoji,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method === 'POST') {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    const inviteId = String(body.inviteId || body.id || '').trim();
    if (!isValidId(inviteId)) {
      res.status(400).json({ error: 'invalid inviteId' });
      return;
    }
    const answer = sanitizeAnswer(body as Record<string, unknown>, inviteId);
    if (!answer) {
      res.status(400).json({ error: 'invalid answer' });
      return;
    }
    await writeAnswer(answer);
    res.status(201).json({ ok: true, answer });
    return;
  }

  if (req.method === 'GET') {
    if (!isAuthed(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const inviteId = String(req.query.id || '').trim();
    if (!isValidId(inviteId)) {
      res.status(400).json({ error: 'invalid inviteId' });
      return;
    }
    const answer = await readAnswer(inviteId);
    res.status(200).json({ answer });
    return;
  }

  if (req.method === 'DELETE') {
    if (!isAuthed(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const inviteId = String(req.query.id || '').trim();
    if (!isValidId(inviteId)) {
      res.status(400).json({ error: 'invalid inviteId' });
      return;
    }
    try {
      await del(blobPath(inviteId));
    } catch {
      /* missing blob is fine */
    }
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'method not allowed' });
}
