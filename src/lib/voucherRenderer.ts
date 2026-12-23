import { DEFAULT_ROUTES } from '../data/defaultCatalog';
import {
  ActivityCategory,
  BRAND_LOGO_PATH,
  RoutePricingItem,
  SiteSettingsRecord,
} from '../types/menque';

export type VoucherThemeId = 'bosque' | 'tierra' | 'atardecer';

export type VoucherOccasion =
  | 'Cumpleaños'
  | 'Aniversario'
  | 'Navidad'
  | 'Día Especial'
  | 'Agradecimiento'
  | 'Regalo sorpresa';

export interface VoucherExperienceOption {
  id: string;
  label: string;
  shortLabel: string;
  duration: string;
  unitPrice: number | null;
  unitLabel: 'persona' | 'sesión' | 'libre';
  category: ActivityCategory;
}

export interface VoucherData {
  code: string;
  experience: VoucherExperienceOption;
  quantity: number;
  customAmount: number;
  recipientName: string;
  senderName: string;
  occasion: VoucherOccasion;
  message: string;
  theme: VoucherThemeId;
}

export interface VoucherThemePalette {
  id: VoucherThemeId;
  name: string;
  swatch: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  borderOuter: string;
  borderInner: string;
  eyebrow: string;
  title: string;
  text: string;
  muted: string;
  accent: string;
  pillBg: string;
  pillText: string;
  divider: string;
  ringBg: string;
}

export const VOUCHER_THEMES: Record<VoucherThemeId, VoucherThemePalette> = {
  bosque: {
    id: 'bosque',
    name: 'Bosque Nocturno',
    swatch: '#0E3D3A',
    bgStart: '#072220',
    bgMid: '#0E3D3A',
    bgEnd: '#144F4A',
    borderOuter: 'rgba(232, 155, 88, 0.55)',
    borderInner: 'rgba(250, 243, 232, 0.18)',
    eyebrow: '#F0B078',
    title: '#FFF8EE',
    text: '#FAF3E8',
    muted: '#B8CEC7',
    accent: '#E89B58',
    pillBg: 'rgba(232, 155, 88, 0.16)',
    pillText: '#F6CAA0',
    divider: 'rgba(250, 243, 232, 0.18)',
    ringBg: '#060E18',
  },
  tierra: {
    id: 'tierra',
    name: 'Tierra Cálida',
    swatch: '#EFE6D8',
    bgStart: '#FCF8F2',
    bgMid: '#F5EDE0',
    bgEnd: '#EAE0D0',
    borderOuter: 'rgba(14, 61, 58, 0.35)',
    borderInner: 'rgba(197, 111, 52, 0.3)',
    eyebrow: '#B45D23',
    title: '#0E3D3A',
    text: '#1A2220',
    muted: '#52615C',
    accent: '#C56F34',
    pillBg: 'rgba(14, 61, 58, 0.09)',
    pillText: '#0E3D3A',
    divider: 'rgba(14, 61, 58, 0.16)',
    ringBg: '#060E18',
  },
  atardecer: {
    id: 'atardecer',
    name: 'Atardecer',
    swatch: '#C56F34',
    bgStart: '#5E2A0F',
    bgMid: '#9B4D1D',
    bgEnd: '#0E3D3A',
    borderOuter: 'rgba(255, 232, 200, 0.52)',
    borderInner: 'rgba(255, 248, 238, 0.2)',
    eyebrow: '#FBD2A6',
    title: '#FFF8EE',
    text: '#FDF3E7',
    muted: '#E6D4C3',
    accent: '#F5B87B',
    pillBg: 'rgba(255, 248, 238, 0.16)',
    pillText: '#FFF3E4',
    divider: 'rgba(255, 248, 238, 0.22)',
    ringBg: '#060E18',
  },
};

export const VOUCHER_OCCASIONS: VoucherOccasion[] = [
  'Cumpleaños',
  'Aniversario',
  'Navidad',
  'Día Especial',
  'Agradecimiento',
  'Regalo sorpresa',
];

export function buildVoucherExperiences(
  routes: RoutePricingItem[]
): VoucherExperienceOption[] {
  const sourceRoutes = routes.length > 0 ? routes : DEFAULT_ROUTES;
  return [
    ...sourceRoutes.map((route) => ({
      id: route.id,
      label: `${route.routeName} · ${route.duration}`,
      shortLabel: route.routeName,
      duration: route.duration,
      unitPrice: route.priceValue > 0 ? route.priceValue : null,
      unitLabel: 'persona' as const,
      category: route.category,
    })),
    {
      id: 'equinoterapia',
      label: 'Sesión de Equinoterapia · 45 a 60 min',
      shortLabel: 'Equinoterapia',
      duration: '45 a 60 minutos',
      unitPrice: null,
      unitLabel: 'sesión',
      category: 'equinoterapia',
    },
    {
      id: 'monto_libre',
      label: 'Tarjeta de regalo por monto libre',
      shortLabel: 'Monto libre',
      duration: 'A elección en rutas',
      unitPrice: null,
      unitLabel: 'libre',
      category: 'otras_actividades',
    },
  ];
}

export const VOUCHER_EXPERIENCES: VoucherExperienceOption[] = buildVoucherExperiences(DEFAULT_ROUTES);

export function formatClp(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `$${safe.toLocaleString('es-CL')}`;
}

export function getVoucherTotalLabel(data: VoucherData): string {
  if (data.experience.id === 'monto_libre') {
    return data.customAmount > 0 ? `${formatClp(data.customAmount)} CLP` : 'Monto a definir';
  }
  if (data.experience.unitPrice === null) {
    const label = data.quantity === 1 ? '1 sesión' : `${data.quantity} sesiones`;
    return `${label} · Valor a coordinar`;
  }
  const total = data.experience.unitPrice * data.quantity;
  return `${formatClp(total)} CLP`;
}

export function getVoucherQuantitySummary(data: VoucherData): string {
  if (data.experience.id === 'monto_libre') {
    return 'Canjeable en cualquier ruta o sesión';
  }
  if (data.experience.unitLabel === 'sesión') {
    return data.quantity === 1 ? '1 sesión individual' : `${data.quantity} sesiones individuales`;
  }
  return data.quantity === 1 ? 'Para 1 persona' : `Para ${data.quantity} personas`;
}

export function generateVoucherCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * alphabet.length);
    result += alphabet[idx];
  }
  return `MQ-${result}`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }

  // If remaining words exist after reaching maxLines - 1
  const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(consumed).join(' ');
  if (lines.length < maxLines && remaining) {
    let lastLine = remaining;
    while (lastLine.length > 3 && ctx.measureText(lastLine).width > maxWidth) {
      lastLine = `${lastLine.slice(0, -2).trim()}…`;
    }
    lines.push(lastLine);
  } else if (lines.length === 0) {
    lines.push(current);
  }

  return lines.slice(0, maxLines);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function downloadVoucherPng(
  data: VoucherData,
  settings: SiteSettingsRecord
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if webfont loading check fails
    }
  }

  const width = 1200;
  const height = 675;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No fue posible generar la imagen en este navegador.');
  }

  const palette = VOUCHER_THEMES[data.theme];

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, palette.bgStart);
  grad.addColorStop(0.52, palette.bgMid);
  grad.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow on upper-right
  const glow = ctx.createRadialGradient(width - 180, 140, 20, width - 180, 140, 380);
  glow.addColorStop(0, data.theme === 'tierra' ? 'rgba(197,111,52,0.12)' : 'rgba(232,155,88,0.16)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner editorial borders
  ctx.strokeStyle = palette.borderOuter;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, 28, 28, width - 56, height - 56, 22);
  ctx.stroke();

  ctx.strokeStyle = palette.borderInner;
  ctx.lineWidth = 1;
  roundRectPath(ctx, 40, 40, width - 80, height - 80, 16);
  ctx.stroke();

  // Official logo (cropped neatly around circular badge inside 640x640 JPEG)
  const logoImg = await loadImage(BRAND_LOGO_PATH);
  const logoCx = 1012;
  const logoCy = 188;
  const logoRadius = 92;

  ctx.save();
  ctx.beginPath();
  ctx.arc(logoCx, logoCy, logoRadius + 5, 0, Math.PI * 2);
  ctx.fillStyle = palette.ringBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = palette.borderOuter;
  ctx.stroke();
  ctx.restore();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, logoRadius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    // Draw cropped circle area of IMG-20261220-WA0077_5e255082.jpg (non-black 629x602 at x=11, y=0)
    const size = logoRadius * 2;
    ctx.drawImage(logoImg, 11, 0, 629, 602, logoCx - logoRadius, logoCy - logoRadius, size, size * (602 / 629) + 6);
    ctx.restore();
  }

  // Left column content
  const leftX = 82;

  // Eyebrow
  ctx.fillStyle = palette.eyebrow;
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`VALE DE REGALO · ${data.occasion.toUpperCase()}`, leftX, 114);

  // Brand title
  ctx.fillStyle = palette.title;
  ctx.font = '600 62px "Fraunces", Georgia, serif';
  ctx.fillText('Cabalgatas Menque', leftX, 184);

  // Accent bar
  ctx.fillStyle = palette.accent;
  ctx.fillRect(leftX, 206, 76, 4);

  // Recipient line
  const recipient = data.recipientName.trim() || 'Una persona especial';
  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PARA', leftX, 260);
  ctx.fillStyle = palette.title;
  ctx.font = '600 38px "Fraunces", Georgia, serif';
  ctx.fillText(recipient.slice(0, 34), leftX, 304);

  // Experience & quantity
  ctx.fillStyle = palette.muted;
  ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('EXPERIENCIA INCLUIDA', leftX, 356);

  ctx.fillStyle = palette.text;
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(data.experience.shortLabel, leftX, 392);

  ctx.fillStyle = palette.eyebrow;
  ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${data.experience.duration}  ·  ${getVoucherQuantitySummary(data)}`,
    leftX,
    422
  );

  // Dedication message
  const rawMessage =
    data.message.trim() ||
    'Disfruta un momento único entre caballos, bosques y aire puro en Menque, Tomé.';
  ctx.fillStyle = palette.text;
  ctx.font = 'italic 21px "Fraunces", Georgia, serif';
  const msgLines = wrapCanvasText(ctx, `“${rawMessage}”`, 740, 2);
  msgLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, 474 + idx * 30);
  });

  // Sender line
  const sender = data.senderName.trim();
  if (sender) {
    ctx.fillStyle = palette.muted;
    ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Con cariño, ${sender}`, leftX, 542);
  }

  // Right-hand value badge & voucher code
  const badgeX = 874;
  const badgeY = 314;
  const badgeW = 246;
  const badgeH = 196;

  ctx.fillStyle = palette.pillBg;
  ctx.strokeStyle = palette.borderOuter;
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  const badgeCenterX = badgeX + badgeW / 2;

  ctx.fillStyle = palette.muted;
  ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VALOR REFERENCIAL', badgeCenterX, badgeY + 40);

  ctx.fillStyle = palette.title;
  const totalText = getVoucherTotalLabel(data);
  ctx.font = totalText.length > 14
    ? '600 22px "Fraunces", Georgia, serif'
    : '600 28px "Fraunces", Georgia, serif';
  ctx.fillText(totalText, badgeCenterX, badgeY + 78);

  // Inner divider
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(badgeX + 26, badgeY + 104);
  ctx.lineTo(badgeX + badgeW - 26, badgeY + 104);
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CÓDIGO DE REFERENCIA', badgeCenterX, badgeY + 132);

  ctx.fillStyle = palette.eyebrow;
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(data.code, badgeCenterX, badgeY + 164);

  ctx.textAlign = 'left';

  // Footer divider & contact info
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX, 578);
  ctx.lineTo(width - 82, 578);
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
  const whatsapp = settings.whatsappNumber || '+56 9 5522 1427';
  const instagram = settings.instagramHandle || '@cabalgatasmenque';
  ctx.fillText(
    `Menque, Tomé · WhatsApp ${whatsapp} · ${instagram}`,
    leftX,
    612
  );

  ctx.textAlign = 'right';
  ctx.fillText(
    'Válido 6 meses · Sujeto a reserva y activación',
    width - 82,
    612
  );
  ctx.textAlign = 'left';

  const safeSlug = recipient
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);

  const filename = `voucher-cabalgatas-menque-${safeSlug || 'regalo'}.png`;
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
