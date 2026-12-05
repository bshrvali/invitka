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
};

const ADMIN_SECRET = 'abracadabra';
const ADMIN_SESSION_KEY = 'ik_admin_ok';

export function isAdminUnlocked(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function unlockAdmin(secret: string): boolean {
  if (secret.trim() !== ADMIN_SECRET) return false;
  try {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
  } catch {
    /* ignore */
  }
  return true;
}

export function lockAdmin() {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function collectClientMeta() {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const screenObj = typeof screen !== 'undefined' ? screen : null;
  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }
  return {
    userAgent: nav?.userAgent || '',
    language: nav?.language || '',
    languages: nav?.languages ? Array.from(nav.languages) : [],
    platform: (nav as Navigator & { userAgentData?: { platform?: string } })?.userAgentData
      ?.platform
      || nav?.platform
      || '',
    vendor: nav?.vendor || '',
    screen: screenObj ? `${screenObj.width}×${screenObj.height}` : '',
    viewport:
      typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : '',
    timezone,
    touch: typeof navigator !== 'undefined' ? navigator.maxTouchPoints > 0 : false,
  };
}

export async function trackInviteVisit(inviteId: string): Promise<void> {
  if (!inviteId) return;
  try {
    await fetch('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteId, ...collectClientMeta() }),
      keepalive: true,
    });
  } catch {
    /* ignore tracking failures */
  }
}

export async function fetchInviteVisits(inviteId: string): Promise<VisitRecord[]> {
  const res = await fetch(`/api/visits?id=${encodeURIComponent(inviteId)}`, {
    headers: { 'X-Admin-Secret': ADMIN_SECRET },
  });
  if (!res.ok) {
    throw new Error(`visits_${res.status}`);
  }
  const data = (await res.json()) as { visits?: VisitRecord[] };
  return Array.isArray(data.visits) ? data.visits : [];
}
