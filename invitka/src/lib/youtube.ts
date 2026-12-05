/** Extract a YouTube video id from common URL shapes or a bare id. */
export function parseYouTubeId(input: string): string {
  const raw = input.trim();
  if (!raw) return '';
  if (/^[\w-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace(/^\//, '').slice(0, 11);
    }
    const v = url.searchParams.get('v');
    if (v && /^[\w-]{11}$/.test(v)) return v;
    const embed = url.pathname.match(/\/embed\/([\w-]{11})/);
    if (embed) return embed[1];
    const shorts = url.pathname.match(/\/shorts\/([\w-]{11})/);
    if (shorts) return shorts[1];
  } catch {
    /* ignore */
  }
  return '';
}

export function youtubeThumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeEmbedSrc(id: string, autoplay = false) {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  if (autoplay) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

export const YOUTUBE_PRESETS = [
  { id: '2Vv-BfVoq4g', title: 'Ed Sheeran — Perfect', titleAz: 'Ed Sheeran — Perfect' },
  { id: '450p7goxZqg', title: 'John Legend — All of Me', titleAz: 'John Legend — All of Me' },
  { id: 'hT_nvWreIhg', title: 'OneRepublic — Counting Stars', titleAz: 'OneRepublic — Counting Stars' },
  { id: 'JGwWNGJdvx8', title: 'Ed Sheeran — Shape of You', titleAz: 'Ed Sheeran — Shape of You' },
  { id: 'kJQP7kiw5Fk', title: 'Luis Fonsi — Despacito', titleAz: 'Luis Fonsi — Despacito' },
] as const;
