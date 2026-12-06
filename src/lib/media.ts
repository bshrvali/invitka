export function isSticker(src: string): boolean {
  return /notoemoji/.test(src) || /\/stickers\//.test(src) || /\.gif(\?|$)/i.test(src);
}

export function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function downscale(file: File, maxDim: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width: w, height: h } = img;
        if (w > maxDim || h > maxDim) {
          const k = maxDim / Math.max(w, h);
          w = Math.round(w * k);
          h = Math.round(h * k);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function fillPreviewVars(
  text: string,
  activityName?: string,
  demos?: { date: string; time: string; activity: string },
): string {
  const date = demos?.date ?? '«şənbə, 26 iyul»';
  const time = demos?.time ?? '«19:00»';
  const activity = activityName ? `«${activityName}»` : (demos?.activity ?? '«aktivite»');
  return (text || '')
    .replaceAll('{date}', date)
    .replaceAll('{time}', time)
    .replaceAll('{activity}', activity)
    // legacy placeholders from older drafts
    .replaceAll('{Дата}', date)
    .replaceAll('{Время}', time)
    .replaceAll('{Занятие}', activity);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function localParts(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return { date: '', time: '' };
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
}

/** Local calendar day as YYYY-MM-DD (for `<input type="date" min>`). */
export function todayISODate(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/** YYYY-MM-DD → DD.MM.YYYY */
export function formatDisplayDate(isoDate: string): string {
  const raw = (isoDate || '').trim();
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}.${m[2]}.${m[1]}`;
  const dotted = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (dotted) return raw;
  return raw;
}

/** Normalize to HH:MM */
export function formatDisplayTime(time: string): string {
  const raw = (time || '').trim();
  const m = raw.match(/^(\d{1,2}):(\d{2})/);
  if (m) return `${pad2(Number(m[1]))}:${m[2]}`;
  return raw;
}

/** Combined DD.MM.YYYY HH:MM */
export function formatDisplayDateTime(date: string, time: string): string {
  const d = formatDisplayDate(date);
  const tm = formatDisplayTime(time);
  if (d && tm) return `${d} ${tm}`;
  return d || tm;
}

/** ISO / Date → DD.MM.YYYY HH:MM (local). */
export function formatIsoDateTime(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return iso || '';
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}`;
}

/** True when the chosen local date/time is already in the past. */
export function isPastDateTime(date: string, time = '23:59', now = Date.now()): boolean {
  const d = (date || '').trim();
  if (!d) return true;
  const tm = formatDisplayTime(time || '23:59') || '23:59';
  const stamp = Date.parse(`${d}T${tm}:00`);
  if (!Number.isFinite(stamp)) return true;
  return stamp < now;
}
