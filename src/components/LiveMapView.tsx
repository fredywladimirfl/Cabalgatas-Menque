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
import {
  Car,
  Compass,
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  Minimize2,
  Navigation,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  resolveTrailStopCoords,
  TRAIL_MAP_ROUTES,
  TrailMapRoute,
  TrailScenicStop,
} from '../data/trailStops';
import { distanceMetersBetween, formatDistanceKm, formatDurationEs, LatLngPoint } from '../lib/geo';
import { buildWhatsAppHref } from '../lib/firestoreService';
import { SiteSettingsRecord, TrailStopOverride } from '../types/menque';
import { LeafletInteractiveMap } from './LeafletInteractiveMap';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export type MapLayerType = 'hybrid' | 'terrain' | 'roadmap';

export interface ResolvedPlace {
  lat: number;
  lng: number;
  title: string;
  address: string;
}

const TRAIL_PRESETS: TrailMapRoute[] = TRAIL_MAP_ROUTES;

interface UserGpsPosition {
  lat: number;
  lng: number;
  accuracy: number;
  updatedAtMs: number;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

type ComputeRoutesFn = (request: {
  origin: LatLngPoint;
  destination: LatLngPoint;
  travelMode: 'DRIVING';
  fields: string[];
}) => Promise<{
  routes?: Array<{
    distanceMeters?: number;
    durationMillis?: number;
    viewport?: unknown;
    createPolylines: () => Array<{
      setOptions: (opts: {
        strokeColor: string;
        strokeWeight: number;
        strokeOpacity: number;
        zIndex?: number;
      }) => void;
      setMap: (map: unknown | null) => void;
      getMap: () => unknown | null;
    }>;
  }>;
}>;

interface MapsSdkInstance {
  maps?: {
    Circle?: new (opts: {
      map: unknown;
      center: LatLngPoint;
      radius: number;
      fillColor: string;
      fillOpacity: number;
      strokeColor: string;
      strokeOpacity: number;
      strokeWeight: number;
      clickable: boolean;
    }) => {
      setCenter: (center: LatLngPoint) => void;
      setRadius: (radius: number) => void;
      setMap: (map: unknown | null) => void;
    };
    Polyline?: new (opts: {
      map: unknown;
      path: LatLngPoint[];
      geodesic?: boolean;
      strokeColor: string;
      strokeOpacity: number;
      strokeWeight: number;
      icons?: Array<{
        icon: { path: string; strokeOpacity: number; scale: number; strokeColor: string };
        offset: string;
        repeat: string;
      }>;
      zIndex?: number;
    }) => {
      setMap: (map: unknown | null) => void;
    };
  };
}

function getGlobalGoogle(): MapsSdkInstance | undefined {
  return (window as unknown as { google?: MapsSdkInstance }).google;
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

interface LiveMapInnerProps {
  queryText: string;
  savedLat?: number;
  savedLng?: number;
  locationLabel: string;
  meetingNotes: string;
  mapType: MapLayerType;
  userGps: UserGpsPosition | null;
  routeOrigin: LatLngPoint | null;
  activeTrail: TrailMapRoute;
  trailStopOverrides?: TrailStopOverride[];
  activeStopId: string | null;
  onSelectStop: (stopId: string | null) => void;
  onResolved: (place: ResolvedPlace | null) => void;
  onRouteSummary: (summary: RouteSummary | null) => void;
  onRouteStatus: (status: { loading: boolean; error: string | null }) => void;
  onTrailLookupState: (state: { loading: boolean; note: string | null }) => void;
  recenterSignal: number;
}

function LiveMapInner({
  queryText,
  savedLat,
  savedLng,
  locationLabel,
  meetingNotes,
  mapType,
  userGps,
  routeOrigin,
  activeTrail,
  trailStopOverrides,
  activeStopId,
  onSelectStop,
  onResolved,
  onRouteSummary,
  onRouteStatus,
  onTrailLookupState,
  recenterSignal,
}: LiveMapInnerProps) {
  const map = useMap();
  const placesLibrary = useMapsLibrary('places');
  const routesLibrary = useMapsLibrary('routes');

  const [destMarkerRef, destMarker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);
  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const [trailPin, setTrailPin] = useState<ResolvedPlace | null>(null);
  const [trailInfoOpen, setTrailInfoOpen] = useState(false);
  const [trailMarkerRef, trailMarker] = useAdvancedMarkerRef();

  const lastSearchedKeyRef = useRef<string | null>(null);
  const trailCacheRef = useRef<Record<string, ResolvedPlace | null>>({});
  const trailPolylineRef = useRef<{ setMap: (map: unknown | null) => void } | null>(null);
  const accuracyCircleRef = useRef<{
    setCenter: (center: LatLngPoint) => void;
    setRadius: (radius: number) => void;
    setMap: (map: unknown | null) => void;
  } | null>(null);
  const routePolylinesRef = useRef<
    Array<{
      setOptions: (opts: {
        strokeColor: string;
        strokeWeight: number;
        strokeOpacity: number;
        zIndex?: number;
      }) => void;
      setMap: (map: unknown | null) => void;
      getMap: () => unknown | null;
    }>
  >([]);
  const routeLastKeyRef = useRef<string | null>(null);
  const routeInFlightRef = useRef<{
    key: string;
    promise: ReturnType<ComputeRoutesFn>;
  } | null>(null);

  const onResolvedRef = useRef(onResolved);
  const onRouteSummaryRef = useRef(onRouteSummary);
  const onRouteStatusRef = useRef(onRouteStatus);
  const onTrailLookupStateRef = useRef(onTrailLookupState);
  useEffect(() => {
    onResolvedRef.current = onResolved;
    onRouteSummaryRef.current = onRouteSummary;
    onRouteStatusRef.current = onRouteStatus;
    onTrailLookupStateRef.current = onTrailLookupState;
  });

  const hasSavedCoords =
    typeof savedLat === 'number' &&
    typeof savedLng === 'number' &&
    Number.isFinite(savedLat) &&
    Number.isFinite(savedLng);

  const requestKey = hasSavedCoords
    ? `coords:${savedLat},${savedLng}:${locationLabel}`
    : `query:${queryText.trim()}`;

  // Apply satellite / terrain / roadmap layer cleanly
  useEffect(() => {
    if (!map) return;
    const rawMap = map as unknown as { setMapTypeId?: (id: string) => void };
    rawMap.setMapTypeId?.(mapType);

    const strokeColor = mapType === 'hybrid' ? '#F0B078' : '#0E3D3A';
    routePolylinesRef.current.forEach((poly, idx) => {
      if (idx === 0) {
        poly.setOptions({
          strokeColor,
          strokeWeight: 6,
          strokeOpacity: 0.95,
          zIndex: 20,
        });
      }
    });
  }, [map, mapType]);

  // Resolve primary Menque destination once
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
      onResolvedRef.current(place);
      if (lastSearchedKeyRef.current !== requestKey) {
        map.setCenter({ lat: savedLat, lng: savedLng });
        map.setZoom(14);
        lastSearchedKeyRef.current = requestKey;
      }
      return;
    }

    if (!placesLibrary || !queryText.trim()) return;
    if (lastSearchedKeyRef.current === requestKey) return;

    let cancelled = false;
    lastSearchedKeyRef.current = requestKey;

    placesLibrary.Place.searchByText({
      textQuery: queryText.trim(),
      fields: ['displayName', 'location', 'formattedAddress'],
      language: 'es',
      region: 'CL',
      maxResultCount: 1,
    })
      .then(
        (response: {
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
        }
      )
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isQuotaError(error)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setResolved(null);
        onResolvedRef.current(null);
      });

    return () => {
      cancelled = true;
    };
  }, [map, placesLibrary, hasSavedCoords, savedLat, savedLng, queryText, locationLabel, meetingNotes, requestKey]);

  // Handle trail preset selection (lazy cached Places lookup, never hardcoded fake coords)
  const activeTrailId = activeTrail.id;
  const activeTrailQuery = activeTrail.searchQuery;
  const activeTrailTitle = activeTrail.title;

  useEffect(() => {
    if (!map) return;
    if (!activeTrailQuery || activeTrailId === 'encuentro') {
      setTrailPin(null);
      setTrailInfoOpen(false);
      onTrailLookupStateRef.current({ loading: false, note: null });
      if (resolved && !routeOrigin) {
        map.panTo({ lat: resolved.lat, lng: resolved.lng });
        map.setZoom(14);
      }
      return;
    }

    if (activeTrailId in trailCacheRef.current) {
      const cached = trailCacheRef.current[activeTrailId];
      setTrailPin(cached);
      setTrailInfoOpen(Boolean(cached));
      if (cached) {
        map.panTo({ lat: cached.lat, lng: cached.lng });
        map.setZoom(14);
        onTrailLookupStateRef.current({ loading: false, note: null });
      } else {
        if (resolved) {
          map.panTo({ lat: resolved.lat, lng: resolved.lng });
          map.setZoom(13);
        }
        onTrailLookupStateRef.current({
          loading: false,
          note: 'Referencia aproximada desde el punto de inicio · el guía confirma el acceso exacto.',
        });
      }
      return;
    }

    if (!placesLibrary) return;

    let cancelled = false;
    onTrailLookupStateRef.current({ loading: true, note: null });

    placesLibrary.Place.searchByText({
      textQuery: activeTrailQuery,
      fields: ['displayName', 'location', 'formattedAddress'],
      language: 'es',
      region: 'CL',
      maxResultCount: 1,
    })
      .then(
        (response: {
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
            trailCacheRef.current[activeTrailId] = null;
            setTrailPin(null);
            setTrailInfoOpen(false);
            onTrailLookupStateRef.current({
              loading: false,
              note: 'Referencia aproximada desde el punto de inicio · el guía confirma el acceso exacto.',
            });
            return;
          }

          const lat = loc.lat();
          const lng = loc.lng();
          const pin: ResolvedPlace = {
            lat,
            lng,
            title: first.displayName || activeTrailTitle,
            address: first.formattedAddress || 'Sector rural de Menque, Chile',
          };
          trailCacheRef.current[activeTrailId] = pin;
          setTrailPin(pin);
          setTrailInfoOpen(true);
          map.panTo({ lat, lng });
          map.setZoom(14);
          onTrailLookupStateRef.current({ loading: false, note: null });
        }
      )
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isQuotaError(error)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        trailCacheRef.current[activeTrailId] = null;
        setTrailPin(null);
        setTrailInfoOpen(false);
        onTrailLookupStateRef.current({
          loading: false,
          note: 'Referencia aproximada desde el punto de inicio · el guía confirma el acceso exacto.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [map, placesLibrary, activeTrailId, activeTrailQuery, activeTrailTitle, resolved, routeOrigin]);

  // Recenter smoothly when user taps "Mi ubicación" or "Centrar"
  useEffect(() => {
    if (!map || recenterSignal === 0) return;
    if (userGps) {
      map.panTo({ lat: userGps.lat, lng: userGps.lng });
      map.setZoom(Math.max(map.getZoom() ?? 14, 15));
    } else if (resolved) {
      map.panTo({ lat: resolved.lat, lng: resolved.lng });
      map.setZoom(14);
    }
    // Only run on explicit signal bump
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterSignal, map]);

  // Render live GPS accuracy circle via ref
  const gpsLat = userGps?.lat;
  const gpsLng = userGps?.lng;
  const gpsAccuracy = userGps?.accuracy;

  useEffect(() => {
    if (!map) return;
    const CircleCtor = getGlobalGoogle()?.maps?.Circle;
    if (gpsLat === undefined || gpsLng === undefined || gpsAccuracy === undefined || !CircleCtor) {
      accuracyCircleRef.current?.setMap(null);
      accuracyCircleRef.current = null;
      return;
    }

    const radius = Math.min(Math.max(gpsAccuracy, 8), 800);
    if (!accuracyCircleRef.current) {
      accuracyCircleRef.current = new CircleCtor({
        map,
        center: { lat: gpsLat, lng: gpsLng },
        radius,
        fillColor: '#2563EB',
        fillOpacity: 0.16,
        strokeColor: '#2563EB',
        strokeOpacity: 0.45,
        strokeWeight: 1.5,
        clickable: false,
      });
    } else {
      accuracyCircleRef.current.setCenter({ lat: gpsLat, lng: gpsLng });
      accuracyCircleRef.current.setRadius(radius);
      accuracyCircleRef.current.setMap(map);
    }
  }, [map, gpsLat, gpsLng, gpsAccuracy]);

  // Draw dashed referential scenic trail polyline anchored to base coords
  const baseLatForTrail = resolved?.lat ?? savedLat ?? -36.556722;
  const baseLngForTrail = resolved?.lng ?? savedLng ?? -72.864361;

  useEffect(() => {
    if (!map) return;
    trailPolylineRef.current?.setMap(null);
    trailPolylineRef.current = null;

    if (activeTrail.stops.length <= 1) return;
    const PolylineCtor = getGlobalGoogle()?.maps?.Polyline;
    if (!PolylineCtor) return;

    const path = activeTrail.stops.map((s) =>
      resolveTrailStopCoords(s, baseLatForTrail, baseLngForTrail, trailStopOverrides)
    );
    trailPolylineRef.current = new PolylineCtor({
      map,
      path,
      geodesic: true,
      strokeColor: activeTrail.color,
      strokeOpacity: 0,
      strokeWeight: 4,
      zIndex: 12,
      icons: [
        {
          icon: {
            path: 'M 0,-1 0,1',
            strokeOpacity: 0.95,
            scale: 3.2,
            strokeColor: activeTrail.color,
          },
          offset: '0',
          repeat: '16px',
        },
      ],
    });

    return () => {
      trailPolylineRef.current?.setMap(null);
      trailPolylineRef.current = null;
    };
  }, [map, activeTrail, baseLatForTrail, baseLngForTrail, trailStopOverrides]);

  // Pan cleanly when user clicks a scenic stop pill
  useEffect(() => {
    if (!map || !activeStopId) return;
    const stop = activeTrail.stops.find((s) => s.id === activeStopId);
    if (!stop) return;
    const pt = resolveTrailStopCoords(stop, baseLatForTrail, baseLngForTrail, trailStopOverrides);
    map.panTo(pt);
    if (stop.kind === 'inicio') setInfoOpen(true);
  }, [map, activeStopId, activeTrail, baseLatForTrail, baseLngForTrail, trailStopOverrides]);

  // Cleanup circle & polylines on unmount
  useEffect(() => {
    return () => {
      accuracyCircleRef.current?.setMap(null);
      accuracyCircleRef.current = null;
      trailPolylineRef.current?.setMap(null);
      trailPolylineRef.current = null;
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
    };
  }, []);

  // Compute live driving route from GPS origin -> Menque destination using modern Routes API
  const originLat = routeOrigin?.lat;
  const originLng = routeOrigin?.lng;
  const destLat = resolved?.lat;
  const destLng = resolved?.lng;

  useEffect(() => {
    if (
      originLat === undefined ||
      originLng === undefined ||
      destLat === undefined ||
      destLng === undefined
    ) {
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
      routeLastKeyRef.current = null;
      routeInFlightRef.current = null;
      onRouteSummaryRef.current(null);
      onRouteStatusRef.current({ loading: false, error: null });
      return;
    }

    if (!map || !routesLibrary) return;

    const computeRoutes = (routesLibrary as unknown as { Route?: { computeRoutes?: ComputeRoutesFn } })
      .Route?.computeRoutes;
    if (typeof computeRoutes !== 'function') {
      onRouteStatusRef.current({
        loading: false,
        error: 'El cálculo de ruta en mapa no está disponible en este momento.',
      });
      return;
    }

    const key = `${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}:DRIVING`;
    if (routeLastKeyRef.current === key) {
      routePolylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ReturnType<ComputeRoutesFn>;

    if (routeInFlightRef.current?.key === key) {
      activePromise = routeInFlightRef.current.promise;
    } else {
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
      activePromise = computeRoutes({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      routeInFlightRef.current = { key, promise: activePromise };
    }

    onRouteStatusRef.current({ loading: true, error: null });

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (routeInFlightRef.current?.key === key) {
          routeInFlightRef.current = null;
        }
        routeLastKeyRef.current = key;

        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          onRouteSummaryRef.current(null);
          onRouteStatusRef.current({
            loading: false,
            error: 'No encontramos una ruta en auto desde tu ubicación actual.',
          });
          return;
        }

        const polylines = primaryRoute.createPolylines();
        const strokeColor = mapType === 'hybrid' ? '#F0B078' : '#0E3D3A';
        polylines.forEach((polyline, idx) => {
          polyline.setOptions({
            strokeColor: idx === 0 ? strokeColor : '#FFFFFF',
            strokeWeight: idx === 0 ? 6 : 8,
            strokeOpacity: idx === 0 ? 0.96 : 0.7,
            zIndex: idx === 0 ? 20 : 15,
          });
          polyline.setMap(map);
        });
        routePolylinesRef.current = polylines;

        if (primaryRoute.viewport) {
          (map as unknown as { fitBounds?: (b: unknown, padding?: number) => void }).fitBounds?.(
            primaryRoute.viewport,
            64
          );
        }

        onRouteSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
        onRouteStatusRef.current({ loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (routeInFlightRef.current?.key === key) {
          routeInFlightRef.current = null;
        }
        routeLastKeyRef.current = key;
        if (isQuotaError(error)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteSummaryRef.current(null);
        onRouteStatusRef.current({
          loading: false,
          error: 'No pudimos calcular la ruta aquí. Usa el botón de navegación externa.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLibrary, originLat, originLng, destLat, destLng, mapType]);

  return (
    <>
      {resolved && (
        <AdvancedMarker
          ref={destMarkerRef}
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

      {resolved && destMarker && infoOpen && (
        <InfoWindow
          anchor={destMarker}
          maxWidth={250}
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

      {trailPin && (
        <AdvancedMarker
          ref={trailMarkerRef}
          position={{ lat: trailPin.lat, lng: trailPin.lng }}
          title={trailPin.title}
          onClick={() => setTrailInfoOpen(true)}
        >
          <Pin
            background="#C56F34"
            borderColor="#8C491D"
            glyphColor="#FFF8EE"
            scale={1.05}
          />
        </AdvancedMarker>
      )}

      {trailPin && trailMarker && trailInfoOpen && (
        <InfoWindow
          anchor={trailMarker}
          maxWidth={240}
          onCloseClick={() => setTrailInfoOpen(false)}
        >
          <div className="p-1 text-[#1A2220]">
            <p className="font-semibold text-sm text-[#C56F34] mb-0.5">
              {trailPin.title}
            </p>
            <p className="text-xs text-[#55635E] leading-relaxed">
              {trailPin.address}
            </p>
          </div>
        </InfoWindow>
      )}

      {/* Numbered scenic stop markers for active referential trail */}
      {activeTrail.stops.length > 1 &&
        activeTrail.stops
          .filter((s: TrailScenicStop) => s.kind !== 'inicio')
          .map((stop: TrailScenicStop) => {
            const pt = resolveTrailStopCoords(stop, baseLatForTrail, baseLngForTrail, trailStopOverrides);
            const isSelected = activeStopId === stop.id;
            return (
              <AdvancedMarker
                key={stop.id}
                position={pt}
                title={`${stop.order}. ${stop.label}`}
                zIndex={isSelected ? 45 : 30}
                onClick={() => onSelectStop(stop.id)}
              >
                <div
                  className="flex items-center justify-center rounded-full font-bold shadow-md transition-transform"
                  style={{
                    width: isSelected ? 30 : 24,
                    height: isSelected ? 30 : 24,
                    fontSize: isSelected ? 12 : 11,
                    backgroundColor: isSelected ? '#FAF9F6' : activeTrail.color,
                    border: `2.5px solid ${isSelected ? activeTrail.color : '#FAF9F6'}`,
                    color: isSelected ? activeTrail.color : '#FFFFFF',
                  }}
                >
                  {stop.order}
                </div>
              </AdvancedMarker>
            );
          })}

      {userGps && (
        <AdvancedMarker
          position={{ lat: userGps.lat, lng: userGps.lng }}
          title="Tu ubicación actual"
          zIndex={40}
        >
          <div
            className="w-4 h-4 rounded-full bg-[#2563EB] border-[3px] border-white shadow-md"
            aria-label="Tu ubicación GPS en vivo"
          />
        </AdvancedMarker>
      )}
    </>
  );
}

interface LiveMapViewProps {
  settings: SiteSettingsRecord;
  resolvedPlace: ResolvedPlace | null;
  onResolvedPlace: (place: ResolvedPlace | null) => void;
}

const LAYER_OPTIONS: Array<{ id: MapLayerType; label: string }> = [
  { id: 'hybrid', label: 'Satélite' },
  { id: 'terrain', label: 'Relieve' },
  { id: 'roadmap', label: 'Mapa' },
];

export function LiveMapView({
  settings,
  resolvedPlace,
  onResolvedPlace,
}: LiveMapViewProps) {
  const [mapType, setMapType] = useState<MapLayerType>('hybrid');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTrailId, setActiveTrailId] = useState<string>('encuentro');
  const [activeStopId, setActiveStopId] = useState<string | null>(null);

  const [gpsActive, setGpsActive] = useState(false);
  const [gpsConnecting, setGpsConnecting] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [userGps, setUserGps] = useState<UserGpsPosition | null>(null);
  const [routeOrigin, setRouteOrigin] = useState<LatLngPoint | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeStatus, setRouteStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });
  const [trailLookup, setTrailLookup] = useState<{ loading: boolean; note: string | null }>({
    loading: false,
    note: null,
  });
  const [recenterSignal, setRecenterSignal] = useState(0);

  const watchIdRef = useRef<number | null>(null);
  const lastRouteOriginRef = useRef<LatLngPoint | null>(null);

  const activeTrail = useMemo(
    () => TRAIL_PRESETS.find((t) => t.id === activeTrailId) ?? TRAIL_PRESETS[0],
    [activeTrailId]
  );
  const selectedStop = activeTrail.stops.find((s) => s.id === activeStopId) ?? null;

  const stopGpsTracking = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsActive(false);
    setGpsConnecting(false);
    setUserGps(null);
    setRouteOrigin(null);
    lastRouteOriginRef.current = null;
    setRouteSummary(null);
    setRouteStatus({ loading: false, error: null });
    setGpsError(null);
  }, []);

  const startGpsTracking = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsError('Tu navegador no permite usar el GPS en vivo.');
      return;
    }

    setGpsError(null);
    setGpsConnecting(true);

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const next: UserGpsPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          updatedAtMs: Date.now(),
        };
        setUserGps(next);
        setGpsActive(true);
        setGpsConnecting(false);
        setGpsError(null);

        // Only update routeOrigin if moved > 150m to stay friendly to Maps quota
        const prev = lastRouteOriginRef.current;
        if (!prev || distanceMetersBetween(prev, next) > 150) {
          const point = { lat: next.lat, lng: next.lng };
          lastRouteOriginRef.current = point;
          setRouteOrigin(point);
        }
      },
      (err) => {
        setGpsConnecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Permite el acceso a tu ubicación para ver tu posición y ruta en vivo.');
          stopGpsTracking();
        } else if (err.code === err.TIMEOUT) {
          setGpsError('No se pudo obtener la señal GPS a tiempo. Intenta nuevamente.');
        } else {
          setGpsError('No fue posible obtener tu ubicación actual.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );

    watchIdRef.current = watchId;
  }, [stopGpsTracking]);

  // Cleanup geolocation watcher on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Body scroll lock & Escape key in fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const fallbackLat =
    typeof settings.latitude === 'number' && Number.isFinite(settings.latitude)
      ? settings.latitude
      : -36.556722;
  const fallbackLng =
    typeof settings.longitude === 'number' && Number.isFinite(settings.longitude)
      ? settings.longitude
      : -72.864361;

  const externalDirectionsHref = (() => {
    const dest = resolvedPlace
      ? `${resolvedPlace.lat},${resolvedPlace.lng}`
      : `${fallbackLat},${fallbackLng}`;
    if (userGps) {
      return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
        `${userGps.lat},${userGps.lng}`
      )}&destination=${encodeURIComponent(dest)}&travelmode=driving`;
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
      dest
    )}&travelmode=driving`;
  })();

  const trailWhatsAppHref = buildWhatsAppHref(
    settings.whatsappNumber,
    `Hola, estoy viendo el mapa de Cabalgatas Menque y me interesa la ruta "${activeTrail.title}".`
  );

  const initialCenter = { lat: fallbackLat, lng: fallbackLng };

  const mapSurfaceClass = isFullscreen
    ? 'fixed inset-0 z-50 h-screen w-screen bg-[#092B29] flex flex-col'
    : 'relative w-full h-[460px] sm:h-[500px] lg:h-full lg:min-h-[540px] rounded-2xl overflow-hidden border border-[#E2DED6] bg-[#EFE6D8]';

  if (!MAPS_API_KEY) {
    return (
      <LeafletInteractiveMap
        settings={settings}
        lat={fallbackLat}
        lng={fallbackLng}
        trails={TRAIL_PRESETS}
      />
    );
  }

  return (
    <div className={mapSurfaceClass}>
      {/* Interactive Google Map Canvas */}
      <div className="relative flex-1 w-full h-full">
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['marker', 'places', 'routes']}
          language="es"
          region="CL"
        >
          <GoogleMap
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={initialCenter}
            defaultZoom={13}
            gestureHandling={isFullscreen ? 'greedy' : 'cooperative'}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={false}
            className="w-full h-full"
          >
            <LiveMapInner
              queryText={settings.mapQuery || settings.locationLabel}
              savedLat={settings.latitude}
              savedLng={settings.longitude}
              locationLabel={settings.locationLabel}
              meetingNotes={settings.meetingNotes}
              mapType={mapType}
              userGps={userGps}
              routeOrigin={routeOrigin}
              activeTrail={activeTrail}
              trailStopOverrides={settings.trailStopOverrides}
              activeStopId={activeStopId}
              onSelectStop={setActiveStopId}
              onResolved={onResolvedPlace}
              onRouteSummary={setRouteSummary}
              onRouteStatus={setRouteStatus}
              onTrailLookupState={setTrailLookup}
              recenterSignal={recenterSignal}
            />
          </GoogleMap>
        </APIProvider>

        {/* Top overlay bar: Layer switcher + GPS + Fullscreen toggle */}
        <div className="absolute top-3 inset-x-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          {/* Layer selector */}
          <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-xl bg-white/95 backdrop-blur-sm border border-[#E2DED6] shadow-md">
            <Layers className="w-3.5 h-3.5 text-[#55635E] ml-2 mr-1 hidden sm:block" />
            {LAYER_OPTIONS.map((layer) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => setMapType(layer.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  mapType === layer.id
                    ? 'bg-[#0E3D3A] text-white'
                    : 'text-[#1A2220] hover:bg-[#F4ECE0]'
                }`}
              >
                {layer.label}
              </button>
            ))}
          </div>

          {/* Right controls: GPS + Recenter + Expand/Close */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {gpsActive ? (
              <>
                <button
                  type="button"
                  onClick={() => setRecenterSignal((s) => s + 1)}
                  title="Centrar en mi ubicación GPS"
                  aria-label="Centrar en mi ubicación GPS"
                  className="inline-flex items-center justify-center p-2 rounded-xl bg-white/95 backdrop-blur-sm border border-[#E2DED6] text-[#2563EB] shadow-md hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={stopGpsTracking}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-semibold shadow-md hover:bg-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>GPS activo</span>
                  <X className="w-3.5 h-3.5 opacity-85" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={startGpsTracking}
                disabled={gpsConnecting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 backdrop-blur-sm border border-[#E2DED6] text-[#0E3D3A] text-xs font-semibold shadow-md hover:bg-[#F4ECE0] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-70"
              >
                {gpsConnecting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Compass className="w-3.5 h-3.5 text-[#C56F34]" />
                )}
                <span>{gpsConnecting ? 'Ubicando...' : 'Mi ubicación GPS'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ampliar mapa a pantalla completa'}
              title={isFullscreen ? 'Salir de pantalla completa' : 'Ampliar mapa'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 backdrop-blur-sm border border-[#E2DED6] text-[#0E3D3A] text-xs font-semibold shadow-md hover:bg-[#F4ECE0] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Minimizar</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ampliar</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Bottom HUD overlay: Route ETA / GPS alerts + Trail selector chips */}
        <div className="absolute bottom-3 inset-x-3 z-20 flex flex-col gap-2 pointer-events-none">
          {/* Active route summary or GPS feedback */}
          {(routeSummary || routeStatus.loading || routeStatus.error || gpsError) && (
            <div className="pointer-events-auto self-start max-w-md rounded-xl bg-[#092B29]/92 backdrop-blur-sm text-[#FAF3E8] border border-[#FFF8EE]/15 shadow-lg px-3.5 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
              {routeStatus.loading && (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F0B078]" />
                  <span>Calculando ruta en auto hacia Menque...</span>
                </span>
              )}

              {!routeStatus.loading && routeSummary && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#F0B078] tabular-nums">
                    <Car className="w-4 h-4" />
                    <span>{formatDurationEs(routeSummary.durationMillis)}</span>
                  </span>
                  <span className="text-[#D7E1DD] tabular-nums">
                    {formatDistanceKm(routeSummary.distanceMeters)}
                  </span>
                  {userGps && (
                    <span className="text-[#D7E1DD]/80 tabular-nums hidden sm:inline">
                      · GPS ±{Math.round(userGps.accuracy)} m
                    </span>
                  )}
                  <a
                    href={externalDirectionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-2 hover:text-[#F0B078]"
                  >
                    <span>Navegar</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}

              {!routeStatus.loading && !routeSummary && (routeStatus.error || gpsError) && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[#FDE8D4]">{gpsError || routeStatus.error}</span>
                  <a
                    href={externalDirectionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#F0B078] underline"
                  >
                    <span>Abrir Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Compact trail view card + chips */}
          <div className="pointer-events-auto rounded-2xl bg-white/95 backdrop-blur-sm border border-[#E2DED6] shadow-lg p-2.5 sm:p-3 space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {TRAIL_PRESETS.map((trail) => (
                <button
                  key={trail.id}
                  type="button"
                  onClick={() => {
                    setActiveTrailId(trail.id);
                    setActiveStopId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTrailId === trail.id
                      ? 'bg-[#C56F34] text-white'
                      : 'bg-[#FAF9F6] text-[#0E3D3A] border border-[#E2DED6] hover:bg-[#F4ECE0]'
                  }`}
                >
                  {trail.shortLabel}
                </button>
              ))}
            </div>

            {activeTrail.stops.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {activeTrail.stops.map((stop) => {
                  const isSelected = activeStopId === stop.id;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => setActiveStopId(stop.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#0E3D3A] text-white border-[#0E3D3A]'
                          : 'bg-[#FAF9F6] text-[#1A2220] border-[#E2DED6] hover:bg-[#F4ECE0]'
                      }`}
                    >
                      <span
                        className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full text-[9px] font-bold text-white"
                        style={{ backgroundColor: isSelected ? '#C56F34' : activeTrail.color }}
                      >
                        {stop.order}
                      </span>
                      <span>{stop.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E2DED6]/80">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <p className="text-xs sm:text-sm font-semibold text-[#0E3D3A] truncate">
                    {selectedStop ? `${selectedStop.order}. ${selectedStop.label}` : activeTrail.title}
                  </p>
                  <span className="text-[11px] font-medium text-[#C56F34] tabular-nums">
                    {activeTrail.duration} · {activeTrail.priceLabel}
                  </span>
                </div>
                <p className="text-[11px] text-[#55635E] leading-snug mt-0.5 line-clamp-2">
                  {selectedStop
                    ? `${selectedStop.description} (parada referencial)`
                    : trailLookup.loading
                      ? 'Buscando referencia del sendero en el mapa...'
                      : trailLookup.note || `${activeTrail.note} (Trazado referencial)`}
                </p>
              </div>

              {trailWhatsAppHref && (
                <a
                  href={trailWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#176B45] text-white text-xs font-semibold hover:bg-[#115235] transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Consultar</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
