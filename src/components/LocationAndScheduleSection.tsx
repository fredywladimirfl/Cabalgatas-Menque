import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, MapPin, MessageCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_ROUTES } from '../data/defaultCatalog';
import { buildWhatsAppHref } from '../lib/firestoreService';
import {
  ActivityRecord,
  SiteSettingsRecord,
} from '../types/menque';
import { WeatherBadge } from './WeatherBadge';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

interface ResolvedPlace {
  lat: number;
  lng: number;
  title: string;
  address: string;
}

interface LocationMapInnerProps {
  queryText: string;
  savedLat?: number;
  savedLng?: number;
  locationLabel: string;
  meetingNotes: string;
  onResolved: (place: ResolvedPlace | null) => void;
}

function isQuotaError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('QuotaExceededError')
  );
}

function LocationMapInner({
  queryText,
  savedLat,
  savedLng,
  locationLabel,
  meetingNotes,
  onResolved,
}: LocationMapInnerProps) {
  const map = useMap();
  const placesLibrary = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);
  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const lastSearchedKeyRef = useRef<string | null>(null);
  const onResolvedRef = useRef(onResolved);
  onResolvedRef.current = onResolved;

  const hasSavedCoords =
    typeof savedLat === 'number' &&
    typeof savedLng === 'number' &&
    Number.isFinite(savedLat) &&
    Number.isFinite(savedLng);

  const requestKey = hasSavedCoords
    ? `coords:${savedLat},${savedLng}:${locationLabel}`
    : `query:${queryText.trim()}`;

  useEffect(() => {
    if (!map) return;

    if (hasSavedCoords) {
      const place: ResolvedPlace = {
        lat: savedLat,
        lng: savedLng,
        title: `Cabalgatas Menque — ${locationLabel}`,
        address: meetingNotes || locationLabel,
      };
      setResolved(place);
      setLookupError(null);
      onResolvedRef.current(place);
      map.setCenter({ lat: savedLat, lng: savedLng });
      map.setZoom(14);
      lastSearchedKeyRef.current = requestKey;
      return;
    }

    if (!placesLibrary || !queryText.trim()) return;
    if (lastSearchedKeyRef.current === requestKey) return;

    let cancelled = false;
    lastSearchedKeyRef.current = requestKey;
    setLookupError(null);

    placesLibrary.Place.searchByText({
      textQuery: queryText.trim(),
      fields: ['displayName', 'location', 'formattedAddress'],
      language: 'es',
      region: 'CL',
      maxResultCount: 1,
    })
      .then((response: {
        places?: Array<{
          displayName?: string | null;
          formattedAddress?: string | null;
          location?: { lat: () => number; lng: () => number } | null;
        }>;
      }) => {
        if (cancelled) return;
        const first = response.places?.[0];
        const loc = first?.location;
        if (!first || !loc) {
          setResolved(null);
          onResolvedRef.current(null);
          setLookupError('No se encontró una ubicación exacta para esta búsqueda.');
          return;
        }
        const lat = loc.lat();
        const lng = loc.lng();
        const place: ResolvedPlace = {
          lat,
          lng,
          title: first.displayName || locationLabel,
          address: first.formattedAddress || meetingNotes || locationLabel,
        };
        setResolved(place);
        onResolvedRef.current(place);
        map.setCenter({ lat, lng });
        map.setZoom(13);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isQuotaError(error)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setResolved(null);
        onResolvedRef.current(null);
        setLookupError('No fue posible cargar la ubicación desde Google Maps en este momento.');
      });

    return () => {
      cancelled = true;
    };
  }, [map, placesLibrary, hasSavedCoords, savedLat, savedLng, queryText, locationLabel, meetingNotes, requestKey]);

  return (
    <>
      {resolved && (
        <AdvancedMarker
          ref={markerRef}
          position={{ lat: resolved.lat, lng: resolved.lng }}
          title={resolved.title}
          onClick={() => setInfoOpen(true)}
        >
          <Pin
            background="#0E3D3A"
            borderColor="#092B29"
            glyphColor="#F4ECE0"
            scale={1.15}
          />
        </AdvancedMarker>
      )}

      {resolved && marker && infoOpen && (
        <InfoWindow
          anchor={marker}
          maxWidth={240}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#1A2220]">
            <p className="font-semibold text-sm text-[#0E3D3A] mb-1">
              {resolved.title}
            </p>
            <p className="text-xs text-[#55635E] leading-relaxed">
              {resolved.address}
            </p>
          </div>
        </InfoWindow>
      )}

      {lookupError && (
        <div className="sr-only" role="status">
          {lookupError}
        </div>
      )}
    </>
  );
}

interface LocationAndScheduleSectionProps {
  activities: ActivityRecord[];
  settings: SiteSettingsRecord;
}

export function LocationAndScheduleSection({
  activities,
  settings,
}: LocationAndScheduleSectionProps) {
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    settings.whatsappMessage || 'Hola, quiero consultar por horarios y ubicación en Cabalgatas Menque.'
  );

  const mapsExternalHref = resolvedPlace
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${resolvedPlace.lat},${resolvedPlace.lng}`
      )}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        settings.mapQuery || settings.locationLabel
      )}`;

  const initialCenter =
    typeof settings.latitude === 'number' && typeof settings.longitude === 'number'
      ? { lat: settings.latitude, lng: settings.longitude }
      : { lat: -36.6, lng: -72.9 };

  return (
    <section id="ubicacion" className="py-16 lg:py-24 bg-white border-b border-[#E2DED6]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#C56F34] mb-2">
            Horarios, valores y ubicación
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
            style={{ textWrap: 'balance' }}
          >
            Cómo llegar y planificar tu visita
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left column: Schedule & Pricing table */}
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
                  {DEFAULT_ROUTES.map((route) => (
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

          {/* Right column: Interactive Google Map */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="w-full h-[360px] sm:h-[420px] lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E2DED6] bg-[#EFE6D8] relative">
              {MAPS_API_KEY ? (
                <APIProvider
                  apiKey={MAPS_API_KEY}
                  libraries={['marker', 'places']}
                  language="es"
                  region="CL"
                >
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    defaultCenter={initialCenter}
                    defaultZoom={11}
                    gestureHandling="cooperative"
                    streetViewControl={false}
                    mapTypeControl={false}
                    className="w-full h-full"
                  >
                    <LocationMapInner
                      queryText={settings.mapQuery || settings.locationLabel}
                      savedLat={settings.latitude}
                      savedLng={settings.longitude}
                      locationLabel={settings.locationLabel}
                      meetingNotes={settings.meetingNotes}
                      onResolved={setResolvedPlace}
                    />
                  </GoogleMap>
                </APIProvider>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <MapPin className="w-8 h-8 text-[#0E3D3A] mb-3" strokeWidth={1.6} />
                  <p className="font-display text-xl font-semibold text-[#0E3D3A] mb-2">
                    {settings.locationLabel}
                  </p>
                  <p className="text-sm text-[#55635E] max-w-sm mb-5 leading-relaxed">
                    {settings.meetingNotes}
                  </p>
                  <a
                    href={mapsExternalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors"
                  >
                    <span>Ver en Google Maps</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
