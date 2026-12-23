import {
  ArrowDownRight,
  Cloud,
  Droplets,
  RefreshCw,
  Thermometer,
  Umbrella,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useWeather } from '../hooks/useWeather';
import { ForecastWeatherIcon } from './WeatherForecastWidget';

interface WeatherBadgeProps {
  variant: 'hero' | 'card';
  locationLabel: string;
  mapQuery: string;
  latitude?: number;
  longitude?: number;
}

export function WeatherBadge({
  variant,
  locationLabel,
  mapQuery,
  latitude,
  longitude,
}: WeatherBadgeProps) {
  const { weather, loading, error, refresh } = useWeather({
    latitude,
    longitude,
    locationLabel,
    mapQuery,
  });

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  if (variant === 'card') {
    if (loading && !weather) {
      return (
        <div
          className="py-4 border-b border-[#E2DED6] flex items-center gap-3 text-sm text-[#55635E]"
          aria-live="polite"
        >
          <div className="w-9 h-9 rounded-lg bg-[#EFE6D8] shrink-0" aria-hidden="true" />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="h-3.5 w-36 bg-[#EFE6D8] rounded" aria-hidden="true" />
            <div className="h-3 w-52 bg-[#EFE6D8]/80 rounded" aria-hidden="true" />
          </div>
        </div>
      );
    }

    if (error && !weather) {
      return (
        <div className="py-4 border-b border-[#E2DED6] flex items-center justify-between gap-3 text-xs text-[#55635E]">
          <span className="inline-flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[#80908A]" />
            <span>Clima en tiempo real no disponible</span>
          </span>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1 font-medium text-[#0E3D3A] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reintentar</span>
          </button>
        </div>
      );
    }

    if (!weather) return null;

    return (
      <div className="py-4 border-b border-[#E2DED6]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E2DED6] flex items-center justify-center shrink-0 mt-0.5">
              <ForecastWeatherIcon iconKey={weather.iconKey} className="w-5 h-5" tone="light" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="font-display text-lg font-semibold text-[#0E3D3A] tabular-nums">
                  {weather.tempC}°C
                </span>
                <span className="text-sm font-medium text-[#1A2220]">
                  {weather.labelEs}
                </span>
                <span className="text-xs text-[#55635E]">
                  · {weather.placeName}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55635E] mt-1 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-[#788882]" />
                  {weather.windKmh} km/h
                </span>
                <span className="inline-flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-[#788882]" />
                  {weather.humidity}%
                </span>
                {weather.precipitationMm > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#1F6E82] font-medium">
                    <Umbrella className="w-3.5 h-3.5" />
                    {weather.precipitationMm} mm
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            title="Actualizar clima"
            aria-label="Actualizar clima actual"
            className="p-1.5 rounded-lg text-[#55635E] hover:text-[#0E3D3A] hover:bg-white transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        <p
          className={`text-xs leading-relaxed mt-2.5 ${
            weather.isCaution ? 'text-[#9A4E1A] font-medium' : 'text-[#55635E]'
          }`}
        >
          {weather.ridingTip}
        </p>
        <a
          href="#pronostico-menque"
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent('menque:show-conditions-tab', { detail: 'pronostico' })
            );
          }}
          className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#0E3D3A] hover:text-[#C56F34] transition-colors"
        >
          <span>Ver pronóstico de 3 días y vestimenta</span>
          <ArrowDownRight className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  // Hero compact interactive badge with click-to-open detail popover
  if (loading && !weather) {
    return (
      <div
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-[#FFF8EE]/15 text-xs text-[#D7E1DD]"
        aria-live="polite"
      >
        <Cloud className="w-3.5 h-3.5 text-[#D7E1DD]/80" />
        <span>Consultando clima…</span>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <button
        type="button"
        onClick={refresh}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/14 border border-[#FFF8EE]/15 text-xs text-[#D7E1DD] transition-colors cursor-pointer"
        aria-label="Clima no disponible. Reintentar."
      >
        <Cloud className="w-3.5 h-3.5" />
        <span>Clima no disponible</span>
      </button>
    );
  }

  if (!weather) return null;

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`Clima actual en ${weather.placeName}: ${weather.tempC} grados, ${weather.labelEs}. Ver detalles.`}
        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/16 border border-[#FFF8EE]/20 text-[#FFF8EE] text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]"
      >
        <ForecastWeatherIcon iconKey={weather.iconKey} className="w-4 h-4 shrink-0" tone="dark" />
        <span className="tabular-nums font-semibold">{weather.tempC}°C</span>
        <span className="text-[#D7E1DD] font-normal hidden sm:inline">
          · {weather.labelEs}
        </span>
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={`Detalle del clima en ${weather.placeName}`}
          className="absolute left-0 top-full mt-2.5 z-40 w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl bg-[#FAF9F6] text-[#1A2220] border border-[#E2DED6] shadow-2xl p-4"
        >
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2DED6]">
            <div>
              <p className="text-xs font-medium text-[#C56F34]">
                Clima ahora en {weather.placeName}
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-display text-2xl font-semibold text-[#0E3D3A] tabular-nums">
                  {weather.tempC}°C
                </span>
                <span className="text-sm font-medium text-[#1A2220]">
                  {weather.labelEs}
                </span>
              </div>
              {weather.observedTime && (
                <p className="text-[11px] text-[#55635E] mt-0.5 tabular-nums">
                  Medición local: {weather.observedTime}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={refresh}
                disabled={loading}
                aria-label="Actualizar clima"
                title="Actualizar clima"
                className="p-1.5 rounded-lg text-[#55635E] hover:text-[#0E3D3A] hover:bg-[#EFE6D8] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar detalle del clima"
                className="p-1.5 rounded-lg text-[#55635E] hover:text-[#0E3D3A] hover:bg-[#EFE6D8] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 py-3 border-b border-[#E2DED6] text-center">
            <div className="bg-white rounded-xl border border-[#E2DED6]/80 px-2 py-2">
              <Thermometer className="w-3.5 h-3.5 text-[#C56F34] mx-auto mb-1" />
              <p className="text-xs font-semibold text-[#0E3D3A] tabular-nums">
                {weather.apparentTempC}°C
              </p>
              <p className="text-[10px] text-[#55635E]">Sensación</p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2DED6]/80 px-2 py-2">
              <Wind className="w-3.5 h-3.5 text-[#0E3D3A] mx-auto mb-1" />
              <p className="text-xs font-semibold text-[#0E3D3A] tabular-nums">
                {weather.windKmh} km/h
              </p>
              <p className="text-[10px] text-[#55635E]">Viento</p>
            </div>
            <div className="bg-white rounded-xl border border-[#E2DED6]/80 px-2 py-2">
              <Droplets className="w-3.5 h-3.5 text-[#1F6E82] mx-auto mb-1" />
              <p className="text-xs font-semibold text-[#0E3D3A] tabular-nums">
                {weather.humidity}%
              </p>
              <p className="text-[10px] text-[#55635E]">Humedad</p>
            </div>
          </div>

          {weather.precipitationMm > 0 && (
            <p className="text-xs font-medium text-[#1F6E82] flex items-center gap-1.5 pt-2.5">
              <Umbrella className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">Precipitación actual: {weather.precipitationMm} mm</span>
            </p>
          )}

          {weather.dailyForecast.length > 1 && (
            <div className="pt-2.5 mt-2.5 border-t border-[#E2DED6]">
              <p className="text-[11px] font-semibold text-[#0E3D3A] mb-2">
                Próximos 3 días
              </p>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                {weather.dailyForecast.slice(1, 4).map((day) => (
                  <div
                    key={day.dateIso}
                    className="rounded-xl bg-white border border-[#E2DED6]/80 px-1.5 py-2"
                  >
                    <p className="text-[10px] font-semibold text-[#0E3D3A] truncate">
                      {day.dayLabel}
                    </p>
                    <div className="flex justify-center my-1">
                      <ForecastWeatherIcon
                        iconKey={day.iconKey}
                        className="w-4 h-4"
                        tone="light"
                      />
                    </div>
                    <p className="text-[11px] tabular-nums">
                      <span className="font-semibold text-[#0E3D3A]">{day.tempMaxC}°</span>
                      <span className="text-[#55635E]"> / {day.tempMinC}°</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p
            className={`text-xs leading-relaxed pt-2.5 ${
              weather.isCaution ? 'text-[#9A4E1A] font-medium' : 'text-[#55635E]'
            }`}
          >
            {weather.ridingTip}
          </p>

          <a
            href="#pronostico-menque"
            onClick={() => {
              setOpen(false);
              window.dispatchEvent(
                new CustomEvent('menque:show-conditions-tab', { detail: 'pronostico' })
              );
            }}
            className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#0E3D3A] hover:text-[#C56F34] transition-colors"
          >
            <span>Ver pronóstico y vestimenta sugerida</span>
            <ArrowDownRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
