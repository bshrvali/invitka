const NO_REPLIES_AZ = [
  'Yox',
  'İstəmirəm',
  'Getmirəm',
  'Heç vaxt',
  'Bu gün yox',
  'Pass',
  'Olmaz',
  'Başqa vaxt',
  'Yox-yox',
  'İmtina',
];

const NO_REPLIES_EN = [
  'Nope',
  "Don't want to",
  "Won't go",
  'No way',
  'Not today',
  'I pass',
  'Nah',
  'Miss',
  'Refuse',
  'Never',
];

export function heartsBurst(box: HTMLElement | null) {
  if (!box) return;
  const k = Math.min(1, Math.max(0.34, box.getBoundingClientRect().width / 480));
  for (let i = 0; i < 22; i++) {
    const h = document.createElement('span');
    h.textContent = ['💕', '❤️', '💖', '💛', '✨'][i % 5];
    h.style.cssText =
      'position:absolute;left:50%;top:55%;z-index:6;pointer-events:none;' +
      `font-size:${Math.round((18 + Math.random() * 22) * k)}px`;
    box.appendChild(h);
    const ang = Math.random() * Math.PI * 2;
    const dist = (120 + Math.random() * 260) * k;
    h.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
        {
          transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(1.2)`,
          opacity: 0,
        },
      ],
      { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' },
    ).onfinish = () => h.remove();
  }
}

type WireOpts = {
  yes: HTMLButtonElement | null;
  no: HTMLButtonElement | null;
  zone: HTMLElement | null;
  bounds: HTMLElement | null;
  yesAnim: string;
  noAnim: string;
  onYes?: () => void;
  lang?: 'az' | 'en';
};

export function wireAnswers(o: WireOpts): () => void {
  const { yes, no, zone, bounds } = o;
  if (!zone) return () => undefined;
  const replies = o.lang === 'en' ? NO_REPLIES_EN : NO_REPLIES_AZ;

  let attempts = 0;
  let replyIndex = 0;
  const controllers: AbortController[] = [];

  const on = (el: HTMLElement | null, type: string, fn: (e: Event) => void) => {
    if (!el) return;
    const c = new AbortController();
    controllers.push(c);
    el.addEventListener(type, fn, { signal: c.signal });
  };

  const bump = (target?: HTMLButtonElement | null) => {
    attempts++;
    const btn = target || no;
    if (btn) btn.textContent = replies[replyIndex % replies.length];
    replyIndex++;
  };

  if (yes) {
    on(yes, 'click', () => {
      if ((o.yesAnim || 'hearts') === 'hearts') heartsBurst(bounds);
      o.onYes?.();
    });
  }

  if (!no) return () => controllers.forEach((c) => c.abort());

  const mode = o.noAnim || 'runaway';

  if (mode === 'runaway') {
    const GAP = 16;
    const STEP = 120;
    const SQUASH = 0.55;
    const ON_SCREEN = 5;
    const EDGE = 8;

    const flee = () => {
      bump();
      if (!yes) return;
      const w = no.offsetWidth;
      const h = no.offsetHeight;
      const homeL = no.offsetLeft;
      const homeT = no.offsetTop;
      const yl = yes.offsetLeft;
      const yt = yes.offsetTop;
      const yw = yes.offsetWidth;
      const yh = yes.offsetHeight;
      const hitsYes = (l: number, t: number) =>
        l < yl + yw + GAP && l + w > yl - GAP && t < yt + yh + GAP && t + h > yt - GAP;

      const clamped = attempts <= ON_SCREEN;
      const cl = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

      const zr = zone.getBoundingClientRect();
      const br = (bounds || zone).getBoundingClientRect();
      const box = {
        left: Math.max(br.left, 0),
        top: Math.max(br.top, 0),
        right: Math.min(br.right, window.innerWidth),
        bottom: Math.min(br.bottom, window.innerHeight),
      };
      const limits = {
        left: box.left + EDGE - zr.left,
        top: box.top + EDGE - zr.top,
        right: box.right - EDGE - w - zr.left,
        bottom: box.bottom - EDGE - h - zr.top,
      };

      const radius = STEP * Math.min(attempts, 8);
      let dx = 0;
      let dy = 0;
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * Math.PI * 2;
        dx = Math.cos(ang) * radius;
        dy = Math.sin(ang) * radius * SQUASH;
        let l = homeL + dx;
        let top = homeT + dy;
        if (clamped) {
          l = cl(l, limits.left, limits.right);
          top = cl(top, limits.top, limits.bottom);
          dx = l - homeL;
          dy = top - homeT;
        }
        if (!hitsYes(homeL + dx, homeT + dy)) break;
      }
      no.style.transform = `translate(${dx}px, ${dy}px)`;
      no.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)';
    };

    on(no, 'pointerenter', flee);
    on(no, 'click', (e) => {
      e.preventDefault();
      flee();
    });
  } else if (mode === 'shrink') {
    on(no, 'click', (e) => {
      e.preventDefault();
      bump();
      const scale = Math.max(0.35, 1 - attempts * 0.12);
      no.style.transform = `scale(${scale})`;
      no.style.transition = 'transform .2s ease';
    });
  } else if (mode === 'multiply') {
    on(no, 'click', (e) => {
      e.preventDefault();
      bump();
      const clone = no.cloneNode(true) as HTMLButtonElement;
      clone.style.position = 'absolute';
      clone.style.left = `${Math.random() * 60}%`;
      clone.style.top = `${Math.random() * 40}%`;
      clone.style.pointerEvents = 'none';
      zone.appendChild(clone);
      setTimeout(() => clone.remove(), 1200);
    });
  } else if (mode === 'kiss') {
    on(no, 'click', (e) => {
      e.preventDefault();
      bump();
      no.style.opacity = '0';
      no.style.transform = 'scale(1.4)';
      no.style.transition = 'opacity .35s ease, transform .35s ease';
      setTimeout(() => {
        no.style.opacity = '1';
        no.style.transform = '';
      }, 700);
      const kiss = document.createElement('span');
      kiss.textContent = '😘';
      kiss.style.cssText =
        'position:absolute;left:50%;top:40%;font-size:42px;z-index:5;pointer-events:none;transform:translate(-50%,-50%)';
      (bounds || zone).appendChild(kiss);
      setTimeout(() => kiss.remove(), 800);
    });
  }

  return () => controllers.forEach((c) => c.abort());
}
