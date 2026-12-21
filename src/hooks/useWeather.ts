import { useCallback, useEffect, useState } from 'react';
import {
  extractPrimaryPlaceName,
  fetchCurrentWeather,
  resolveWeatherCoordinates,
  WeatherData,
} from '../lib/weatherService';

const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  data: WeatherData;
  expiresAt: number;
}

const weatherCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<WeatherData>>();

export interface UseWeatherOptions {
  latitude?: number;
  longitude?: number;
  locationLabel: string;
  mapQuery: string;
}

export interface UseWeatherResult {
  weather: WeatherData | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

function hasValidCoords(lat?: number, lng?: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
}

function getCacheKey(options: UseWeatherOptions): string {
  if (
    typeof options.latitude === 'number' &&
    typeof options.longitude === 'number' &&
    Number.isFinite(options.latitude) &&
    Number.isFinite(options.longitude)
  ) {
    return `coords:${options.latitude.toFixed(3)},${options.longitude.toFixed(3)}`;
  }
  const primary = extractPrimaryPlaceName(options.locationLabel, options.mapQuery);
  return `place:${primary.toLowerCase()}`;
}

export function useWeather({
  latitude,
  longitude,
  locationLabel,
  mapQuery,
}: UseWeatherOptions): UseWeatherResult {
  const cacheKey = getCacheKey({ latitude, longitude, locationLabel, mapQuery });
  const cached = weatherCache.get(cacheKey);
  const initialData = cached && cached.expiresAt > Date.now() ? cached.data : null;

  const [weather, setWeather] = useState<WeatherData | null>(initialData);
  const [loading, setLoading] = useState<boolean>(initialData === null);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => {
    weatherCache.delete(cacheKey);
    setRefreshTick((tick) => tick + 1);
  }, [cacheKey]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const load = async (forceFresh: boolean) => {
      const existing = weatherCache.get(cacheKey);
      if (!forceFresh && existing && existing.expiresAt > Date.now()) {
        if (active) {
          setWeather(existing.data);
          setLoading(false);
          setError(null);
        }
        return;
      }

      if (active) {
        setLoading(true);
        setError(null);
      }

      try {
        let promise = !forceFresh ? inflightRequests.get(cacheKey) : undefined;
        if (!promise) {
          promise = (async () => {
            const coords =
              hasValidCoords(latitude, longitude) &&
              latitude !== undefined &&
              longitude !== undefined
                ? {
                    lat: latitude,
                    lng: longitude,
                    placeName: extractPrimaryPlaceName(locationLabel, mapQuery),
                  }
                : await resolveWeatherCoordinates(locationLabel, mapQuery, controller.signal);

            const data = await fetchCurrentWeather(coords, controller.signal);
            weatherCache.set(cacheKey, {
              data,
              expiresAt: Date.now() + CACHE_TTL_MS,
            });
            return data;
          })().finally(() => {
            inflightRequests.delete(cacheKey);
          });
          inflightRequests.set(cacheKey, promise);
        }

        const data = await promise;
        if (active) {
          setWeather(data);
          setError(null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (active) {
          setError('Clima no disponible');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void load(refreshTick > 0);

    return () => {
      active = false;
      controller.abort();
    };
  }, [cacheKey, latitude, longitude, locationLabel, mapQuery, refreshTick]);

  return { weather, loading, error, refresh };
}
