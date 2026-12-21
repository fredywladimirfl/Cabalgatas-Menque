export type WeatherIconKey =
  | 'sun'
  | 'moon'
  | 'cloud-sun'
  | 'cloud-moon'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface DailyForecastDay {
  dateIso: string;
  dayLabel: string;
  fullDateLabel: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationProbPct: number;
  precipitationSumMm: number;
  windMaxKmh: number;
  code: number;
  labelEs: string;
  iconKey: WeatherIconKey;
  isRainOrStorm: boolean;
  clothingTip: string;
  activityTip: string;
  isCaution: boolean;
}

export type MudLevel = 'seco' | 'humedo' | 'moderado' | 'alto';

export type RidingSlotQuality = 'optimo' | 'aceptable' | 'precaucion';

export interface HourlyRidingSlot {
  timeIso: string;
  hourLabel: string;
  tempC: number;
  precipitationMm: number;
  windKmh: number;
  code: number;
  labelEs: string;
  score: number;
  quality: RidingSlotQuality;
}

export interface TrailZoneStatus {
  id: 'linea_ferrea' | 'cascada' | 'montana';
  name: string;
  statusLabel: string;
  tone: 'good' | 'moderate' | 'caution';
  note: string;
}

export interface TrailConditionData {
  recentRain3dMm: number;
  todayRainMm: number;
  yesterdayRainMm: number;
  olderRainMm: number;
  weightedRainIndex: number;
  mudLevel: MudLevel;
  mudLabel: string;
  mudScore: 1 | 2 | 3 | 4;
  mudSummary: string;
  footwearTip: string;
  optimalWindowLabel: string;
  optimalWindowNote: string;
  sunriseLabel: string;
  sunsetLabel: string;
  hourlySlots: HourlyRidingSlot[];
  trailZones: TrailZoneStatus[];
}

export interface WeatherData {
  tempC: number;
  apparentTempC: number;
  humidity: number;
  windKmh: number;
  precipitationMm: number;
  code: number;
  isDay: boolean;
  labelEs: string;
  iconKey: WeatherIconKey;
  ridingTip: string;
  clothingTip: string;
  isCaution: boolean;
  placeName: string;
  observedTime: string;
  fetchedAtMs: number;
  dailyForecast: DailyForecastDay[];
  trailCondition: TrailConditionData;
}

export interface WeatherCoordinates {
  lat: number;
  lng: number;
  placeName: string;
}

interface InterpretedCode {
  labelEs: string;
  iconKey: WeatherIconKey;
  isRainOrStorm: boolean;
}

const WEEKDAYS_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const WEEKDAYS_LONG_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];
const MONTHS_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function interpretWeatherCode(code: number, isDay: boolean): InterpretedCode {
  switch (code) {
    case 0:
      return {
        labelEs: 'Despejado',
        iconKey: isDay ? 'sun' : 'moon',
        isRainOrStorm: false,
      };
    case 1:
      return {
        labelEs: 'Mayormente despejado',
        iconKey: isDay ? 'cloud-sun' : 'cloud-moon',
        isRainOrStorm: false,
      };
    case 2:
      return {
        labelEs: 'Parcialmente nublado',
        iconKey: isDay ? 'cloud-sun' : 'cloud-moon',
        isRainOrStorm: false,
      };
    case 3:
      return {
        labelEs: 'Nublado',
        iconKey: 'cloud',
        isRainOrStorm: false,
      };
    case 45:
    case 48:
      return {
        labelEs: 'Neblina',
        iconKey: 'fog',
        isRainOrStorm: false,
      };
    case 51:
    case 53:
    case 55:
      return {
        labelEs: 'Llovizna',
        iconKey: 'drizzle',
        isRainOrStorm: true,
      };
    case 56:
    case 57:
      return {
        labelEs: 'Llovizna helada',
        iconKey: 'drizzle',
        isRainOrStorm: true,
      };
    case 61:
      return {
        labelEs: 'Lluvia ligera',
        iconKey: 'rain',
        isRainOrStorm: true,
      };
    case 63:
      return {
        labelEs: 'Lluvia moderada',
        iconKey: 'rain',
        isRainOrStorm: true,
      };
    case 65:
    case 66:
    case 67:
      return {
        labelEs: 'Lluvia intensa',
        iconKey: 'rain',
        isRainOrStorm: true,
      };
    case 71:
    case 73:
    case 75:
    case 77:
    case 85:
    case 86:
      return {
        labelEs: 'Nieve',
        iconKey: 'snow',
        isRainOrStorm: true,
      };
    case 80:
    case 81:
    case 82:
      return {
        labelEs: 'Chubascos',
        iconKey: 'rain',
        isRainOrStorm: true,
      };
    case 95:
    case 96:
    case 99:
      return {
        labelEs: 'Tormenta eléctrica',
        iconKey: 'storm',
        isRainOrStorm: true,
      };
    default:
      return {
        labelEs: 'Variable',
        iconKey: 'cloud',
        isRainOrStorm: false,
      };
  }
}

function buildClothingAndActivityTip(params: {
  isRainOrStorm: boolean;
  precipitationProbPct: number;
  windKmh: number;
  tempMaxC: number;
  tempMinC: number;
  code: number;
}): { clothingTip: string; activityTip: string; isCaution: boolean } {
  const { isRainOrStorm, precipitationProbPct, windKmh, tempMaxC, tempMinC, code } = params;
  const thermalSpread = tempMaxC - tempMinC;

  if (code >= 95) {
    return {
      clothingTip: 'Ropa impermeable completa, capa térmica y calzado cerrado antideslizante.',
      activityTip: 'Pronóstico de tormenta: conviene reprogramar salidas al aire libre y confirmar por WhatsApp.',
      isCaution: true,
    };
  }

  if (isRainOrStorm || precipitationProbPct >= 55) {
    return {
      clothingTip: 'Chaqueta impermeable, pantalón largo resistente al agua y botas o zapatillas de trekking.',
      activityTip: 'Probabilidad alta de lluvia: confirma estado del sendero antes de venir y prefiere rutas cortas.',
      isCaution: true,
    };
  }

  if (windKmh >= 35) {
    return {
      clothingTip: 'Cortaviento ajustado, gorro o jockey firme, pantalón largo y gafas para proteger del polvo.',
      activityTip: 'Viento fuerte en sectores despejados: sugerimos confirmar rutas de altura como La Montaña Chilena.',
      isCaution: true,
    };
  }

  if (code === 45 || code === 48) {
    return {
      clothingTip: 'Capas de abrigo ligeras, cortaviento y calzado cerrado con buen agarre para humedad matinal.',
      activityTip: 'Posible neblina en quebradas y bosque: ideal salir a media mañana cuando mejora la visibilidad.',
      isCaution: false,
    };
  }

  if (tempMaxC >= 26) {
    return {
      clothingTip: 'Ropa fresca y respirable, pantalón largo cómodo para montar, sombrero, bloqueador solar y agua.',
      activityTip: 'Excelente día soleado: aprovecha horarios de mañana o tarde para mayor frescura en los senderos.',
      isCaution: false,
    };
  }

  if (tempMaxC <= 13) {
    return {
      clothingTip: 'Chaqueta abrigada, primera capa o polerón térmico, bufanda liviana y calzado cerrado.',
      activityTip: 'Jornada fresca de campo: perfecta para cabalgatas y caminatas activas al mediodía.',
      isCaution: false,
    };
  }

  if (thermalSpread >= 10 || tempMinC <= 9) {
    return {
      clothingTip: 'Vístete en capas (polera + polerón o chaqueta liviana), pantalón largo y calzado cerrado de campo.',
      activityTip: 'Condiciones muy agradables: mañana fresca y tarde templada, ideal para cualquier ruta guiada.',
      isCaution: false,
    };
  }

  return {
    clothingTip: 'Ropa cómoda de campo, pantalón largo para montar, cortaviento liviano, bloqueador y calzado cerrado.',
    activityTip: 'Clima favorable para cabalgatas, trekking por La Cascada o paseos familiares al aire libre.',
    isCaution: false,
  };
}

function buildRidingTip(
  isRainOrStorm: boolean,
  windKmh: number,
  tempC: number,
  isDay: boolean,
  code: number
): { ridingTip: string; clothingTip: string; isCaution: boolean } {
  if (code >= 95) {
    return {
      ridingTip: 'Condición de tormenta. Te recomendamos confirmar o reprogramar tu salida por WhatsApp.',
      clothingTip: 'Evita exponerte al aire libre y resguárdate hasta que pase el sistema eléctrico.',
      isCaution: true,
    };
  }
  if (isRainOrStorm) {
    return {
      ridingTip: 'Se registran precipitaciones. Consulta disponibilidad y lleva ropa impermeable si confirmas.',
      clothingTip: 'Chaqueta impermeable, pantalón largo y calzado cerrado resistente al agua.',
      isCaution: true,
    };
  }
  if (windKmh >= 35) {
    return {
      ridingTip: 'Viento fuerte en la zona. Lleva cortaviento y confirma salidas a sectores altos.',
      clothingTip: 'Cortaviento, capas abrigadas, lentes de sol y calzado cerrado.',
      isCaution: true,
    };
  }
  if (code === 45 || code === 48) {
    return {
      ridingTip: 'Neblina en el sector. Sugerimos ropa de abrigo y confirmar visibilidad antes de salir.',
      clothingTip: 'Capas de abrigo ligeras, cortaviento y zapatos con buen agarre.',
      isCaution: false,
    };
  }
  if (!isDay) {
    return {
      ridingTip: 'Horario nocturno en Menque. Las cabalgatas guiadas operan con luz de día.',
      clothingTip: 'Si planificas tu visita para mañana, revisa la mínima y trae chaqueta de abrigo.',
      isCaution: false,
    };
  }
  if (tempC >= 27) {
    return {
      ridingTip: 'Jornada calurosa: ideal traer sombrero, bloqueador solar y agua para el recorrido.',
      clothingTip: 'Polera liviana, pantalón largo cómodo, sombrero, gafas y bloqueador solar.',
      isCaution: false,
    };
  }
  if (tempC <= 10) {
    return {
      ridingTip: 'Ambiente fresco de campo: ideal venir con chaqueta abrigada y calzado cerrado.',
      clothingTip: 'Primera capa térmica, chaqueta abrigada, pantalón largo y zapatillas de trekking.',
      isCaution: false,
    };
  }
  return {
    ridingTip: 'Buenas condiciones para cabalgar y recorrer los senderos de Menque.',
    clothingTip: 'Ropa cómoda en capas, pantalón largo para montar, bloqueador solar y calzado cerrado.',
    isCaution: false,
  };
}

function formatObservedTime(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}:\d{2})/);
  return match ? `${match[1]} hrs` : '';
}

function formatForecastDate(
  isoDate: string,
  index: number
): { dayLabel: string; fullDateLabel: string } {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return { dayLabel: `Día ${index + 1}`, fullDateLabel: isoDate };
  }
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dateObj = new Date(year, monthIdx, day);
  const weekShort = WEEKDAYS_SHORT_ES[dateObj.getDay()] ?? '';
  const weekLong = WEEKDAYS_LONG_ES[dateObj.getDay()] ?? '';
  const monthShort = MONTHS_SHORT_ES[dateObj.getMonth()] ?? '';
  const fullDateLabel = `${weekLong} ${day} ${monthShort}`;

  if (index === 0) return { dayLabel: 'Hoy', fullDateLabel };
  if (index === 1) return { dayLabel: 'Mañana', fullDateLabel };
  return { dayLabel: `${weekShort} ${day}`, fullDateLabel };
}

function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function extractPrimaryPlaceName(locationLabel: string, mapQuery: string): string {
  const raw = (locationLabel || mapQuery || 'Menque, Chile').trim();
  const firstSegment = raw.split(',')[0]?.trim();
  return firstSegment || raw;
}

export async function resolveWeatherCoordinates(
  locationLabel: string,
  mapQuery: string,
  signal?: AbortSignal
): Promise<WeatherCoordinates> {
  const candidates = Array.from(
    new Set(
      [
        extractPrimaryPlaceName(locationLabel, mapQuery),
        extractPrimaryPlaceName(mapQuery, locationLabel),
      ].filter((value) => value.length >= 2)
    )
  );

  for (const name of candidates) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', name);
    url.searchParams.set('count', '1');
    url.searchParams.set('language', 'es');
    url.searchParams.set('format', 'json');
    url.searchParams.set('countryCode', 'CL');

    const response = await fetch(url.toString(), { signal });
    if (!response.ok) {
      continue;
    }
    const payload = (await response.json()) as {
      results?: Array<{
        name?: unknown;
        latitude?: unknown;
        longitude?: unknown;
        admin1?: unknown;
      }>;
    };
    const first = payload.results?.[0];
    if (first && isValidNumber(first.latitude) && isValidNumber(first.longitude)) {
      const placeName = typeof first.name === 'string' && first.name.trim() ? first.name.trim() : name;
      return {
        lat: first.latitude,
        lng: first.longitude,
        placeName,
      };
    }
  }

  throw new Error('No se encontraron coordenadas para consultar el clima.');
}

export async function fetchCurrentWeather(
  coords: WeatherCoordinates,
  signal?: AbortSignal
): Promise<WeatherData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(coords.lat));
  url.searchParams.set('longitude', String(coords.lng));
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,is_day'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,precipitation,wind_speed_10m,weather_code,is_day'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset'
  );
  url.searchParams.set('past_days', '3');
  url.searchParams.set('forecast_days', '4');
  url.searchParams.set('timezone', 'auto');

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    throw new Error('No fue posible obtener el clima actual.');
  }

  const payload = (await response.json()) as {
    current?: {
      time?: unknown;
      temperature_2m?: unknown;
      apparent_temperature?: unknown;
      relative_humidity_2m?: unknown;
      weather_code?: unknown;
      wind_speed_10m?: unknown;
      precipitation?: unknown;
      is_day?: unknown;
    };
    hourly?: {
      time?: unknown;
      temperature_2m?: unknown;
      precipitation?: unknown;
      wind_speed_10m?: unknown;
      weather_code?: unknown;
      is_day?: unknown;
    };
    daily?: {
      time?: unknown;
      weather_code?: unknown;
      temperature_2m_max?: unknown;
      temperature_2m_min?: unknown;
      precipitation_probability_max?: unknown;
      precipitation_sum?: unknown;
      wind_speed_10m_max?: unknown;
      sunrise?: unknown;
      sunset?: unknown;
    };
  };

  const current = payload.current;
  if (
    !current ||
    !isValidNumber(current.temperature_2m) ||
    !isValidNumber(current.weather_code)
  ) {
    throw new Error('Respuesta incompleta del servicio de clima.');
  }

  const isDay = current.is_day === 1;
  const tempC = Math.round(current.temperature_2m);
  const apparentTempC = isValidNumber(current.apparent_temperature)
    ? Math.round(current.apparent_temperature)
    : tempC;
  const humidity = isValidNumber(current.relative_humidity_2m)
    ? Math.round(current.relative_humidity_2m)
    : 0;
  const windKmh = isValidNumber(current.wind_speed_10m)
    ? Math.round(current.wind_speed_10m)
    : 0;
  const precipitationMm = isValidNumber(current.precipitation)
    ? Number(current.precipitation.toFixed(1))
    : 0;

  const interpreted = interpretWeatherCode(current.weather_code, isDay);
  const { ridingTip, clothingTip, isCaution } = buildRidingTip(
    interpreted.isRainOrStorm,
    windKmh,
    tempC,
    isDay,
    current.weather_code
  );

  const currentIso = typeof current.time === 'string' ? current.time : '';
  const todayIso = currentIso.slice(0, 10);

  const dailyForecast: DailyForecastDay[] = [];
  const daily = payload.daily;
  let todayIdx = 0;

  if (
    daily &&
    Array.isArray(daily.time) &&
    Array.isArray(daily.weather_code) &&
    Array.isArray(daily.temperature_2m_max) &&
    Array.isArray(daily.temperature_2m_min)
  ) {
    const matchedIdx = todayIso
      ? daily.time.findIndex((item) => typeof item === 'string' && item === todayIso)
      : -1;
    todayIdx = matchedIdx >= 0 ? matchedIdx : Math.min(3, Math.max(0, daily.time.length - 4));

    const maxCount = Math.min(4, daily.time.length - todayIdx);
    for (let offset = 0; offset < maxCount; offset += 1) {
      const i = todayIdx + offset;
      const dateIso = typeof daily.time[i] === 'string' ? daily.time[i] : '';
      const dCode = isValidNumber(daily.weather_code[i]) ? daily.weather_code[i] : 3;
      const dMax = isValidNumber(daily.temperature_2m_max[i])
        ? Math.round(daily.temperature_2m_max[i])
        : tempC;
      const dMin = isValidNumber(daily.temperature_2m_min[i])
        ? Math.round(daily.temperature_2m_min[i])
        : tempC;
      const probRaw = Array.isArray(daily.precipitation_probability_max)
        ? daily.precipitation_probability_max[i]
        : 0;
      const dProb = isValidNumber(probRaw) ? Math.min(100, Math.max(0, Math.round(probRaw))) : 0;
      const sumRaw = Array.isArray(daily.precipitation_sum) ? daily.precipitation_sum[i] : 0;
      const dSum = isValidNumber(sumRaw) ? Number(Math.max(0, sumRaw).toFixed(1)) : 0;
      const windRaw = Array.isArray(daily.wind_speed_10m_max) ? daily.wind_speed_10m_max[i] : 0;
      const dWind = isValidNumber(windRaw) ? Math.round(Math.max(0, windRaw)) : 0;

      const dInterpreted = interpretWeatherCode(dCode, true);
      const { dayLabel, fullDateLabel } = formatForecastDate(dateIso, offset);
      const tips = buildClothingAndActivityTip({
        isRainOrStorm: dInterpreted.isRainOrStorm,
        precipitationProbPct: dProb,
        windKmh: dWind,
        tempMaxC: dMax,
        tempMinC: dMin,
        code: dCode,
      });

      dailyForecast.push({
        dateIso,
        dayLabel,
        fullDateLabel,
        tempMaxC: dMax,
        tempMinC: dMin,
        precipitationProbPct: dProb,
        precipitationSumMm: dSum,
        windMaxKmh: dWind,
        code: dCode,
        labelEs: dInterpreted.labelEs,
        iconKey: dInterpreted.iconKey,
        isRainOrStorm: dInterpreted.isRainOrStorm,
        clothingTip: tips.clothingTip,
        activityTip: tips.activityTip,
        isCaution: tips.isCaution,
      });
    }
  }

  // Compute trail condition from real past 3 days rainfall + today's rain & hourly forecast
  const getDailyRain = (idx: number): number => {
    if (!daily || !Array.isArray(daily.precipitation_sum) || idx < 0 || idx >= daily.precipitation_sum.length) {
      return 0;
    }
    const raw = daily.precipitation_sum[idx];
    return isValidNumber(raw) ? Math.max(0, raw) : 0;
  };

  const todayRainRaw = getDailyRain(todayIdx);
  const yesterdayRainRaw = getDailyRain(todayIdx - 1);
  const twoDaysAgoRaw = getDailyRain(todayIdx - 2);
  const threeDaysAgoRaw = getDailyRain(todayIdx - 3);

  const todayRainMm = Number(todayRainRaw.toFixed(1));
  const yesterdayRainMm = Number(yesterdayRainRaw.toFixed(1));
  const olderRainMm = Number((twoDaysAgoRaw + threeDaysAgoRaw).toFixed(1));
  const recentRain3dMm = Number((yesterdayRainRaw + twoDaysAgoRaw + threeDaysAgoRaw).toFixed(1));

  // Drying factor based on today's max temperature & wind
  const todayMaxTemp = dailyForecast[0]?.tempMaxC ?? tempC;
  const todayMaxWind = dailyForecast[0]?.windMaxKmh ?? windKmh;
  const dryingRelief =
    (todayMaxTemp >= 24 ? 1.2 : todayMaxTemp >= 19 ? 0.5 : 0) +
    (todayMaxWind >= 18 && todayRainRaw < 0.5 ? 0.5 : 0);

  const rawWeightedRain =
    todayRainRaw * 1.0 +
    yesterdayRainRaw * 0.75 +
    twoDaysAgoRaw * 0.45 +
    threeDaysAgoRaw * 0.25;
  const weightedRainIndex = Number(Math.max(0, rawWeightedRain - dryingRelief).toFixed(1));

  let mudLevel: MudLevel = 'seco';
  let mudLabel = 'Seco y firme';
  let mudScore: 1 | 2 | 3 | 4 = 1;
  let mudSummary = 'Buena tracción y suelo seco en los senderos principales.';
  let footwearTip = 'Zapatillas cerradas o bototos cómodos de campo.';

  if (weightedRainIndex >= 15) {
    mudLevel = 'alto';
    mudLabel = 'Barro alto';
    mudScore = 4;
    mudSummary = 'Suelo saturado por lluvias recientes; zonas bajas pueden estar resbaladizas.';
    footwearTip = 'Botas de goma o trekking impermeable obligatorio.';
  } else if (weightedRainIndex >= 6) {
    mudLevel = 'moderado';
    mudLabel = 'Barro moderado';
    mudScore = 3;
    mudSummary = 'Sectores sombríos y bajadas con barro blando; avanzar con precaución.';
    footwearTip = 'Bototos impermeables con buena suela y polainas opcionales.';
  } else if (weightedRainIndex >= 1) {
    mudLevel = 'humedo';
    mudLabel = 'Húmedo';
    mudScore = 2;
    mudSummary = 'Tierra firme con humedad superficial y algunos tramos blandos cerca de vertientes.';
    footwearTip = 'Calzado cerrado con buen agarre (ideal trekking).';
  }

  // Extract real sunrise & sunset for today
  const getDailyClock = (arr: unknown, idx: number): string => {
    if (!Array.isArray(arr) || idx < 0 || idx >= arr.length) return '';
    const raw = arr[idx];
    if (typeof raw !== 'string') return '';
    const match = raw.match(/T(\d{2}:\d{2})/);
    return match ? `${match[1]} hrs` : '';
  };

  const sunriseLabel = getDailyClock(daily?.sunrise, todayIdx);
  const sunsetLabel = getDailyClock(daily?.sunset, todayIdx);

  // Score daytime hourly slots (09:00 - 19:00) for today
  const hourlySlots: HourlyRidingSlot[] = [];
  const hourly = payload.hourly;
  if (
    hourly &&
    Array.isArray(hourly.time) &&
    Array.isArray(hourly.temperature_2m) &&
    todayIso
  ) {
    for (let i = 0; i < hourly.time.length; i += 1) {
      const t = hourly.time[i];
      if (typeof t !== 'string' || !t.startsWith(`${todayIso}T`)) continue;
      const hourMatch = t.match(/T(\d{2}):/);
      if (!hourMatch) continue;
      const hourNum = Number(hourMatch[1]);
      if (hourNum < 9 || hourNum > 19) continue;

      const hTemp = isValidNumber(hourly.temperature_2m[i])
        ? Math.round(hourly.temperature_2m[i])
        : tempC;
      const hRainRaw = Array.isArray(hourly.precipitation) ? hourly.precipitation[i] : 0;
      const hRain = isValidNumber(hRainRaw) ? Number(Math.max(0, hRainRaw).toFixed(1)) : 0;
      const hWindRaw = Array.isArray(hourly.wind_speed_10m) ? hourly.wind_speed_10m[i] : 0;
      const hWind = isValidNumber(hWindRaw) ? Math.round(Math.max(0, hWindRaw)) : 0;
      const hCodeRaw = Array.isArray(hourly.weather_code) ? hourly.weather_code[i] : 3;
      const hCode = isValidNumber(hCodeRaw) ? hCodeRaw : 3;
      const hIsDay = Array.isArray(hourly.is_day) ? hourly.is_day[i] === 1 : hourNum <= 20;

      const hInterpreted = interpretWeatherCode(hCode, hIsDay);

      let score = 100;
      if (hCode >= 95) score -= 85;
      if (hRain >= 3) score -= 65;
      else if (hRain >= 1) score -= 45;
      else if (hRain > 0) score -= 25;
      else if (hInterpreted.isRainOrStorm) score -= 20;

      if (hWind >= 35) score -= 40;
      else if (hWind >= 25) score -= 20;
      else if (hWind >= 18) score -= 8;

      if (hTemp >= 30) score -= 22;
      else if (hTemp >= 27) score -= 12;
      else if (hTemp <= 8) score -= 20;
      else if (hTemp <= 11) score -= 8;

      if (hCode === 45 || hCode === 48) score -= 15;
      score = Math.max(0, Math.min(100, score));

      const quality: RidingSlotQuality =
        score >= 76 ? 'optimo' : score >= 48 ? 'aceptable' : 'precaucion';

      hourlySlots.push({
        timeIso: t,
        hourLabel: `${String(hourNum).padStart(2, '0')}:00`,
        tempC: hTemp,
        precipitationMm: hRain,
        windKmh: hWind,
        code: hCode,
        labelEs: hInterpreted.labelEs,
        score,
        quality,
      });
    }
  }

  // Find best contiguous 3-hour window (or 2-hour if fewer)
  let optimalWindowLabel = '09:30 – 12:30 hrs';
  let optimalWindowNote = 'Horario estimado sujeto a luz de día y clima local.';

  if (hourlySlots.length >= 2) {
    const winSize = hourlySlots.length >= 3 ? 3 : 2;
    let bestStart = 0;
    let bestAvg = -1;
    for (let s = 0; s <= hourlySlots.length - winSize; s += 1) {
      let sum = 0;
      for (let k = 0; k < winSize; k += 1) {
        sum += hourlySlots[s + k].score;
      }
      const avg = sum / winSize;
      if (avg > bestAvg) {
        bestAvg = avg;
        bestStart = s;
      }
    }
    const startSlot = hourlySlots[bestStart];
    const endSlot = hourlySlots[bestStart + winSize - 1];
    const startHour = Number(startSlot.hourLabel.slice(0, 2));
    const endHour = Number(endSlot.hourLabel.slice(0, 2)) + 1;
    optimalWindowLabel = `${String(startHour).padStart(2, '0')}:00 – ${String(endHour).padStart(2, '0')}:00 hrs`;

    if (bestAvg >= 76) {
      optimalWindowNote = `Temperatura agradable (${startSlot.tempC}–${endSlot.tempC}°C) y baja lluvia prevista.`;
    } else if (bestAvg >= 48) {
      optimalWindowNote = 'Ventana más favorable del día; revisa viento y lleva cortaviento o impermeable.';
    } else {
      optimalWindowNote = 'Condiciones exigentes hoy: te sugerimos confirmar por WhatsApp antes de salir.';
    }
  }

  // Per-trail status estimation based on real Menque terrain sensitivity
  const trailZones: TrailZoneStatus[] = [
    {
      id: 'linea_ferrea',
      name: 'Ex Línea Férrea',
      statusLabel:
        mudLevel === 'alto'
          ? 'Transitable c/ cuidado'
          : mudLevel === 'moderado'
            ? 'Húmeda firme'
            : 'Óptima',
      tone: mudLevel === 'alto' ? 'moderate' : 'good',
      note:
        mudLevel === 'alto'
          ? 'Trazado plano que drena mejor; mejor alternativa tras lluvias intensas.'
          : 'Sendero plano y rápido de secar, ideal para paseos familiares.',
    },
    {
      id: 'cascada',
      name: 'La Cascada de Menque',
      statusLabel:
        mudLevel === 'alto'
          ? 'Barro y resbaladiza'
          : mudLevel === 'moderado'
            ? 'Barro moderado'
            : mudLevel === 'humedo'
              ? 'Húmeda en sombra'
              : 'Óptima',
      tone:
        mudLevel === 'alto'
          ? 'caution'
          : mudLevel === 'moderado' || mudLevel === 'humedo'
            ? 'moderate'
            : 'good',
      note:
        mudLevel === 'seco'
          ? 'Buen agarre en bosque y entorno húmedo fresco junto al agua.'
          : 'Sector sombrío con agua: retiene humedad más tiempo que el valle.',
    },
    {
      id: 'montana',
      name: 'La Montaña Chilena',
      statusLabel:
        todayMaxWind >= 35 || mudLevel === 'alto'
          ? 'Confirmar salida'
          : mudLevel === 'moderado'
            ? 'Tramos blandos'
            : todayMaxWind >= 24
              ? 'Viento moderado'
              : 'Óptima',
      tone:
        todayMaxWind >= 35 || mudLevel === 'alto'
          ? 'caution'
          : mudLevel === 'moderado' || todayMaxWind >= 24
            ? 'moderate'
            : 'good',
      note:
        todayMaxWind >= 35
          ? 'Ráfagas previstas en altura; confirmar condiciones por WhatsApp.'
          : mudLevel === 'moderado' || mudLevel === 'alto'
            ? 'Pendientes expuestas: usar calzado de trekking con buena suela.'
            : 'Excelente visibilidad estimada en miradores altos.',
    },
  ];

  const trailCondition: TrailConditionData = {
    recentRain3dMm,
    todayRainMm,
    yesterdayRainMm,
    olderRainMm,
    weightedRainIndex,
    mudLevel,
    mudLabel,
    mudScore,
    mudSummary,
    footwearTip,
    optimalWindowLabel,
    optimalWindowNote,
    sunriseLabel,
    sunsetLabel,
    hourlySlots,
    trailZones,
  };

  return {
    tempC,
    apparentTempC,
    humidity,
    windKmh,
    precipitationMm,
    code: current.weather_code,
    isDay,
    labelEs: interpreted.labelEs,
    iconKey: interpreted.iconKey,
    ridingTip,
    clothingTip,
    isCaution,
    placeName: coords.placeName,
    observedTime: typeof current.time === 'string' ? formatObservedTime(current.time) : '',
    fetchedAtMs: Date.now(),
    dailyForecast,
    trailCondition,
  };
}
