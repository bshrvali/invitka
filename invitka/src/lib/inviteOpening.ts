import type { OpeningVariant, ThemeId } from './constants';

type MountOpts = {
  variant: OpeningVariant;
  theme: ThemeId;
  target: HTMLElement;
  title: string;
  hint: string;
  skipLabel: string;
  directionRibbon: string;
  directionHeart: string;
  directionNote: string;
  noteBody: string;
  noteSign: string;
  noteEmboss: string;
  noteCaption: string;
  onOpen: () => void;
};

const COLORS: Record<ThemeId, string> = {
  coral: '#a14653',
  rose: '#9c4264',
  lavender: '#795196',
  ocean: '#36748a',
  sunset: '#a85932',
  berry: '#852d72',
  night: '#355a73',
  mint: '#347361',
  aurora: '#555792',
};

const GESTURES = new Set(['ribbon', 'heart', 'fog', 'note']);
const HEART =
  'M100 177C76 157 20 118 20 72C20 24 78 18 100 57C122 18 180 24 180 72C180 118 124 157 100 177Z';

const escape = (value: string) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
const lines = (value: string) => escape(value).replace(/\r?\n/g, '<br>');

function art(variant: string, id: string, labels: MountOpts) {
  if (variant === 'ribbon') {
    return `<svg class="opening-bow" viewBox="0 0 400 300" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-silk" x1="0" y1="0" x2=".25" y2="1"><stop stop-color="var(--silk-light)"/><stop offset=".22" stop-color="var(--silk-mid)"/><stop offset=".49" stop-color="var(--opening-accent)"/><stop offset=".67" stop-color="var(--silk-light)"/><stop offset=".79" stop-color="var(--silk-mid)"/><stop offset="1" stop-color="var(--silk-dark)"/></linearGradient>
        <linearGradient id="${id}-fold" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="var(--silk-dark)"/><stop offset=".45" stop-color="var(--opening-accent)"/><stop offset=".83" stop-color="var(--silk-mid)"/><stop offset="1" stop-color="var(--silk-dark)"/></linearGradient>
        <linearGradient id="${id}-tail"><stop stop-color="var(--silk-dark)"/><stop offset=".24" stop-color="var(--opening-accent)"/><stop offset=".58" stop-color="var(--silk-light)"/><stop offset=".78" stop-color="var(--silk-mid)"/><stop offset="1" stop-color="var(--opening-accent)"/></linearGradient>
      </defs>
      <g class="opening-tail-left"><path fill="url(#${id}-tail)" d="M195 141C172 165 157 188 138 222C123 249 100 254 95 261L128 265L152 289C155 266 180 246 190 218C200 187 206 165 211 151Z"/><path fill="url(#${id}-fold)" d="M138 222C123 249 100 254 95 261L128 265C148 253 162 243 174 220C182 204 188 181 195 164C179 187 161 210 138 222Z" opacity=".45"/></g>
      <g class="opening-tail-right"><path fill="url(#${id}-tail)" d="M203 142C230 148 247 177 282 187C311 196 329 185 349 199L331 216L329 244C303 221 280 234 255 213C227 190 219 168 197 157Z"/></g>
      <g class="opening-loop-left"><path fill="url(#${id}-silk)" d="M203 148C167 124 125 67 76 74C40 79 37 115 61 142C91 177 145 178 203 148Z"/><path fill="url(#${id}-fold)" d="M203 148C161 155 115 129 82 100C66 86 51 88 49 104C50 80 77 82 93 90C132 109 164 143 203 148Z"/><path fill="var(--silk-light)" opacity=".2" d="M61 142C93 173 145 174 193 151C144 180 91 181 61 142Z"/></g>
      <g class="opening-loop-right"><path fill="url(#${id}-silk)" d="M198 149C226 104 274 50 316 63C354 75 349 114 321 140C291 169 238 174 198 149Z"/><path fill="url(#${id}-fold)" d="M198 149C244 148 274 109 310 91C326 83 341 83 340 96C344 72 319 73 303 78C261 95 234 137 198 149Z"/><path fill="var(--silk-light)" opacity=".28" d="M209 153C256 171 297 156 321 140C292 164 248 176 209 153Z"/></g>
      <g class="opening-knot"><path fill="url(#${id}-tail)" d="M185 134Q201 126 217 134L216 164Q201 172 187 163Q191 148 185 134Z"/><path fill="var(--silk-dark)" opacity=".4" d="M186 136Q194 147 188 162L193 164Q198 148 191 134Z"/></g>
    </svg><span class="opening-ribbon-grab" aria-hidden="true"></span><span class="opening-direction">${escape(labels.directionRibbon)} <span>→</span></span>`;
  }
  if (variant === 'heart') {
    return `<span class="opening-heart-halo"></span><svg class="opening-heart" viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="${id}-heart" cx=".3" cy=".2" r=".9"><stop stop-color="#ffe1c8"/><stop offset=".36" stop-color="#ee8291"/><stop offset="1" stop-color="var(--opening-accent)"/></radialGradient></defs><path class="opening-heart-base" d="${HEART}"/><path class="opening-heart-fill" fill="url(#${id}-heart)" d="${HEART}"/></svg><span class="opening-direction">${escape(labels.directionHeart)}</span>`;
  }
  if (variant === 'fog') {
    return '<canvas class="opening-fog" width="360" height="400" aria-hidden="true"></canvas><span class="opening-glass-edge"></span>';
  }
  return `<span class="opening-letter-shadow"></span><span class="opening-sleeve-back"></span>
      <span class="opening-letter"><span class="opening-letter-rule"></span><span class="opening-handwriting">${lines(labels.noteBody)}</span><svg class="opening-ink-heart" viewBox="0 0 90 60" aria-hidden="true"><path d="M45 50C32 38 9 27 14 14C20 1 38 7 44 21C48 5 68 0 75 12C85 27 56 40 45 50M12 55Q45 49 79 54"/></svg><span class="opening-letter-sign">${escape(labels.noteSign)}</span></span>
      <span class="opening-sleeve"><span class="opening-emboss">${escape(labels.noteEmboss)}</span><span class="opening-sleeve-line"></span><span class="opening-sleeve-caption">${escape(labels.noteCaption)}</span></span><span class="opening-direction">${escape(labels.directionNote)} <span>↑</span></span>`;
}

let serial = 0;

export function mountInviteOpening(host: HTMLElement, opts: MountOpts): () => void {
  const { variant, theme, target, title, hint, skipLabel, onOpen } = opts;
  if (!GESTURES.has(variant) || !target) {
    onOpen();
    return () => undefined;
  }

  const root = document.createElement('section');
  const id = `opening-${++serial}`;
  root.className = `invite-opening opening-mode-${variant}`;
  root.style.setProperty('--opening-accent', COLORS[theme] || COLORS.coral);
  root.innerHTML = `<div class="opening-backdrop"></div>${
    variant === 'ribbon'
      ? '<div class="opening-wrap opening-wrap-vertical"></div><div class="opening-wrap opening-wrap-horizontal"></div>'
      : ''
  }
      <header class="opening-heading"><h2 class="opening-title">${lines(title)}</h2><p class="opening-hint">${lines(hint)}</p></header>
      <button type="button" class="opening-touch" aria-label="${escape(hint)}">${art(variant, id, opts)}</button>
      <button type="button" class="opening-skip">${escape(skipLabel)} <span aria-hidden="true">↗</span></button>
      <div class="opening-effects" aria-hidden="true"><i class="opening-light-ring"></i><i class="opening-light-sweep"></i><i class="opening-flash"></i></div>`;

  const old = {
    visibility: target.style.visibility,
    filter: target.style.filter,
    opacity: target.style.opacity,
    inert: (target as HTMLElement & { inert?: boolean }).inert,
    aria: target.getAttribute('aria-hidden'),
  };
  (target as HTMLElement & { inert?: boolean }).inert = true;
  target.setAttribute('aria-hidden', 'true');
  target.style.visibility = variant === 'fog' ? '' : 'hidden';
  if (variant === 'fog') {
    target.style.filter = 'blur(7px)';
    target.style.opacity = '.65';
  }
  host.classList.add('opening-host');
  host.appendChild(root);

  const touch = root.querySelector('.opening-touch') as HTMLButtonElement;
  const controller = new AbortController();
  const listen = (el: EventTarget, type: string, fn: (e: Event) => void) =>
    el.addEventListener(type, fn, { signal: controller.signal });
  const animations: Animation[] = [];
  let done = false;
  let disposed = false;
  let pointer: number | null = null;
  let origin: { x: number; y: number } | null = null;
  let frame = 0;
  let timer = 0;

  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = (el: Element | null, keys: Keyframe[], options: KeyframeAnimationOptions = {}) => {
    if (!el || calm()) return;
    animations.push(
      el.animate(keys, {
        duration: 900,
        easing: 'cubic-bezier(.2,.7,.2,1)',
        fill: 'both',
        ...options,
      }),
    );
  };

  function restore() {
    target.style.visibility = old.visibility;
    target.style.filter = old.filter;
    target.style.opacity = old.opacity;
    (target as HTMLElement & { inert?: boolean }).inert = old.inert;
    if (old.aria === null) target.removeAttribute('aria-hidden');
    else target.setAttribute('aria-hidden', old.aria);
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    animations.forEach((a) => a.cancel());
    restore();
    root.remove();
    host.classList.remove('opening-host');
  }

  function particles() {
    const effects = root.querySelector('.opening-effects')!;
    const count = variant === 'fog' ? 14 : 22;
    const radius = Math.min(host.clientWidth, 600) * 0.62;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      p.className = `opening-particle ${
        variant === 'heart' ? 'opening-particle-heart' : variant === 'fog' ? 'opening-droplet' : ''
      }`;
      if (variant === 'heart') p.innerHTML = `<svg viewBox="0 0 200 200"><path d="${HEART}"/></svg>`;
      const angle = i * 2.39996;
      const distance = radius * (0.5 + (i % 5) / 9);
      const x = Math.cos(angle) * distance;
      const y = variant === 'fog' ? 190 + i * 12 : Math.sin(angle) * distance;
      if (variant === 'fog') {
        p.style.left = `${10 + i * 6}%`;
        p.style.top = `${20 + (i % 4) * 12}%`;
      }
      p.style.width = `${variant === 'heart' ? 10 + (i % 4) * 3 : variant === 'fog' ? 3 + (i % 3) : 3 + (i % 4)}px`;
      effects.appendChild(p);
      animate(
        p,
        [
          { transform: 'translate(0,0) scale(.1)', opacity: 0 },
          { opacity: 0.95, offset: 0.15 },
          {
            transform: `translate(${variant === 'fog' ? x * 0.1 : x}px,${y}px) rotate(${i * 29}deg) scale(.5)`,
            opacity: 0,
          },
        ],
        { duration: 880, delay: 300 + (i % 5) * 40, easing: 'cubic-bezier(.12,.5,.3,1)' },
      );
    }
  }

  function revealTarget() {
    const r = target.getBoundingClientRect();
    const paper = root.querySelector('.opening-letter') as HTMLElement | null;
    const p = paper?.getBoundingClientRect();
    target.style.visibility = '';
    target.style.filter = old.filter;
    target.style.opacity = old.opacity;
    if (variant === 'note' && p && r.width && r.height && paper) {
      const dx = p.x + p.width / 2 - r.x - r.width / 2;
      const dy = p.y + p.height / 2 - r.y - r.height / 2;
      animate(
        target,
        [
          {
            transform: `translate(${dx}px,${dy}px) scale(${p.width / r.width},${p.height / r.height})`,
            opacity: 0,
            backgroundColor: '#fbf6ee',
            borderRadius: '3px',
          },
          { opacity: 1, offset: 0.3 },
          {
            transform: 'none',
            opacity: 1,
            backgroundColor: getComputedStyle(target).backgroundColor,
            borderRadius: getComputedStyle(target).borderRadius,
          },
        ],
        { delay: 290, duration: 950 },
      );
      animate(
        paper,
        [
          { transform: getComputedStyle(paper).transform, opacity: 1 },
          {
            transform: `translate(${r.x + r.width / 2 - p.x - p.width / 2}px,${r.y + r.height / 2 - p.y - p.height / 2}px) scale(${r.width / p.width},${r.height / p.height}) rotate(0deg)`,
            opacity: 0,
          },
        ],
        { delay: 200, duration: 660 },
      );
    } else if (variant === 'fog') {
      animate(
        target,
        [
          { filter: 'blur(7px)', opacity: 0.65, transform: 'scale(.97)' },
          { filter: old.filter || 'blur(0px)', opacity: 1, transform: 'none' },
        ],
        { duration: 1100, delay: 100 },
      );
    } else {
      animate(
        target,
        [
          {
            opacity: 0,
            transform:
              variant === 'heart'
                ? 'scale(.86)'
                : 'perspective(1000px) rotateX(9deg) scale(.9) translateY(30px)',
            filter: 'blur(8px)',
          },
          { opacity: 1, transform: 'none', filter: 'blur(0px)' },
        ],
        { duration: 950, delay: variant === 'heart' ? 320 : 250 },
      );
    }
    if (variant !== 'fog') {
      [...target.children]
        .filter((el) => getComputedStyle(el).display !== 'none')
        .forEach((el, i) => {
          animate(
            el,
            [
              { opacity: 0, transform: 'translateY(15px) scale(.96)', filter: 'blur(3px)' },
              { opacity: 1, transform: 'none', filter: 'blur(0px)' },
            ],
            { duration: 570, delay: 470 + Math.min(i, 4) * 95 },
          );
        });
    }
  }

  const canvas = root.querySelector('canvas') as HTMLCanvasElement | null;
  const ctx = canvas?.getContext('2d', { willReadFrequently: true }) ?? null;
  let lastPoint: { x: number; y: number } | null = null;
  let lastCheck = 0;
  let wipeOrigin = { x: 180, y: 200 };

  if (ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 360, 400);
    gradient.addColorStop(0, '#eef4f4ed');
    gradient.addColorStop(0.45, '#cbdfe3ed');
    gradient.addColorStop(1, '#e0e9eeed');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 360, 400);
    for (let i = 0; i < 65; i++) {
      const x = (i * 71 + 19) % 360;
      const y = (i * 47 + 23) % 400;
      ctx.fillStyle = '#ffffff70';
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + (i % 2), 3 + (i % 5), -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.lineWidth = 56;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function checkWipe() {
    if (!ctx || done) return;
    const pixels = ctx.getImageData(0, 0, 360, 400).data;
    let clear = 0;
    let total = 0;
    for (let i = 3; i < pixels.length; i += 64) {
      total++;
      if (pixels[i] < 80) clear++;
    }
    if (clear / total > 0.3) finish();
  }

  function dissolveFog() {
    if (!ctx) return;
    const start = performance.now();
    const dissolve = (now: number) => {
      if (disposed) return;
      const progress = Math.max(0, Math.min(1, (now - start) / 950));
      ctx.beginPath();
      ctx.arc(wipeOrigin.x, wipeOrigin.y, 600 * (1 - Math.pow(1 - progress, 2)), 0, Math.PI * 2);
      ctx.fill();
      if (progress < 1) frame = requestAnimationFrame(dissolve);
    };
    frame = requestAnimationFrame(dissolve);
  }

  function finish() {
    if (done || disposed) return;
    done = true;
    cancelAnimationFrame(frame);
    touch.disabled = true;
    (root.querySelector('.opening-skip') as HTMLButtonElement).disabled = true;
    if (!calm()) {
      revealTarget();
      particles();
      root.classList.add('opening-done');
      if (variant === 'fog') dissolveFog();
    }
    timer = window.setTimeout(
      () => {
        destroy();
        onOpen();
      },
      calm() ? 0 : 1350,
    );
  }

  function setProgress(p: number) {
    const value = Math.max(0, Math.min(1, p));
    root.style.setProperty('--opening-progress', value.toFixed(3));
    if (value >= 1) finish();
  }

  function wipe(e: PointerEvent) {
    if (!ctx || !canvas) return;
    const r = canvas.getBoundingClientRect();
    const pt = {
      x: ((e.clientX - r.left) * 360) / r.width,
      y: ((e.clientY - r.top) * 400) / r.height,
    };
    wipeOrigin = {
      x: Math.max(0, Math.min(360, pt.x)),
      y: Math.max(0, Math.min(400, pt.y)),
    };
    ctx.beginPath();
    ctx.moveTo((lastPoint || pt).x, (lastPoint || pt).y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 28, 0, Math.PI * 2);
    ctx.fill();
    lastPoint = pt;
    if (performance.now() - lastCheck > 100) {
      lastCheck = performance.now();
      checkWipe();
    }
  }

  listen(touch, 'pointerdown', (ev) => {
    const e = ev as PointerEvent;
    if (done || pointer !== null || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    origin = { x: e.clientX, y: e.clientY };
    touch.setPointerCapture(pointer);
    root.classList.add('opening-active');
    if (variant === 'heart') {
      const start = performance.now();
      const warm = (now: number) => {
        if (disposed || done) return;
        setProgress((now - start) / 1500);
        if (!done) frame = requestAnimationFrame(warm);
      };
      frame = requestAnimationFrame(warm);
    } else if (variant === 'fog') {
      lastPoint = null;
      wipe(e);
    }
  });

  listen(touch, 'pointermove', (ev) => {
    const e = ev as PointerEvent;
    if (e.pointerId !== pointer || done || !origin) return;
    if (variant === 'fog') wipe(e);
    else if (variant !== 'heart') {
      const distance = variant === 'note' ? origin.y - e.clientY : e.clientX - origin.x;
      setProgress(distance / (touch.clientWidth * (variant === 'ribbon' ? 0.2 : 0.32)));
    }
  });

  function release(e: Event) {
    const pe = e as PointerEvent;
    if (pe.pointerId !== pointer) return;
    pointer = null;
    lastPoint = null;
    if (!done) cancelAnimationFrame(frame);
    root.classList.remove('opening-active');
    if (!done) {
      if (variant === 'fog') checkWipe();
      else setProgress(0);
    }
  }

  (['pointerup', 'pointercancel', 'lostpointercapture'] as const).forEach((type) =>
    listen(touch, type, release),
  );
  listen(document, 'visibilitychange', () => {
    if (document.hidden && pointer !== null) release({ pointerId: pointer } as PointerEvent);
  });
  listen(touch, 'click', (e) => {
    if ((e as MouseEvent).detail === 0) finish();
  });
  listen(root.querySelector('.opening-skip')!, 'click', () => finish());

  return destroy;
}
