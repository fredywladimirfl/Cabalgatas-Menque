import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Compass,
  Droplets,
  Moon,
  RefreshCw,
  Shirt,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import { useState } from 'react';
import { useWeather } from '../hooks/useWeather';
import { WeatherIconKey } from '../lib/weatherService';

interface WeatherForecastWidgetProps {
  locationLabel: string;
  mapQuery: string;
  latitude?: number;
  longitude?: number;
}

export function ForecastWeatherIcon({
  iconKey,
  className = 'w-5 h-5',
  tone = 'light',
}: {
  iconKey: WeatherIconKey;
  className?: string;
  tone?: 'dark' | 'light';
}) {
  const sunColor = tone === 'dark' ? 'text-[#F0B078]' : 'text-[#C56F34]';
  const rainColor = tone === 'dark' ? 'text-[#9AD1DF]' : 'text-[#1F6E82]';
  const neutralColor = tone === 'dark' ? 'text-[#E7F0EC]' : 'text-[#0E3D3A]';
  const stormColor = tone === 'dark' ? 'text-[#F5C778]' : 'text-[#B26A18]';

  switch (iconKey) {
    case 'sun':
      return <Sun className={`${className} ${sunColor}`} strokeWidth={1.9} />;
    case 'moon':
      return <Moon className={`${className} ${neutralColor}`} strokeWidth={1.9} />;
    case 'cloud-sun':
      return <CloudSun className={`${className} ${sunColor}`} strokeWidth={1.9} />;
    case 'cloud-moon':
      return <CloudMoon className={`${className} ${neutralColor}`} strokeWidth={1.9} />;
    case 'fog':
      return <CloudFog className={`${className} ${neutralColor}`} strokeWidth={1.9} />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} ${rainColor}`} strokeWidth={1.9} />;
    case 'rain':
      return <CloudRain className={`${className} ${rainColor}`} strokeWidth={1.9} />;
    case 'snow':
      return <CloudSnow className={`${className} ${rainColor}`} strokeWidth={1.9} />;
    case 'storm':
      return <CloudLightning className={`${className} ${stormColor}`} strokeWidth={1.9} />;
    case 'cloud':
    default:
      return <Cloud className={`${className} ${neutralColor}`} strokeWidth={1.9} />;
  }
}

export function WeatherForecastWidget({
  locationLabel,
  mapQuery,
  latitude,
  longitude,
}: WeatherForecastWidgetProps) {
  const { weather, loading, error, refresh } = useWeather({
    latitude,
    longitude,
    locationLabel,
    mapQuery,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);

  if (loading && !weather) {
    return (
      <div
        id="pronostico-menque"
        className="mt-10 rounded-2xl border border-[#E2DED6] bg-[#FAF9F6] p-6 sm:p-8 scroll-mt-24"
        aria-live="polite"
      >
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#E2DED6]">
          <div className="space-y-2">
            <div className="h-3.5 w-40 rounded bg-[#EFE6D8]" aria-hidden="true" />
            <div className="h-6 w-64 rounded bg-[#EFE6D8]" aria-hidden="true" />
          </div>
          <div className="h-9 w-24 rounded-lg bg-[#EFE6D8]" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-4 h-36 rounded-xl bg-[#EFE6D8]/70" aria-hidden="true" />
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-36 rounded-xl bg-[#EFE6D8]/60" aria-hidden="true" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div
        id="pronostico-menque"
        className="mt-10 rounded-2xl border border-[#E2DED6] bg-[#FAF9F6] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 scroll-mt-24"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#E2DED6] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5 text-[#788882]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#0E3D3A]">
              Pronóstico del tiempo no disponible en este momento
            </p>
            <p className="text-xs text-[#55635E] mt-0.5">
              Intenta actualizar para consultar las condiciones actuales y de los próximos 3 días en Menque, Tomé.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] hover:bg-[#EFE6D8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reintentar</span>
        </button>
      </div>
    );
  }

  if (!weather) return null;

  const days = weather.dailyForecast.slice(0, 4);
  const safeSelectedIndex =
    selectedIndex >= 0 && selectedIndex < days.length ? selectedIndex : 0;
  const selectedDay = days[safeSelectedIndex];

  // Temperature range across the 4-day window to render proportional min-max bars
  const rangeMin = days.length > 0 ? Math.min(...days.map((d) => d.tempMinC)) : weather.tempC - 5;
  const rangeMax = days.length > 0 ? Math.max(...days.map((d) => d.tempMaxC)) : weather.tempC + 5;
  const tempSpan = Math.max(1, rangeMax - rangeMin);

  return (
    <div
      id="pronostico-menque"
      className="mt-10 rounded-2xl border border-[#E2DED6] bg-[#FAF9F6] overflow-hidden scroll-mt-24"
    >
      {/* Header strip */}
      <div className="px-6 sm:px-8 py-5 border-b border-[#E2DED6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#C56F34]">
            Pronóstico en vivo · Menque, Tomé
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0E3D3A] mt-0.5">
            Tiempo actual y próximos 3 días
          </h3>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          {weather.observedTime && (
            <span className="text-xs text-[#55635E] tabular-nums">
              Actualizado {weather.observedTime}
            </span>
          )}
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="Actualizar pronóstico del tiempo"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] hover:bg-[#EFE6D8] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* Main grid: Current panel (left) + 4-day interactive cards (right) */}
      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Current Conditions Summary */}
        <div className="lg:col-span-4 rounded-xl bg-[#0E3D3A] text-[#FAF9F6] p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#C7D8D2]">Ahora en Menque</p>
            <div className="flex items-center gap-4 mt-3">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-[#FFF8EE]/15 flex items-center justify-center shrink-0">
                <ForecastWeatherIcon
                  iconKey={weather.iconKey}
                  className="w-8 h-8"
                  tone="dark"
                />
              </div>
              <div>
                <p className="font-display text-4xl font-semibold leading-none tabular-nums">
                  {weather.tempC}°C
                </p>
                <p className="text-sm text-[#E2ECE8] mt-1">{weather.labelEs}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-5 mt-5 border-t border-white/15 text-center">
            <div>
              <Thermometer className="w-4 h-4 text-[#F0B078] mx-auto mb-1" />
              <p className="text-sm font-semibold tabular-nums">{weather.apparentTempC}°</p>
              <p className="text-[11px] text-[#C7D8D2]">Sensación</p>
            </div>
            <div>
              <Wind className="w-4 h-4 text-[#C7D8D2] mx-auto mb-1" />
              <p className="text-sm font-semibold tabular-nums">{weather.windKmh} km/h</p>
              <p className="text-[11px] text-[#C7D8D2]">Viento</p>
            </div>
            <div>
              <Droplets className="w-4 h-4 text-[#9AD1DF] mx-auto mb-1" />
              <p className="text-sm font-semibold tabular-nums">{weather.humidity}%</p>
              <p className="text-[11px] text-[#C7D8D2]">Humedad</p>
            </div>
          </div>

          {weather.precipitationMm > 0 && (
            <p className="mt-3 pt-3 border-t border-white/10 text-xs text-[#BCE3EC] flex items-center gap-1.5 tabular-nums">
              <Umbrella className="w-3.5 h-3.5 shrink-0" />
              <span>Precipitación actual: {weather.precipitationMm} mm</span>
            </p>
          )}
        </div>

        {/* 4-day interactive forecast (Hoy + próximos 3 días) */}
        <div className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="tablist" aria-label="Pronóstico por día">
            {days.map((day, idx) => {
              const isSelected = idx === safeSelectedIndex;
              const leftPct = Math.round(((day.tempMinC - rangeMin) / tempSpan) * 100);
              const widthPct = Math.max(
                14,
                Math.round(((day.tempMaxC - day.tempMinC) / tempSpan) * 100)
              );

              return (
                <button
                  key={day.dateIso || idx}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedIndex(idx)}
                  className={`text-left rounded-xl p-3.5 border transition-colors cursor-pointer flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] ${
                    isSelected
                      ? 'bg-white border-[#0E3D3A] shadow-sm ring-1 ring-[#0E3D3A]/15'
                      : 'bg-white/75 border-[#E2DED6] hover:bg-white hover:border-[#C9C2B6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0E3D3A] truncate">
                        {day.dayLabel}
                      </p>
                      <p className="text-[11px] text-[#55635E] truncate">
                        {idx === 0 ? 'Pronóstico hoy' : idx === 1 ? 'Día siguiente' : day.fullDateLabel}
                      </p>
                    </div>
                    <ForecastWeatherIcon
                      iconKey={day.iconKey}
                      className="w-6 h-6 shrink-0"
                      tone="light"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#1A2220] truncate">
                      {day.labelEs}
                    </p>

                    <div className="mt-2 flex items-center gap-2 text-xs tabular-nums">
                      <span className="text-[#55635E] font-medium w-7 text-right">
                        {day.tempMinC}°
                      </span>
                      <div className="flex-1 h-1.5 rounded-full bg-[#EFE6D8] overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0E3D3A]/70 via-[#C56F34] to-[#E89B58]"
                          style={{
                            marginLeft: `${Math.min(leftPct, 100 - widthPct)}%`,
                            width: `${Math.min(widthPct, 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-[#0E3D3A] font-semibold w-7">
                        {day.tempMaxC}°
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          day.precipitationProbPct >= 40
                            ? 'text-[#1F6E82] font-semibold'
                            : 'text-[#55635E]'
                        }`}
                      >
                        <Umbrella className="w-3 h-3" />
                        {day.precipitationProbPct}%
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#55635E]">
                        <Wind className="w-3 h-3" />
                        {day.windMaxKmh} km/h
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Clothing & outdoor activity recommendation for the selected day */}
          {selectedDay && (
            <div
              className={`rounded-xl border px-4 py-3.5 grid grid-cols-1 md:grid-cols-2 gap-4 ${
                selectedDay.isCaution
                  ? 'bg-[#FDF4EC] border-[#E7C2A4]'
                  : 'bg-white border-[#E2DED6]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Shirt
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    selectedDay.isCaution ? 'text-[#9A4E1A]' : 'text-[#C56F34]'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0E3D3A]">
                    Vestimenta sugerida ({selectedDay.dayLabel})
                  </p>
                  <p className="text-xs text-[#55635E] leading-relaxed mt-0.5">
                    {selectedDay.clothingTip}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 md:border-l md:border-[#E2DED6] md:pl-4">
                <Compass
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    selectedDay.isCaution ? 'text-[#9A4E1A]' : 'text-[#0E3D3A]'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0E3D3A]">
                    Recomendación para tu actividad
                  </p>
                  <p
                    className={`text-xs leading-relaxed mt-0.5 ${
                      selectedDay.isCaution ? 'text-[#7A3B10] font-medium' : 'text-[#55635E]'
                    }`}
                  >
                    {selectedDay.activityTip}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle footer attribution */}
      <div className="px-6 sm:px-8 py-2.5 bg-[#F4EFE7] border-t border-[#E2DED6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#55635E]">
        <span>Toca cada día para ver sugerencias de ropa y salidas en Menque, Tomé.</span>
        <span>Fuente: Open-Meteo</span>
      </div>
    </div>
  );
}
