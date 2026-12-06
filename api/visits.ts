import { get, put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const ADMIN_SECRET = 'abracadabra';
const MAX_VISITS = 200;

type LocationStatus = 'granted' | 'denied' | 'unsupported' | 'error' | 'skipped';

export type VisitRecord = {
  id: string;
  inviteId: string;
  at: string;
  ip: string;
  userAgent: string;
  language: string;
  languages: string[];
  platform: string;
  vendor: string;
  screen: string;
  viewport: string;
  timezone: string;
  touch: boolean;
  browser: string;
  os: string;
  deviceType: string;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  locationStatus: LocationStatus;
};

function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret');
}

function clientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0]!.trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) return forwarded[0].trim();
  const real = req.headers['x-real-ip'];
  if (typeof real === 'string' && real.trim()) return real.trim();
  const vercel = req.headers['x-vercel-forwarded-for'];
  if (typeof vercel === 'string' && vercel.trim()) {
    return vercel.split(',')[0]!.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function parseUa(ua: string): { browser: string; os: string; deviceType: string } {
  const s = ua || '';
  let os = 'Unknown';
  if (/Android/i.test(s)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(s)) os = 'iOS';
  else if (/Windows NT/i.test(s)) os = 'Windows';
  else if (/Mac OS X/i.test(s)) os = 'macOS';
  else if (/Linux/i.test(s)) os = 'Linux';
  else if (/CrOS/i.test(s)) os = 'ChromeOS';

  let browser = 'Unknown';
  if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/Chrome\//i.test(s) && !/Edg\//i.test(s)) browser = 'Chrome';
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = 'Safari';
  else if (/Firefox\//i.test(s)) browser = 'Firefox';
  else if (/SamsungBrowser/i.test(s)) browser = 'Samsung Internet';

  let deviceType = 'desktop';
  if (/Mobi|Android.*Mobile|iPhone/i.test(s)) deviceType = 'mobile';
  else if (/iPad|Tablet|Android(?!.*Mobile)/i.test(s)) deviceType = 'tablet';

  return { browser, os, deviceType };
}

function blobPath(inviteId: string) {
  return `visits/${inviteId}.json`;
}

async function readVisits(inviteId: string): Promise<VisitRecord[]> {
  try {
    const file = await get(blobPath(inviteId), { access: 'private', useCache: false });
    if (!file || file.statusCode !== 200 || !file.stream) return [];
    const text = await new Response(file.stream).text();
    const parsed = JSON.parse(text) as VisitRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeVisits(inviteId: string, visits: VisitRecord[]) {
  await put(blobPath(inviteId), JSON.stringify(visits), {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
  });
}

function isAuthed(req: VercelRequest) {
  const header = req.headers['x-admin-secret'];
  const fromHeader = typeof header === 'string' ? header : '';
  const fromQuery = typeof req.query.secret === 'string' ? req.query.secret : '';
  return fromHeader === ADMIN_SECRET || fromQuery === ADMIN_SECRET;
}

function parseCoord(value: unknown, min: number, max: number): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function parseLocationStatus(value: unknown): LocationStatus {
  const allowed: LocationStatus[] = ['granted', 'denied', 'unsupported', 'error', 'skipped'];
  return allowed.includes(value as LocationStatus) ? (value as LocationStatus) : 'skipped';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method === 'POST') {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    const inviteId = String(body.inviteId || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(inviteId)) {
      res.status(400).json({ error: 'invalid inviteId' });
      return;
    }

    const userAgent =
      String(body.userAgent || req.headers['user-agent'] || '').slice(0, 500) || 'unknown';
    const parsed = parseUa(userAgent);
    const lat = parseCoord(body.lat, -90, 90);
    const lng = parseCoord(body.lng, -180, 180);
    const accuracyRaw = typeof body.accuracy === 'number' ? body.accuracy : Number(body.accuracy);
    const accuracy =
      Number.isFinite(accuracyRaw) && accuracyRaw >= 0 ? Math.min(accuracyRaw, 100_000) : null;
    const locationStatus = parseLocationStatus(body.locationStatus);

    const visit: VisitRecord = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      inviteId,
      at: new Date().toISOString(),
      ip: clientIp(req),
      userAgent,
      language: String(body.language || '').slice(0, 32),
      languages: Array.isArray(body.languages)
        ? body.languages.map((x: unknown) => String(x).slice(0, 16)).slice(0, 8)
        : [],
      platform: String(body.platform || '').slice(0, 64),
      vendor: String(body.vendor || '').slice(0, 64),
      screen: String(body.screen || '').slice(0, 32),
      viewport: String(body.viewport || '').slice(0, 32),
      timezone: String(body.timezone || '').slice(0, 64),
      touch: Boolean(body.touch),
      browser: parsed.browser,
      os: parsed.os,
      deviceType: parsed.deviceType,
      lat: locationStatus === 'granted' ? lat : null,
      lng: locationStatus === 'granted' ? lng : null,
      accuracy: locationStatus === 'granted' ? accuracy : null,
      locationStatus,
    };

    const existing = await readVisits(inviteId);
    const next = [visit, ...existing].slice(0, MAX_VISITS);
    await writeVisits(inviteId, next);
    res.status(201).json({ ok: true, id: visit.id });
    return;
  }

  if (req.method === 'GET') {
    if (!isAuthed(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const inviteId = String(req.query.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(inviteId)) {
      res.status(400).json({ error: 'invalid inviteId' });
      return;
    }
    const visits = await readVisits(inviteId);
    res.status(200).json({ visits });
    return;
  }

  if (req.method === 'DELETE') {
    if (!isAuthed(req)) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const inviteId = String(req.query.id || '').trim();
    const visitId = String(req.query.visitId || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(inviteId) || !visitId) {
      res.status(400).json({ error: 'invalid id' });
      return;
    }
    const visits = await readVisits(inviteId);
    const next = visits.filter((v) => v.id !== visitId);
    await writeVisits(inviteId, next);
    res.status(200).json({ visits: next });
    return;
  }

  res.status(405).json({ error: 'method not allowed' });
}
