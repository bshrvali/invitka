import type { Lang } from '../i18n/types';
import { az } from '../i18n/az';
import { en } from '../i18n/en';

export type ThemeId =
  | 'coral'
  | 'rose'
  | 'lavender'
  | 'ocean'
  | 'sunset'
  | 'berry'
  | 'night'
  | 'mint'
  | 'aurora';

export type OpeningVariant = 'ribbon' | 'heart' | 'fog' | 'note' | 'scheduled' | 'none';
export type YesAnim = 'hearts' | 'none';
export type NoAnim = 'runaway' | 'shrink' | 'multiply' | 'kiss';
export type DateMode = 'recipient' | 'suggested';

export interface Activity {
  emoji: string;
  name: string;
}

export interface AlbumPhoto {
  url: string;
  caption: string;
}

export interface InviteState {
  opening: OpeningVariant;
  openingTitle: string;
  openingHint: string;
  openAt: string;
  scheduledSticker: string;
  theme: ThemeId;
  image1: string;
  question: string;
  yesText: string;
  noText: string;
  yesAnim: YesAnim;
  noAnim: NoAnim;
  confirmTitle: string;
  confirmSub: string;
  confirmBtn: string;
  image2: string;
  dateTitle: string;
  dateBtn: string;
  imageDate: string;
  dateMode: DateMode;
  dateOptions: string[];
  actTitle: string;
  actSub: string;
  imageAct: string;
  activities: Activity[];
  /** Recipient may type their own activity instead of picking a preset. */
  actAllowCustom: boolean;
  /** Recipient may select more than one activity. */
  actAllowMulti: boolean;
  /** Ask the recipient for browser geolocation on the first invite screen. */
  askLocation: boolean;
  finalTitle: string;
  finalDesc: string;
  imageFinal: string;
  /** YouTube URL or 11-char video id */
  music: string;
  secretMsg: string;
  album: AlbumPhoto[];
  voice: string;
}

const dict = (lang: Lang) => (lang === 'en' ? en : az);

export const THEME_META: { id: ThemeId; css: string; nameKey: keyof typeof az }[] = [
  { id: 'coral', css: 'linear-gradient(150deg,#9E3D55,#C45C48)', nameKey: 'vibeCoral' },
  { id: 'rose', css: 'linear-gradient(150deg,#B45A78,#D9A08C)', nameKey: 'vibeRose' },
  { id: 'lavender', css: 'linear-gradient(150deg,#6E6A9A,#B8A4C9)', nameKey: 'vibeLavender' },
  { id: 'ocean', css: 'linear-gradient(150deg,#2F7A72,#4A90A8)', nameKey: 'vibeOcean' },
  { id: 'sunset', css: 'linear-gradient(150deg,#C46B2D,#9E3D55)', nameKey: 'vibeSunset' },
  { id: 'berry', css: 'linear-gradient(150deg,#8B2F4A,#6B3A6E)', nameKey: 'vibeBerry' },
  { id: 'night', css: 'linear-gradient(150deg,#171C24,#2C5364)', nameKey: 'vibeNight' },
  { id: 'mint', css: 'linear-gradient(150deg,#2F7A72,#1F7A4D)', nameKey: 'vibeMint' },
  { id: 'aurora', css: 'linear-gradient(160deg,#1A2230,#355A73)', nameKey: 'vibeAurora' },
];

/** @deprecated use THEME_META + t() */
export const THEMES = THEME_META.map((t) => ({
  id: t.id,
  css: t.css,
  name: az[t.nameKey],
}));

export const OPENING_META: {
  id: OpeningVariant;
  icon: string;
  titleKey: keyof typeof az;
  hintKey?: keyof typeof az;
  className?: string;
}[] = [
  { id: 'ribbon', icon: '🎀', titleKey: 'openingRibbon', hintKey: 'openingRibbonHint' },
  { id: 'heart', icon: '♥', titleKey: 'openingHeart', hintKey: 'openingHeartHint' },
  { id: 'fog', icon: '☁', titleKey: 'openingFog', hintKey: 'openingFogHint' },
  { id: 'note', icon: '💌', titleKey: 'openingNote', hintKey: 'openingNoteHint' },
  {
    id: 'scheduled',
    icon: '⏳',
    titleKey: 'openingScheduled',
    hintKey: 'openingScheduledHint',
    className: 'opening-scheduled',
  },
  { id: 'none', icon: '', titleKey: 'openingNone', className: 'opening-none' },
];

export const OPENINGS = OPENING_META;

export function openingDefaults(lang: Lang, variant: Exclude<OpeningVariant, 'none'>) {
  const d = dict(lang);
  const map = {
    ribbon: { title: d.dRibbonTitle, hint: d.dRibbonHint },
    heart: { title: d.dHeartTitle, hint: d.dHeartHint },
    fog: { title: d.dFogTitle, hint: d.dFogHint },
    note: { title: d.dNoteTitle, hint: d.dNoteHint },
    scheduled: { title: d.dSchedTitle, hint: d.dSchedHint },
  } as const;
  return map[variant];
}

export const OPENING_DEFAULTS = {
  ribbon: openingDefaults('az', 'ribbon'),
  heart: openingDefaults('az', 'heart'),
  fog: openingDefaults('az', 'fog'),
  note: openingDefaults('az', 'note'),
  scheduled: openingDefaults('az', 'scheduled'),
};

const notoUrl = (cp: string) =>
  `https://fonts.gstatic.com/s/e/notoemoji/latest/${cp}/512.gif`;

const EMOJI_CP = [
  '1f60d', '1f618', '1f970', '1f496', '1f498', '1f49d', '1f48c', '2764_fe0f', '1f339', '1f381',
  '1f942', '1f63b', '1f355', '1f3ac', '1f389', '2728', '1f525', '1f338', '2615', '1f37f',
];

export const STICKERS = [
  '/stickers/s4.webp',
  '/stickers/s5.webp',
  '/stickers/s6.webp',
  '/stickers/s7.webp',
  '/stickers/s8.webp',
  '/stickers/s9.webp',
  '/stickers/s10.webp',
  ...EMOJI_CP.map(notoUrl),
];

export const ACT_PRESET_DEFS = [
  {
    catKey: 'catActivities' as const,
    items: [
      ['🎬', 'Cinema', 'Kino'],
      ['🌳', 'Walk', 'Gəzinti'],
      ['🧺', 'Picnic', 'Piknik'],
      ['🎳', 'Bowling', 'Boulinq'],
      ['🎲', 'Board games', 'Masaüstü oyunlar'],
      ['🎤', 'Karaoke', 'Karaoke'],
      ['🚲', 'Bike ride', 'Velosiped'],
      ['🎨', 'Workshop', 'Master-klass'],
    ] as [string, string, string][],
  },
  {
    catKey: 'catFood' as const,
    items: [
      ['🍕', 'Pizza', 'Pizza'],
      ['🍣', 'Sushi', 'Suşi'],
      ['🍝', 'Pasta', 'Pasta'],
      ['🍔', 'Burgers', 'Burger'],
      ['🌮', 'Tacos', 'Tako'],
      ['🥗', 'Salad', 'Salat'],
      ['🍰', 'Dessert', 'Dessert'],
      ['🍦', 'Ice cream', 'Dondurma'],
    ] as [string, string, string][],
  },
  {
    catKey: 'catDrinks' as const,
    items: [
      ['☕', 'Coffee', 'Qəhvə'],
      ['🍵', 'Tea', 'Çay'],
      ['🍫', 'Cocoa', 'Kakao'],
      ['🍋', 'Lemonade', 'Limonad'],
      ['🧋', 'Bubble tea', 'Bubble tea'],
      ['🥤', 'Smoothie', 'Smuzi'],
      ['🍷', 'Wine', 'Şərab'],
      ['🍹', 'Cocktail', 'Kokteyl'],
    ] as [string, string, string][],
  },
  {
    catKey: 'catPlaces' as const,
    items: [
      ['☕', 'Café', 'Kafe'],
      ['🍽️', 'Restaurant', 'Restoran'],
      ['🌳', 'Park', 'Park'],
      ['🏛️', 'Museum', 'Muzey'],
      ['🎭', 'Theatre', 'Teatr'],
      ['🖼️', 'Gallery', 'Qalereya'],
      ['🌊', 'Embankment', 'Sahil'],
      ['🏠', 'At home', 'Evdə'],
    ] as [string, string, string][],
  },
  {
    catKey: 'catCinema' as const,
    items: [
      ['😂', 'Comedy', 'Komediya'],
      ['💕', 'Romance', 'Melodram'],
      ['🚀', 'Sci-fi', 'Fantastika'],
      ['🕵️', 'Mystery', 'Detektiv'],
      ['👻', 'Horror', 'Qorxu'],
      ['⚡', 'Action', 'Döyüş'],
      ['🎭', 'Drama', 'Drama'],
      ['🧸', 'Animation', 'Multfilm'],
    ] as [string, string, string][],
  },
];

export function actPresets(lang: Lang) {
  return ACT_PRESET_DEFS.map((cat) => ({
    name: dict(lang)[cat.catKey],
    items: cat.items.map(([emoji, enName, azName]) => [emoji, lang === 'en' ? enName : azName] as [string, string]),
  }));
}

/** legacy shape used before i18n */
export const ACT_PRESETS = actPresets('az');

export const DATE_OPTIONS_MAX = 6;
export const ACT_MAX = 6;
export const ALBUM_MAX = 12;

export function createInitialState(lang: Lang = 'az'): InviteState {
  const d = dict(lang);
  return {
    opening: 'ribbon',
    openingTitle: d.dRibbonTitle,
    openingHint: d.dRibbonHint,
    openAt: '',
    scheduledSticker: '/stickers/s8.webp',
    theme: 'coral',
    image1: '/stickers/s8.webp',
    question: d.dQuestion,
    yesText: d.dYes,
    noText: d.dNo,
    yesAnim: 'hearts',
    noAnim: 'runaway',
    confirmTitle: d.dConfirmTitle,
    confirmSub: d.dConfirmSub,
    confirmBtn: d.dConfirmBtn,
    image2: '/stickers/s6.webp',
    dateTitle: d.dDateTitle,
    dateBtn: d.dDateBtn,
    imageDate: '/stickers/s4.webp',
    dateMode: 'recipient',
    dateOptions: [],
    actTitle: d.dActTitle,
    actSub: d.dActSub,
    imageAct: '/stickers/s10.webp',
    activities: [
      { emoji: '🍕', name: d.actPizza },
      { emoji: '🎬', name: d.actCinema },
      { emoji: '🌳', name: d.actWalk },
      { emoji: '☕', name: d.actCoffee },
    ],
    actAllowCustom: true,
    actAllowMulti: false,
    askLocation: false,
    finalTitle: d.dFinalTitle,
    finalDesc: d.dFinalDesc,
    imageFinal: '/stickers/s5.webp',
    music: '',
    secretMsg: '',
    album: [],
    voice: '',
  };
}
