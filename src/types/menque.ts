export type ActivityCategory =
  | 'cabalgata_trekking'
  | 'paseo_aire_libre'
  | 'equinoterapia'
  | 'otras_actividades';

export type ActivityDifficulty = 'suave' | 'moderada' | 'aventura' | 'terapeutica';

export type ContentStatus = 'publicada' | 'oculta';

export type InquiryStatus = 'nueva' | 'contactada' | 'confirmada' | 'cerrada';

export type DiscountType = 'percent' | 'fixed';

export type CouponCategoryScope = ActivityCategory | 'todas';

export interface CouponRecord {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  applicableCategory: CouponCategoryScope;
  minGroupSize: number;
  expiresAt: string;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ActivityRecord {
  id: string;
  title: string;
  category: ActivityCategory;
  summary: string;
  duration: string;
  difficulty: ActivityDifficulty;
  priceLabel: string;
  highlights: string[];
  sortOrder: number;
  active: boolean;
  ownerId: string;
  isDefaultFallback?: boolean;
}

export interface ReviewRecord {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  activityCategory: ActivityCategory;
  rating: number;
  title: string;
  comment: string;
  visitMonth: string;
  ownerReply?: string;
  ownerRepliedAtMs?: number;
  status: ContentStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PhotoRecord {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  caption: string;
  activityCategory: ActivityCategory;
  sourceType: 'upload' | 'url';
  externalUrl: string;
  hasMediaDoc: boolean;
  isFeatured: boolean;
  status: ContentStatus;
  likeCount: number;
  width: number;
  height: number;
  takenMonth: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface InquiryRecord {
  id: string;
  requesterId: string;
  fullName: string;
  contactEmail: string;
  phone: string;
  activityCategory: ActivityCategory;
  routeId?: string;
  routeName?: string;
  preferredDate: string;
  preferredTimeSlot?: string;
  groupSize: number;
  estimatedTotalClp?: number;
  message: string;
  status: InquiryStatus;
  adminNotes?: string;
  couponCode?: string;
  discountType?: DiscountType;
  discountValue?: number;
  discountLabel?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export const CATEGORY_LABELS: Record<ActivityCategory, string> = {
  cabalgata_trekking: 'Cabalgatas y trekking',
  paseo_aire_libre: 'Paseos al aire libre',
  equinoterapia: 'Equinoterapia',
  otras_actividades: 'Otras actividades',
};

export const CATEGORY_SHORT_LABELS: Record<ActivityCategory, string> = {
  cabalgata_trekking: 'Trekking',
  paseo_aire_libre: 'Aire libre',
  equinoterapia: 'Equinoterapia',
  otras_actividades: 'Otras',
};

export const DIFFICULTY_LABELS: Record<ActivityDifficulty, string> = {
  suave: 'Dificultad suave',
  moderada: 'Dificultad moderada',
  aventura: 'Nivel aventura',
  terapeutica: 'Sesión terapéutica',
};

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  nueva: 'Nueva',
  contactada: 'Contactada',
  confirmada: 'Confirmada',
  cerrada: 'Cerrada',
};

export interface AdminEmailRecord {
  email: string;
  label: string;
  addedBy: string;
  createdAtMs: number;
}

export type VoucherStatus = 'pendiente' | 'pagado' | 'canjeado' | 'vencido';

export type VoucherThemeId = 'bosque' | 'tierra' | 'atardecer';

export interface VoucherRecord {
  code: string;
  experienceLabel: string;
  category: ActivityCategory;
  amountClp: number;
  participants: number;
  recipientName: string;
  senderName: string;
  occasion: string;
  message: string;
  theme: VoucherThemeId;
  expiresAt: string;
  status: VoucherStatus;
  adminNotes?: string;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export const VOUCHER_STATUS_LABELS: Record<VoucherStatus, string> = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado / Activo',
  canjeado: 'Canjeado',
  vencido: 'Vencido',
};

export interface RoutePricingItem {
  id: string;
  duration: string;
  priceLabel: string;
  priceValue: number;
  routeName: string;
  note: string;
  category: ActivityCategory;
  featured?: boolean;
  instagramChoice?: boolean;
  sortOrder?: number;
  active?: boolean;
  ownerId?: string;
  isDefaultFallback?: boolean;
}

export interface TrailStopOverride {
  id: string;
  lat: number;
  lng: number;
}

export interface SlotAvailabilityRecord {
  date: string;
  slots: Record<string, number>;
  updatedAtMs: number;
}

export interface SiteSettingsRecord {
  contactName: string;
  contactEmail: string;
  instagramHandle: string;
  whatsappNumber: string;
  whatsappMessage: string;
  locationLabel: string;
  mapQuery: string;
  meetingNotes: string;
  scheduleText: string;
  priceNote: string;
  latitude?: number;
  longitude?: number;
  blockedDates?: string[];
  maxGuestsPerSlot?: number;
  paymentUrl?: string;
  paymentInstructions?: string;
  trailStopOverrides?: TrailStopOverride[];
}

export const ADMIN_EMAIL = 'fredywladimirfl@gmail.com';
export const PUBLIC_CONTACT_EMAIL = 'ricardo.menque@gmail.com';
export const SOCIAL_FACEBOOK_URL = 'https://www.facebook.com/cabalgatasmenque';
export const OFFICIAL_SLOGAN = 'Campo, naturaleza y pasión por los caballos';
export const OFFICIAL_HASHTAG = '#cabalgatasmenque';

export const DEFAULT_SITE_SETTINGS: SiteSettingsRecord = {
  contactName: 'Equipo Cabalgatas Menque',
  contactEmail: PUBLIC_CONTACT_EMAIL,
  instagramHandle: '@cabalgatasmenque',
  whatsappNumber: '+56 9 5522 1427',
  whatsappMessage: 'Hola, me interesa consultar disponibilidad y rutas en Cabalgatas Menque.',
  locationLabel: 'Menque, Chile',
  mapQuery: 'Menque, Chile',
  meetingNotes: 'El punto exacto de encuentro y acceso se confirma al momento de coordinar tu reserva.',
  scheduleText: 'Fines de semana y festivos: 09:30 a 19:00 hrs · Lunes a viernes con reserva previa.',
  priceNote: 'Valores por persona. Para la ruta de 2 horas ($25.000) puedes elegir el recorrido en @cabalgatasmenque.',
  latitude: -36.556722,
  longitude: -72.864361,
  blockedDates: [],
  maxGuestsPerSlot: 10,
  paymentUrl: '',
  paymentInstructions: '',
  trailStopOverrides: [],
};

export const BRAND_LOGO_PATH = '/assets/aistudio/IMG-20261220-WA0077_5e255082.jpg';
