import { Clock, CloudSun, ExternalLink, Footprints, MapPin, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_ROUTES } from '../data/defaultCatalog';
import { useWeather } from '../hooks/useWeather';
import { buildWhatsAppHref } from '../lib/firestoreService';
import {
  ActivityRecord,
  RoutePricingItem,
  SiteSettingsRecord,
} from '../types/menque';
import { LiveMapView, ResolvedPlace } from './LiveMapView';
import { TrailConditionWidget } from './TrailConditionWidget';
import { WeatherBadge } from './WeatherBadge';
import { WeatherForecastWidget } from './WeatherForecastWidget';

interface LocationAndScheduleSectionProps {
  activities: ActivityRecord[];
  routes: RoutePricingItem[];
  settings: SiteSettingsRecord;
}

export function LocationAndScheduleSection({
  activities,
  routes,
  settings,
}: LocationAndScheduleSectionProps) {
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);
  const [conditionsTab, setConditionsTab] = useState<'pronostico' | 'senderos'>('pronostico');

  const { weather } = useWeather({
    latitude: settings.latitude,
    longitude: settings.longitude,
    locationLabel: settings.locationLabel,
    mapQuery: settings.mapQuery,
  });

  useEffect(() => {
    const activateForecastTab = () => {
      setConditionsTab('pronostico');
      window.setTimeout(() => {
        document
          .getElementById('condiciones-menque')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    };

    const handleHashChange = () => {
      if (window.location.hash === '#pronostico-menque') {
        activateForecastTab();
      }
    };

    const handleTabEvent = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === 'pronostico' || detail === 'senderos') {
        setConditionsTab(detail);
        window.setTimeout(() => {
          document
            .getElementById('condiciones-menque')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      }
    };

    if (window.location.hash === '#pronostico-menque') {
      setConditionsTab('pronostico');
    }
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('menque:show-conditions-tab', handleTabEvent);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('menque:show-conditions-tab', handleTabEvent);
    };
  }, []);

  const visibleRoutes = routes.length > 0 ? routes : DEFAULT_ROUTES;

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    settings.whatsappMessage || 'Hola, quiero consultar por horarios y ubicación en Cabalgatas Menque.'
  );

  const mapsExternalHref = resolvedPlace
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        `${resolvedPlace.lat},${resolvedPlace.lng}`
      )}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        settings.mapQuery || settings.locationLabel
      )}&travelmode=driving`;

  return (
    <section id="ubicacion" className="py-16 lg:py-24 bg-white border-b border-[#E2DED6]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#C56F34] mb-2">
            Mapa en vivo, horarios y valores
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
            style={{ textWrap: 'balance' }}
          >
            Cómo llegar, ver senderos y planificar tu visita
          </h2>
          <p className="text-sm sm:text-base text-[#55635E] mt-3 leading-relaxed">
            Activa tu GPS para ver tu ubicación y calcular la ruta en auto hacia Menque, cambia entre vista satelital y relieve o revisa el trazado referencial de cada ruta.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left column: Schedule, Weather & Pricing table */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="bg-[#FAF9F6] border border-[#E2DED6] rounded-2xl p-6 sm:p-7 flex flex-col flex-1">
              <div className="flex items-start gap-3 pb-5 border-b border-[#E2DED6]">
                <Clock className="w-5 h-5 text-[#0E3D3A] shrink-0 mt-0.5" strokeWidth={1.8} />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0E3D3A] mb-1">
                    Horarios de atención
                  </h3>
                  <p className="text-sm text-[#55635E] leading-relaxed">
                    {settings.scheduleText}
                  </p>
                </div>
              </div>

              <WeatherBadge
                variant="card"
                locationLabel={settings.locationLabel}
                mapQuery={settings.mapQuery}
                latitude={settings.latitude}
                longitude={settings.longitude}
              />

              <div className="py-5 flex-1">
                <h3 className="font-display text-lg font-semibold text-[#0E3D3A] mb-3">
                  Resumen de rutas y valores
                </h3>
                <ul className="divide-y divide-[#E2DED6]">
                  {visibleRoutes.map((route) => (
                    <li
                      key={route.id}
                      className="py-2.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1A2220] truncate">
                          {route.routeName}
                        </p>
                        <p className="text-xs text-[#55635E] mt-0.5">
                          {route.duration}
                        </p>
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-[#0E3D3A] whitespace-nowrap shrink-0 tabular-nums">
                        {route.priceLabel} p/p
                      </span>
                    </li>
                  ))}
                  {activities.some((a) => a.category === 'equinoterapia') && (
                    <li className="py-2.5 last:pb-1 flex items-start justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1A2220] truncate">
                          Equinoterapia
                        </p>
                        <p className="text-xs text-[#55635E] mt-0.5">
                          45 a 60 minutos
                        </p>
                      </div>
                      <span className="text-xs sm:text-sm font-medium text-[#0E3D3A] whitespace-nowrap shrink-0">
                        Coordinar
                      </span>
                    </li>
                  )}
                </ul>
                {settings.priceNote && (
                  <p className="text-xs text-[#55635E] leading-relaxed mt-4 pt-3 border-t border-[#E2DED6]/80">
                    {settings.priceNote}
                  </p>
                )}
              </div>

              <div className="pt-5 border-t border-[#E2DED6] space-y-3">
                <div className="flex items-start gap-2.5 text-sm">
                  <MapPin className="w-4 h-4 text-[#C56F34] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#1A2220]">
                      {resolvedPlace?.title || settings.locationLabel}
                    </p>
                    <p className="text-xs text-[#55635E] leading-relaxed mt-0.5">
                      {resolvedPlace?.address || settings.meetingNotes}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={mapsExternalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] rounded-lg hover:bg-[#F4ECE0] transition-colors whitespace-nowrap"
                  >
                    <span>Cómo llegar</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#176B45] rounded-lg hover:bg-[#115235] transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Interactive Real-Time Map with GPS, Route ETA, Trails & Fullscreen */}
          <div className="lg:col-span-7 flex flex-col">
            <LiveMapView
              settings={settings}
              resolvedPlace={resolvedPlace}
              onResolvedPlace={setResolvedPlace}
            />
          </div>
        </div>

        {/* Compact tabbed panel combining Weather Forecast & Trail Conditions */}
        <div id="condiciones-menque" className="mt-10 lg:mt-12 scroll-mt-24">
          <div
            role="tablist"
            aria-label="Condiciones del clima y senderos en Menque"
            className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#F4ECE0] border border-[#E2DED6]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={conditionsTab === 'pronostico'}
              onClick={() => setConditionsTab('pronostico')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                conditionsTab === 'pronostico'
                  ? 'bg-[#0E3D3A] text-white shadow-sm'
                  : 'text-[#0E3D3A] hover:bg-white/70'
              }`}
            >
              <CloudSun className="w-4 h-4" />
              <span>Pronóstico 3 días</span>
              {weather && (
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    conditionsTab === 'pronostico' ? 'text-[#F0B078]' : 'text-[#C56F34]'
                  }`}
                >
                  · {Math.round(weather.tempC)}°C
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={conditionsTab === 'senderos'}
              onClick={() => setConditionsTab('senderos')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                conditionsTab === 'senderos'
                  ? 'bg-[#0E3D3A] text-white shadow-sm'
                  : 'text-[#0E3D3A] hover:bg-white/70'
              }`}
            >
              <Footprints className="w-4 h-4" />
              <span>Estado de senderos</span>
              {weather?.trailCondition && (
                <span
                  className={`text-xs font-semibold ${
                    conditionsTab === 'senderos' ? 'text-[#F0B078]' : 'text-[#C56F34]'
                  }`}
                >
                  · {weather.trailCondition.mudLabel}
                </span>
              )}
            </button>
          </div>

          <div className={conditionsTab === 'pronostico' ? 'block' : 'hidden'}>
            <WeatherForecastWidget
              locationLabel={settings.locationLabel}
              mapQuery={settings.mapQuery}
              latitude={settings.latitude}
              longitude={settings.longitude}
            />
          </div>

          <div className={conditionsTab === 'senderos' ? 'block' : 'hidden'}>
            <TrailConditionWidget
              locationLabel={settings.locationLabel}
              mapQuery={settings.mapQuery}
              latitude={settings.latitude}
              longitude={settings.longitude}
              whatsappNumber={settings.whatsappNumber}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
