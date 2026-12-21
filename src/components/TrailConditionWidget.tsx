import {
  CloudRain,
  Clock,
  Footprints,
  MessageCircle,
  Mountain,
  RefreshCw,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
import { useState } from 'react';
import { useWeather } from '../hooks/useWeather';
import { buildWhatsAppHref } from '../lib/firestoreService';
import {
  MudLevel,
  RidingSlotQuality,
  TrailZoneStatus,
} from '../lib/weatherService';

interface TrailConditionWidgetProps {
  locationLabel: string;
  mapQuery: string;
  latitude?: number;
  longitude?: number;
  whatsappNumber: string;
}

const MUD_BADGE_STYLES: Record<MudLevel, string> = {
  seco: 'bg-[#E6F1EC] text-[#0E3D3A] border-[#BBD6C9]',
  humedo: 'bg-[#F4EFE0] text-[#7A5416] border-[#DFCFA3]',
  moderado: 'bg-[#FBECE0] text-[#9A4E1A] border-[#E7C2A4]',
  alto: 'bg-[#F8E2DC] text-[#8F2C1E] border-[#E0B0A6]',
};

const MUD_BAR_ACTIVE_STYLES: Record<MudLevel, string> = {
  seco: 'bg-[#176B45]',
  humedo: 'bg-[#B98524]',
  moderado: 'bg-[#C56F34]',
  alto: 'bg-[#A63A2B]',
};

const SLOT_QUALITY_STYLES: Record<
  RidingSlotQuality,
  { bar: string; active: string; text: string; label: string }
> = {
  optimo: {
    bar: 'bg-[#176B45]',
    active: 'border-[#0E3D3A] bg-white ring-1 ring-[#0E3D3A]/15',
    text: 'text-[#0E3D3A]',
    label: 'Óptimo',
  },
  aceptable: {
    bar: 'bg-[#C56F34]',
    active: 'border-[#C56F34] bg-[#FDF7F0] ring-1 ring-[#C56F34]/20',
    text: 'text-[#8F4A18]',
    label: 'Aceptable',
  },
  precaucion: {
    bar: 'bg-[#1F6E82]',
    active: 'border-[#1F6E82] bg-[#F1F8FA] ring-1 ring-[#1F6E82]/20',
    text: 'text-[#185868]',
    label: 'Precaución',
  },
};

const ZONE_BADGE_STYLES: Record<TrailZoneStatus['tone'], string> = {
  good: 'bg-[#E6F1EC] text-[#0E3D3A] border-[#BBD6C9]',
  moderate: 'bg-[#FBECE0] text-[#9A4E1A] border-[#E7C2A4]',
  caution: 'bg-[#F8E2DC] text-[#8F2C1E] border-[#E0B0A6]',
};

export function TrailConditionWidget({
  locationLabel,
  mapQuery,
  latitude,
  longitude,
  whatsappNumber,
}: TrailConditionWidgetProps) {
  const { weather, loading, error, refresh } = useWeather({
    latitude,
    longitude,
    locationLabel,
    mapQuery,
  });

  const [selectedHourIdx, setSelectedHourIdx] = useState<number | null>(null);

  if (loading && !weather) {
    return (
      <div
        id="estado-senderos"
        className="mt-6 rounded-2xl border border-[#E2DED6] bg-[#FAF9F6] p-6 sm:p-8 scroll-mt-24"
        aria-live="polite"
      >
        <div className="h-4 w-48 rounded bg-[#EFE6D8]" aria-hidden="true" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-28 rounded-xl bg-[#EFE6D8]/70" aria-hidden="true" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !weather) {
    return null;
  }

  if (!weather) return null;

  const trail = weather.trailCondition;
  const slots = trail.hourlySlots;
  const activeSlot =
    selectedHourIdx !== null && selectedHourIdx >= 0 && selectedHourIdx < slots.length
      ? slots[selectedHourIdx]
      : null;

  const whatsappHref = buildWhatsAppHref(
    whatsappNumber,
    `Hola, vi el estado estimado de senderos (${trail.mudLabel}, lluvia últimos 3 días: ${trail.recentRain3dMm} mm) y quiero confirmar condiciones para salir hoy en Menque.`
  );

  return (
    <div
      id="estado-senderos"
      className="mt-6 rounded-2xl border border-[#E2DED6] bg-[#FAF9F6] overflow-hidden scroll-mt-24"
    >
      {/* Header */}
      <div className="px-6 sm:px-8 py-5 border-b border-[#E2DED6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#C56F34]">
            Estado de senderos · Estimación meteorológica
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0E3D3A] mt-0.5">
            Lluvia reciente, nivel de barro y mejores horarios hoy
          </h3>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="Actualizar estado estimado de senderos"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] hover:bg-[#EFE6D8] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* Top 3-metric summary strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Recent rainfall */}
          <div className="rounded-xl bg-white border border-[#E2DED6] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#55635E]">
                  Lluvia acumulada (3 días previos)
                </p>
                <p className="font-display text-3xl font-semibold text-[#0E3D3A] mt-1 tabular-nums">
                  {trail.recentRain3dMm.toFixed(1)} mm
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#F1F8FA] border border-[#CFE4EA] flex items-center justify-center shrink-0">
                <CloudRain className="w-5 h-5 text-[#1F6E82]" />
              </div>
            </div>
            <div className="pt-3 border-t border-[#EFEAE0] text-xs text-[#55635E] flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              <span>Hoy: <strong className="text-[#1A2220]">{trail.todayRainMm.toFixed(1)} mm</strong></span>
              <span>Ayer: <strong className="text-[#1A2220]">{trail.yesterdayRainMm.toFixed(1)} mm</strong></span>
              <span>2–3 d: <strong className="text-[#1A2220]">{trail.olderRainMm.toFixed(1)} mm</strong></span>
            </div>
          </div>

          {/* Mud level meter */}
          <div className="rounded-xl bg-white border border-[#E2DED6] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#55635E]">
                  Nivel de barro estimado
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${MUD_BADGE_STYLES[trail.mudLevel]}`}
                  >
                    {trail.mudLabel}
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#FAF3E8] border border-[#E7D8C3] flex items-center justify-center shrink-0">
                <Footprints className="w-5 h-5 text-[#C56F34]" />
              </div>
            </div>

            <div>
              <div className="grid grid-cols-4 gap-1.5 mb-2" aria-label={`Nivel ${trail.mudScore} de 4`}>
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-2 rounded-full ${
                      step <= trail.mudScore
                        ? MUD_BAR_ACTIVE_STYLES[trail.mudLevel]
                        : 'bg-[#EFE6D8]'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-[#55635E] leading-relaxed">
                {trail.footwearTip}
              </p>
            </div>
          </div>

          {/* Optimal riding hours */}
          <div className="rounded-xl bg-[#0E3D3A] text-[#FAF9F6] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#C7D8D2]">
                  Mejor ventana para cabalgar hoy
                </p>
                <p className="font-display text-2xl font-semibold mt-1 tabular-nums leading-tight">
                  {trail.optimalWindowLabel}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-[#FFF8EE]/15 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-[#F0B078]" />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-[#DCE7E3] leading-relaxed">
                {trail.optimalWindowNote}
              </p>
              {(trail.sunriseLabel || trail.sunsetLabel) && (
                <div className="pt-2 border-t border-white/15 flex items-center gap-4 text-[11px] text-[#C7D8D2] tabular-nums">
                  {trail.sunriseLabel && (
                    <span className="inline-flex items-center gap-1">
                      <Sunrise className="w-3.5 h-3.5 text-[#F0B078]" />
                      {trail.sunriseLabel}
                    </span>
                  )}
                  {trail.sunsetLabel && (
                    <span className="inline-flex items-center gap-1">
                      <Sunset className="w-3.5 h-3.5 text-[#F0B078]" />
                      {trail.sunsetLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Hourly riding window timeline (09:00 - 19:00) */}
        {slots.length > 0 && (
          <div className="rounded-xl bg-white border border-[#E2DED6] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
              <div>
                <p className="text-sm font-semibold text-[#0E3D3A]">
                  Condiciones por hora (09:00 a 19:00 hrs)
                </p>
                <p className="text-xs text-[#55635E]">
                  Toca una hora para revisar temperatura, viento y lluvia prevista.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[#55635E]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#176B45]" aria-hidden="true" />
                  Óptimo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C56F34]" aria-hidden="true" />
                  Aceptable
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1F6E82]" aria-hidden="true" />
                  Precaución
                </span>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2">
              {slots.map((slot, idx) => {
                const st = SLOT_QUALITY_STYLES[slot.quality];
                const isActive = selectedHourIdx === idx;
                return (
                  <button
                    key={slot.timeIso}
                    type="button"
                    onClick={() => setSelectedHourIdx(isActive ? null : idx)}
                    className={`rounded-lg border px-2 py-2.5 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] ${
                      isActive ? st.active : 'border-[#E2DED6] bg-[#FAF9F6] hover:bg-white'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-[#1A2220] tabular-nums">
                      {slot.hourLabel.slice(0, 2)}h
                    </p>
                    <div className={`h-1.5 w-full rounded-full my-2 ${st.bar}`} />
                    <p className="text-xs font-semibold text-[#0E3D3A] tabular-nums">
                      {slot.tempC}°
                    </p>
                    {slot.precipitationMm > 0 ? (
                      <p className="text-[10px] text-[#1F6E82] font-semibold mt-0.5 tabular-nums">
                        {slot.precipitationMm}mm
                      </p>
                    ) : (
                      <p className="text-[10px] text-[#55635E] mt-0.5 tabular-nums">
                        {slot.windKmh}k
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {activeSlot && (
              <div className="mt-3 pt-3 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-[#0E3D3A] tabular-nums">
                    {activeSlot.hourLabel} hrs · {activeSlot.labelEs}
                  </span>
                  <span className={`font-semibold ${SLOT_QUALITY_STYLES[activeSlot.quality].text}`}>
                    ({SLOT_QUALITY_STYLES[activeSlot.quality].label})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#55635E] tabular-nums">
                  <span>Temp: <strong className="text-[#1A2220]">{activeSlot.tempC}°C</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-[#788882]" />
                    {activeSlot.windKmh} km/h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CloudRain className="w-3.5 h-3.5 text-[#1F6E82]" />
                    {activeSlot.precipitationMm} mm
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Per-trail estimated condition row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {trail.trailZones.map((zone) => (
            <div
              key={zone.id}
              className="rounded-xl bg-white border border-[#E2DED6] p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#0E3D3A] flex items-center gap-1.5 min-w-0">
                  <Mountain className="w-4 h-4 text-[#C56F34] shrink-0" />
                  <span className="truncate">{zone.name}</span>
                </p>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 ${ZONE_BADGE_STYLES[zone.tone]}`}
                >
                  {zone.statusLabel}
                </span>
              </div>
              <p className="text-xs text-[#55635E] leading-relaxed">{zone.note}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Transparent footer & WhatsApp check */}
      <div className="px-6 sm:px-8 py-3 bg-[#F4EFE7] border-t border-[#E2DED6] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#55635E]">
        <span>
          Estimación referencial calculada con lluvia real reciente y pronóstico horario de Open-Meteo (no reemplaza revisión presencial).
        </span>
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#176B45] hover:bg-[#115235] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Confirmar sendero hoy</span>
          </a>
        )}
      </div>
    </div>
  );
}
