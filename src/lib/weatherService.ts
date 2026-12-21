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
  isCaution: boolean;
  placeName: string;
  observedTime: string;
  fetchedAtMs: number;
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

function buildRidingTip(
  isRainOrStorm: boolean,
  windKmh: number,
  tempC: number,
  isDay: boolean,
  code: number
): { ridingTip: string; isCaution: boolean } {
  if (code >= 95) {
    return {
      ridingTip: 'Condición de tormenta. Te recomendamos confirmar o reprogramar tu salida por WhatsApp.',
      isCaution: true,
    };
  }
  if (isRainOrStorm) {
    return {
      ridingTip: 'Se registran precipitaciones. Consulta disponibilidad y lleva ropa impermeable si confirmas.',
      isCaution: true,
    };
  }
  if (windKmh >= 35) {
    return {
      ridingTip: 'Viento fuerte en la zona. Lleva cortaviento y confirma salidas a sectores altos.',
      isCaution: true,
    };
  }
  if (code === 45 || code === 48) {
    return {
      ridingTip: 'Neblina en el sector. Sugerimos ropa de abrigo y confirmar visibilidad antes de salir.',
      isCaution: false,
    };
  }
  if (!isDay) {
    return {
      ridingTip: 'Horario nocturno en Menque. Las cabalgatas guiadas operan con luz de día.',
      isCaution: false,
    };
  }
  if (tempC >= 27) {
    return {
      ridingTip: 'Jornada calurosa: ideal traer sombrero, bloqueador solar y agua para el recorrido.',
      isCaution: false,
    };
  }
  if (tempC <= 10) {
    return {
      ridingTip: 'Ambiente fresco de campo: ideal venir con chaqueta abrigada y calzado cerrado.',
      isCaution: false,
    };
  }
  return {
    ridingTip: 'Buenas condiciones para cabalgar y recorrer los senderos de Menque.',
    isCaution: false,
  };
}

function formatObservedTime(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}:\d{2})/);
  return match ? `${match[1]} hrs` : '';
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
  const { ridingTip, isCaution } = buildRidingTip(
    interpreted.isRainOrStorm,
    windKmh,
    tempC,
    isDay,
    current.weather_code
  );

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
    isCaution,
    placeName: coords.placeName,
    observedTime: typeof current.time === 'string' ? formatObservedTime(current.time) : '',
    fetchedAtMs: Date.now(),
  };
}
