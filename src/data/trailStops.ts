export interface TrailScenicStop {
  id: string;
  order: number;
  label: string;
  description: string;
  latOffset: number;
  lngOffset: number;
  kind: 'inicio' | 'mirador' | 'agua' | 'bosque' | 'meta';
}

export interface TrailMapRoute {
  id: 'encuentro' | 'ex_linea' | 'cascada' | 'montana';
  shortLabel: string;
  title: string;
  duration: string;
  priceLabel: string;
  color: string;
  searchQuery: string | null;
  note: string;
  approxDistanceLabel: string;
  stops: TrailScenicStop[];
}

/**
 * Trazados y paradas escénicas REFERENCIALES calculados desde el punto de
 * encuentro real en Menque, Tomé (-36.556722, -72.864361). El guía local
 * confirma el acceso exacto y las paradas según clima y nivel del grupo.
 */
export const TRAIL_MAP_ROUTES: TrailMapRoute[] = [
  {
    id: 'encuentro',
    shortLabel: 'Punto inicio',
    title: 'Cabalgatas Menque',
    duration: 'Salida principal',
    priceLabel: 'Desde $5.000 p/p',
    color: '#0E3D3A',
    searchQuery: null,
    approxDistanceLabel: 'Base operativa',
    note: 'Lugar de encuentro, charla inicial y preparación junto al guía local. La dirección exacta se confirma al reservar.',
    stops: [
      {
        id: 'base',
        order: 1,
        label: 'Punto de encuentro',
        description: 'Recepción del grupo, asignación de caballo según experiencia y ajuste de equipo.',
        latOffset: 0,
        lngOffset: 0,
        kind: 'inicio',
      },
    ],
  },
  {
    id: 'ex_linea',
    shortLabel: 'Ex Línea Férrea',
    title: 'Ruta Ex Línea Férrea',
    duration: '15 min · 30 min · 1 h',
    priceLabel: '$5.000 a $15.000 p/p',
    color: '#2A7B6F',
    searchQuery: 'Ex Línea Férrea Menque, Chile',
    approxDistanceLabel: 'Recorrido suave',
    note: 'Paseo tranquilo por trazado plano ideal para familias, niñas, niños y primeros recorridos a caballo.',
    stops: [
      {
        id: 'el_1',
        order: 1,
        label: 'Salida base Menque',
        description: 'Inicio guiado a paso calmo para entrar en confianza con el caballo.',
        latOffset: 0,
        lngOffset: 0,
        kind: 'inicio',
      },
      {
        id: 'el_2',
        order: 2,
        label: 'Tramo Ex Línea Férrea',
        description: 'Camino amplio y parejo rodeado de vegetación rural y aire fresco.',
        latOffset: 0.0021,
        lngOffset: -0.0032,
        kind: 'bosque',
      },
      {
        id: 'el_3',
        order: 3,
        label: 'Claro de descanso y fotos',
        description: 'Breve parada referencial para fotografías familiares antes del regreso.',
        latOffset: 0.0041,
        lngOffset: -0.0056,
        kind: 'mirador',
      },
    ],
  },
  {
    id: 'cascada',
    shortLabel: 'La Cascada',
    title: 'La Cascada de Menque',
    duration: '3 horas y media',
    priceLabel: '$40.000 p/p',
    color: '#C56F34',
    searchQuery: 'Cascada de Menque, Chile',
    approxDistanceLabel: 'Salida estrella',
    note: 'Recorrido hacia el sector de la cascada entre bosques, quebradas y miradores con paradas para fotografías.',
    stops: [
      {
        id: 'ca_1',
        order: 1,
        label: 'Salida base Menque',
        description: 'Preparación del grupo y revisión de seguridad previa al ascenso.',
        latOffset: 0,
        lngOffset: 0,
        kind: 'inicio',
      },
      {
        id: 'ca_2',
        order: 2,
        label: 'Sendero del bosque',
        description: 'Tramo sombreado con flora local y suave pendiente.',
        latOffset: -0.0036,
        lngOffset: 0.0034,
        kind: 'bosque',
      },
      {
        id: 'ca_3',
        order: 3,
        label: 'Mirador del estero',
        description: 'Parada panorámica referencial para hidratación y fotografías.',
        latOffset: -0.0068,
        lngOffset: 0.0064,
        kind: 'mirador',
      },
      {
        id: 'ca_4',
        order: 4,
        label: 'Sector La Cascada',
        description: 'Destino principal de la travesía con tiempo para disfrutar el entorno.',
        latOffset: -0.0096,
        lngOffset: 0.0086,
        kind: 'agua',
      },
    ],
  },
  {
    id: 'montana',
    shortLabel: 'La Montaña',
    title: 'La Montaña Chilena de Menque',
    duration: '4 horas y media',
    priceLabel: '$50.000 p/p',
    color: '#8C491D',
    searchQuery: 'Montaña Chilena Menque, Chile',
    approxDistanceLabel: 'Nivel aventura',
    note: 'Experiencia completa por senderos de altura y vistas abiertas del paisaje costero y rural del Biobío.',
    stops: [
      {
        id: 'mo_1',
        order: 1,
        label: 'Salida base Menque',
        description: 'Inicio temprano recomendado para aprovechar las mejores horas de luz.',
        latOffset: 0,
        lngOffset: 0,
        kind: 'inicio',
      },
      {
        id: 'mo_2',
        order: 2,
        label: 'Cuesta de acceso',
        description: 'Ascenso progresivo rodeado de quebradas y senderos rurales.',
        latOffset: 0.0038,
        lngOffset: 0.0044,
        kind: 'bosque',
      },
      {
        id: 'mo_3',
        order: 3,
        label: 'Mirador panorámico',
        description: 'Vista abierta referencial de los valles y cerros de Tomé.',
        latOffset: 0.0079,
        lngOffset: 0.0091,
        kind: 'mirador',
      },
      {
        id: 'mo_4',
        order: 4,
        label: 'Cumbre La Montaña',
        description: 'Punto alto de descanso, fotografías y retorno guiado.',
        latOffset: 0.0114,
        lngOffset: 0.0132,
        kind: 'meta',
      },
    ],
  },
];

import { TrailStopOverride } from '../types/menque';

export function resolveTrailStopCoords(
  stop: TrailScenicStop,
  baseLat: number,
  baseLng: number,
  overrides?: TrailStopOverride[]
): { lat: number; lng: number; isExact: boolean } {
  const matched = overrides?.find((item) => item.id === stop.id);
  if (
    matched &&
    Number.isFinite(matched.lat) &&
    Number.isFinite(matched.lng) &&
    matched.lat >= -90 &&
    matched.lat <= 90 &&
    matched.lng >= -180 &&
    matched.lng <= 180
  ) {
    return { lat: matched.lat, lng: matched.lng, isExact: true };
  }
  return {
    lat: baseLat + stop.latOffset,
    lng: baseLng + stop.lngOffset,
    isExact: false,
  };
}

export function hasCustomTrailStopCoords(
  route: TrailMapRoute,
  overrides?: TrailStopOverride[]
): boolean {
  if (!overrides || overrides.length === 0) return false;
  const ids = new Set(overrides.map((o) => o.id));
  return route.stops.some((stop) => stop.kind !== 'inicio' && ids.has(stop.id));
}

/**
 * Parsea coordenadas tanto en formato decimal ("-36.556722, -72.864361")
 * como en grados/minutos/segundos ("36°33'24.2\"S 72°51'51.7\"W").
 */
export function parseCoordinatePair(raw: string): { lat: number; lng: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Format 1: decimal pair
  const decimalMatch = trimmed.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (decimalMatch) {
    const lat = Number(decimalMatch[1]);
    const lng = Number(decimalMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  // Format 2: DMS pair (e.g. 36°33'24.2"S 72°51'51.7"W)
  const dmsRegex = /(\d{1,3})\s*[°º]\s*(\d{1,2})\s*['’′]\s*(\d{1,2}(?:\.\d+)?)\s*["”″]?\s*([NSWEnswe])/g;
  const parts = Array.from(trimmed.matchAll(dmsRegex));
  if (parts.length === 2) {
    const toDec = (m: RegExpMatchArray) => {
      const deg = Number(m[1]);
      const min = Number(m[2]);
      const sec = Number(m[3]);
      const dir = m[4].toUpperCase();
      const sign = dir === 'S' || dir === 'W' ? -1 : 1;
      return sign * (deg + min / 60 + sec / 3600);
    };
    const lat = toDec(parts[0]);
    const lng = toDec(parts[1]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  return null;
}
