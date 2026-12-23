import { ActivityCategory, ActivityDifficulty } from '../types/menque';

export const VALID_CATEGORIES: ActivityCategory[] = [
  'cabalgata_trekking',
  'paseo_aire_libre',
  'equinoterapia',
  'otras_actividades',
];

export const VALID_DIFFICULTIES: ActivityDifficulty[] = [
  'suave',
  'moderada',
  'aventura',
  'terapeutica',
];

// Mirrored verbatim from firebase-blueprint.json & firestore.rules
export const LIMITS = {
  idMax: 128,
  titleMin: 2,
  titleMax: 80,
  reviewTitleMin: 3,
  reviewTitleMax: 80,
  summaryMin: 10,
  summaryMax: 360,
  commentMin: 10,
  commentMax: 800,
  captionMax: 260,
  authorNameMin: 2,
  authorNameMax: 60,
  durationMin: 2,
  durationMax: 50,
  priceLabelMin: 2,
  priceLabelMax: 50,
  highlightMax: 100,
  highlightsMaxCount: 6,
  ownerReplyMax: 400,
  adminNotesMax: 400,
  messageMin: 5,
  messageMax: 600,
  externalUrlMax: 500,
  mediaDataUrlMax: 280000,
  emailMin: 5,
  emailMax: 120,
  contactNameMax: 80,
  adminLabelMax: 60,
  instagramMax: 120,
  phoneMin: 6,
  phoneMax: 25,
  groupSizeMin: 1,
  groupSizeMax: 30,
  couponCodeMin: 3,
  couponCodeMax: 24,
  couponDescMax: 140,
  discountLabelMax: 60,
  percentMin: 1,
  percentMax: 100,
  fixedMin: 500,
  fixedMax: 200000,
  couponMaxUsesCap: 10000,
  voucherCodeMin: 6,
  voucherCodeMax: 24,
  voucherMessageMax: 220,
  voucherNameMax: 60,
  voucherOccasionMax: 40,
  voucherExpLabelMax: 100,
  voucherAdminNotesMax: 240,
  routeNoteMax: 240,
  routePriceLabelMax: 40,
  routePriceMax: 1000000,
  blockedDatesMax: 60,
  timeSlotMax: 30,
  maxGuestsPerSlotMin: 1,
  maxGuestsPerSlotMax: 50,
  paymentUrlMax: 300,
  paymentInstructionsMax: 360,
  trailStopOverridesMax: 20,
};

export const REGEX = {
  id: /^[a-zA-Z0-9_-]+$/,
  couponCode: /^[A-Z0-9_-]{3,24}$/,
  voucherCode: /^[A-Z0-9_-]{6,24}$/,
  month: /^\d{4}-(0[1-9]|1[0-2])$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[+0-9 ()-]{6,25}$/,
  instagramHandle: /^@?[a-zA-Z0-9._]{2,60}$/,
  instagramUrl: /^https:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._/?=&%-]{1,80}$/,
  httpsUrl: /^https:\/\/.+/,
  dataUrl: /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/,
};

export const TIME_SLOTS = [
  '09:30 hrs',
  '11:30 hrs',
  '14:30 hrs',
  '16:30 hrs',
  'A convenir',
] as const;

export function normalizeCouponCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .slice(0, LIMITS.couponCodeMax);
}

export function normalizeVoucherCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .slice(0, LIMITS.voucherCodeMax);
}

export function calculateDiscountAmount(
  subtotal: number,
  discountType: 'percent' | 'fixed',
  discountValue: number
): number {
  if (subtotal <= 0 || discountValue <= 0) return 0;
  if (discountType === 'percent') {
    return Math.min(subtotal, Math.round((subtotal * discountValue) / 100));
  }
  return Math.min(subtotal, Math.round(discountValue));
}

export function formatClp(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CL')}`;
}

export function formatDiscountLabel(discountType: 'percent' | 'fixed', discountValue: number): string {
  if (discountType === 'percent') {
    return `${Math.round(discountValue)}% dcto.`;
  }
  return `${formatClp(discountValue)} dcto.`;
}

export function createSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'item';
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${cleanPrefix}_${timePart}_${randomPart}`.slice(0, LIMITS.idMax);
}

export function extractInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'V';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase().slice(0, 3);
}

export function getCurrentMonthStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMonthEs(monthStr: string): string {
  if (!REGEX.month.test(monthStr)) return monthStr;
  const [year, month] = monthStr.split('-');
  const months = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
  ];
  const idx = Number(month) - 1;
  return `${months[idx] ?? month} ${year}`;
}

export function formatDateEs(dateStr: string): string {
  if (!REGEX.date.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().replace(/\s{3,}/g, '  ').slice(0, maxLength);
}
