import { del, get, put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const ADMIN_SECRET = 'abracadabra';

type InviteRecord = {
  id: string;
  createdAt: string;
  lang: 'az' | 'en';
  state: Record<string, unknown>;
};

function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret');
}

function blobPath(id: string) {
  return `invites/${id}.json`;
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

async function readInvite(id: string): Promise<InviteRecord | null> {
  try {
    const file = await get(blobPath(id), { access: 'private', useCache: false });
    if (!file || file.statusCode !== 200 || !file.stream) return null;
    const text = await new Response(file.stream).text();
    const parsed = JSON.parse(text) as InviteRecord;
    if (!parsed || parsed.id !== id || !parsed.state) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeInvite(record: InviteRecord) {
  await put(blobPath(record.id), JSON.stringify(record), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method === 'GET') {
    const id = String(req.query.id || '').trim();
    if (!isValidId(id)) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    const invite = await readInvite(id);
    if (!invite) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    res.status(200).json({ invite });
    return;
  }

  if (req.method === 'POST') {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    const invite = (body.invite || body) as InviteRecord;
    const id = String(invite?.id || '').trim();
    if (!isValidId(id) || !invite?.state || typeof invite.state !== 'object') {
      res.status(400).json({ error: 'invalid invite' });
      return;
    }
    const lang = invite.lang === 'en' ? 'en' : 'az';
    const record: InviteRecord = {
      id,
      createdAt: String(invite.createdAt || new Date().toISOString()),
      lang,
      state: invite.state,
    };
    await writeInvite(record);
    res.status(200).json({ ok: true, invite: record });
    return;
  }

  if (req.method === 'DELETE') {
    if (!isAuthed(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const id = String(req.query.id || '').trim();
    if (!isValidId(id)) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    try {
      await del(blobPath(id));
    } catch {
      /* ignore missing */
    }
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'method not allowed' });
}
