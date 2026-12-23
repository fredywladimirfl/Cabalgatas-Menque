import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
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
  hasCustomTrailStopCoords,
  resolveTrailStopCoords,
  TRAIL_MAP_ROUTES,
  TrailMapRoute,
} from '../data/trailStops';
import { buildWhatsAppHref } from '../lib/firestoreService';
import { SiteSettingsRecord } from '../types/menque';

export type LeafletLayerMode = 'satelite' | 'relieve' | 'mapa';

export interface LeafletTrailPreset {
  id: string;
  shortLabel: string;
  title: string;
  duration: string;
  priceLabel: string;
  note: string;
}

interface LeafletInteractiveMapProps {
  settings: SiteSettingsRecord;
  lat: number;
  lng: number;
  trails: LeafletTrailPreset[];
}

interface GpsFix {
  lat: number;
  lng: number;
  accuracy: number;
}

const LAYER_LABELS: Array<{ id: LeafletLayerMode; label: string }> = [
  { id: 'satelite', label: 'Satélite' },
  { id: 'relieve', label: 'Relieve' },
  { id: 'mapa', label: 'Mapa' },
];

function createMenquePinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'menque-leaflet-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#0E3D3A;border:3px solid #FAF9F6;box-shadow:0 6px 18px rgba(9,43,41,0.45);color:#F0B078;">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36],
  });
}

function createStopIcon(order: number, color: string, selected: boolean): L.DivIcon {
  const size = selected ? 30 : 24;
  return L.divIcon({
    className: 'menque-leaflet-stop',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${selected ? '#FAF9F6' : color};border:2.5px solid ${selected ? color : '#FAF9F6'};color:${selected ? color : '#FFFFFF'};font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:${selected ? 12 : 11}px;box-shadow:0 4px 12px rgba(9,43,41,0.4);transition:transform .15s ease;">${order}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createUserGpsIcon(): L.DivIcon {
  return L.divIcon({
    className: 'menque-leaflet-gps',
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 2px 10px rgba(37,99,235,0.65);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function LeafletInteractiveMap({
  settings,
  lat,
  lng,
  trails,
}: LeafletInteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const trailLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const stopMarkersRef = useRef<Record<string, L.Marker>>({});
  const menqueMarkerRef = useRef<L.Marker | null>(null);
  const gpsMarkerRef = useRef<L.Marker | null>(null);
  const gpsCircleRef = useRef<L.Circle | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [layerMode, setLayerMode] = useState<LeafletLayerMode>('satelite');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTrailId, setActiveTrailId] = useState<string>(trails[0]?.id ?? 'encuentro');
  const [activeStopId, setActiveStopId] = useState<string | null>(null);

  const [gpsActive, setGpsActive] = useState(false);
  const [gpsConnecting, setGpsConnecting] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [userGps, setUserGps] = useState<GpsFix | null>(null);

  const activeTrail = trails.find((t) => t.id === activeTrailId) ?? trails[0];
  const activeRouteData: TrailMapRoute = useMemo(
    () =>
      TRAIL_MAP_ROUTES.find((r) => r.id === activeTrailId) ?? TRAIL_MAP_ROUTES[0],
    [activeTrailId]
  );

  const applyBaseLayer = useCallback((map: L.Map, mode: LeafletLayerMode) => {
    if (baseLayerGroupRef.current) {
      baseLayerGroupRef.current.remove();
      baseLayerGroupRef.current = null;
    }

    const group = L.layerGroup();

    if (mode === 'satelite') {
      // Esri World Imagery + roads + town/place labels (hybrid satellite experience)
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          attribution: 'Imágenes &copy; Esri',
        }
      ).addTo(group);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          opacity: 0.9,
        }
      ).addTo(group);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
        }
      ).addTo(group);
    } else if (mode === 'relieve') {
      L.tileLayer(
        'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
        {
          maxZoom: 18,
          subdomains: ['a', 'b', 'c'],
          attribution: '&copy; OpenStreetMap · CyclOSM',
        }
      ).addTo(group);
    } else {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(group);
    }

    group.addTo(map);
    baseLayerGroupRef.current = group;
  }, []);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: false,
      scrollWheelZoom: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    applyBaseLayer(map, 'satelite');

    const marker = L.marker([lat, lng], {
      icon: createMenquePinIcon(),
      title: `Cabalgatas Menque — ${settings.locationLabel}`,
    }).addTo(map);

    marker.bindPopup(
      `<div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:170px;">
        <p style="margin:0 0 3px;font-weight:700;font-size:13px;color:#0E3D3A;">Cabalgatas Menque</p>
        <p style="margin:0;font-size:12px;color:#55635E;line-height:1.4;">${settings.locationLabel || 'Menque, Tomé, Región del Biobío, Chile'}</p>
      </div>`
    );

    mapRef.current = map;
    menqueMarkerRef.current = marker;

    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      map.remove();
      mapRef.current = null;
      baseLayerGroupRef.current = null;
      trailLayerGroupRef.current = null;
      stopMarkersRef.current = {};
      menqueMarkerRef.current = null;
      gpsMarkerRef.current = null;
      gpsCircleRef.current = null;
    };
  }, [applyBaseLayer, lat, lng, settings.locationLabel]);

  // Keep pin updated if owner changes coordinates
  useEffect(() => {
    const map = mapRef.current;
    const marker = menqueMarkerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    map.setView([lat, lng], map.getZoom(), { animate: false });
  }, [lat, lng]);

  // Switch between Satélite / Relieve / Mapa dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    applyBaseLayer(map, layerMode);
  }, [layerMode, applyBaseLayer]);

  // Draw dashed referential trail polyline and numbered scenic stop markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (trailLayerGroupRef.current) {
      trailLayerGroupRef.current.remove();
      trailLayerGroupRef.current = null;
    }
    stopMarkersRef.current = {};

    const group = L.layerGroup();
    const stops = activeRouteData.stops;

    const overrides = settings.trailStopOverrides;

    if (stops.length > 1) {
      const coords: L.LatLngExpression[] = stops.map((stop) => {
        const pt = resolveTrailStopCoords(stop, lat, lng, overrides);
        return [pt.lat, pt.lng];
      });

      // Soft halo beneath dashed polyline for crisp contrast on satellite tiles
      L.polyline(coords, {
        color: '#FFFFFF',
        weight: 6,
        opacity: 0.55,
        dashArray: '8 8',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      L.polyline(coords, {
        color: activeRouteData.color,
        weight: 3.5,
        opacity: 0.95,
        dashArray: '8 8',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      stops.forEach((stop) => {
        if (stop.kind === 'inicio') return;
        const pt = resolveTrailStopCoords(stop, lat, lng, overrides);
        const marker = L.marker([pt.lat, pt.lng], {
          icon: createStopIcon(stop.order, activeRouteData.color, activeStopId === stop.id),
          title: `${stop.order}. ${stop.label}`,
          zIndexOffset: activeStopId === stop.id ? 400 : 250,
        });
        marker.bindPopup(
          `<div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:170px;">
            <p style="margin:0 0 2px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${activeRouteData.color};">Parada ${stop.order} · ${pt.isExact ? 'GPS exacto' : 'referencial'}</p>
            <p style="margin:0 0 3px;font-weight:700;font-size:13px;color:#0E3D3A;">${stop.label}</p>
            <p style="margin:0;font-size:12px;color:#55635E;line-height:1.4;">${stop.description}</p>
          </div>`
        );
        marker.on('click', () => setActiveStopId(stop.id));
        marker.addTo(group);
        stopMarkersRef.current[stop.id] = marker;
      });
    }

    group.addTo(map);
    trailLayerGroupRef.current = group;
  }, [activeRouteData, activeStopId, lat, lng, settings.trailStopOverrides]);

  // Fit map view smoothly when user switches trail
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const stops = activeRouteData.stops;
    if (stops.length > 1) {
      const bounds = L.latLngBounds(
        stops.map((stop) => {
          const pt = resolveTrailStopCoords(stop, lat, lng, settings.trailStopOverrides);
          return [pt.lat, pt.lng] as [number, number];
        })
      );
      map.fitBounds(bounds, { padding: [54, 54], maxZoom: 15, animate: true });
    } else if (!userGps) {
      map.setView([lat, lng], 14, { animate: true });
    }
    setActiveStopId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTrailId]);

  const handleFocusStop = (stopId: string) => {
    const map = mapRef.current;
    const stop = activeRouteData.stops.find((s) => s.id === stopId);
    if (!map || !stop) return;
    setActiveStopId(stopId);
    const pt = resolveTrailStopCoords(stop, lat, lng, settings.trailStopOverrides);
    map.panTo([pt.lat, pt.lng], { animate: true });
    if (stop.kind === 'inicio') {
      menqueMarkerRef.current?.openPopup();
    } else {
      window.setTimeout(() => {
        stopMarkersRef.current[stopId]?.openPopup();
      }, 60);
    }
  };

  // Sync fullscreen body scroll lock, Escape key, scrollWheelZoom & Leaflet resize
  useEffect(() => {
    const map = mapRef.current;
    if (map) {
      if (isFullscreen) {
        map.scrollWheelZoom.enable();
      } else {
        map.scrollWheelZoom.disable();
      }
      const timer = window.setTimeout(() => map.invalidateSize(), 120);
      if (!isFullscreen) {
        return () => window.clearTimeout(timer);
      }

      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setIsFullscreen(false);
      };
      document.addEventListener('keydown', onKeyDown);

      return () => {
        window.clearTimeout(timer);
        document.body.style.overflow = prevOverflow;
        document.removeEventListener('keydown', onKeyDown);
      };
    }
    return undefined;
  }, [isFullscreen]);

  // Render / update live GPS marker and accuracy circle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userGps) {
      gpsMarkerRef.current?.remove();
      gpsMarkerRef.current = null;
      gpsCircleRef.current?.remove();
      gpsCircleRef.current = null;
      return;
    }

    const pos: L.LatLngExpression = [userGps.lat, userGps.lng];
    const radius = Math.min(Math.max(userGps.accuracy, 8), 800);

    if (!gpsMarkerRef.current) {
      gpsMarkerRef.current = L.marker(pos, {
        icon: createUserGpsIcon(),
        title: 'Tu ubicación GPS en vivo',
        zIndexOffset: 500,
      }).addTo(map);
    } else {
      gpsMarkerRef.current.setLatLng(pos);
    }

    if (!gpsCircleRef.current) {
      gpsCircleRef.current = L.circle(pos, {
        radius,
        color: '#2563EB',
        weight: 1.5,
        opacity: 0.55,
        fillColor: '#2563EB',
        fillOpacity: 0.16,
      }).addTo(map);
    } else {
      gpsCircleRef.current.setLatLng(pos);
      gpsCircleRef.current.setRadius(radius);
    }
  }, [userGps]);

  const stopGpsTracking = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsActive(false);
    setGpsConnecting(false);
    setUserGps(null);
    setGpsError(null);
  }, []);

  const startGpsTracking = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGpsError('Tu navegador no permite usar GPS en vivo.');
      return;
    }

    setGpsError(null);
    setGpsConnecting(true);
    let fittedOnce = false;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const next: GpsFix = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        setUserGps(next);
        setGpsActive(true);
        setGpsConnecting(false);
        setGpsError(null);

        if (!fittedOnce && mapRef.current) {
          fittedOnce = true;
          const bounds = L.latLngBounds(
            [next.lat, next.lng],
            [lat, lng]
          );
          mapRef.current.fitBounds(bounds, { padding: [56, 56], maxZoom: 15 });
        }
      },
      (err) => {
        setGpsConnecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Permite el acceso a tu ubicación para ver tu posición GPS en el mapa.');
          stopGpsTracking();
        } else {
          setGpsError('No pudimos obtener tu ubicación en este momento.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );

    watchIdRef.current = watchId;
  }, [lat, lng, stopGpsTracking]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (userGps) {
      map.setView([userGps.lat, userGps.lng], Math.max(map.getZoom(), 15));
    } else {
      map.setView([lat, lng], 14);
    }
  };

  const externalDirectionsHref = userGps
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
        `${userGps.lat},${userGps.lng}`
      )}&destination=${encodeURIComponent(`${lat},${lng}`)}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        `${lat},${lng}`
      )}&travelmode=driving`;

  const trailWhatsAppHref = buildWhatsAppHref(
    settings.whatsappNumber,
    `Hola, estoy viendo el mapa satelital de Cabalgatas Menque y me interesa la ruta "${activeTrail.title}".`
  );

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-50 h-screen w-screen bg-[#FAF9F6] flex flex-col'
    : 'w-full h-full flex flex-col rounded-2xl overflow-hidden border border-[#E2DED6] bg-white isolate';

  const mapAreaClass = isFullscreen
    ? 'relative flex-1 w-full bg-[#1C2A27] isolate'
    : 'relative w-full h-[380px] sm:h-[430px] lg:flex-1 lg:min-h-[430px] bg-[#1C2A27] isolate';

  return (
    <div className={wrapperClass}>
      <div className={mapAreaClass}>
        <div ref={containerRef} className="w-full h-full" />

        {/* Top floating controls: Satélite / Relieve / Mapa + GPS + Fullscreen */}
        <div className="absolute top-3 inset-x-3 z-[500] flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-xl bg-white/95 backdrop-blur-sm border border-[#E2DED6] shadow-md">
            <Layers className="w-3.5 h-3.5 text-[#55635E] ml-2 mr-1 hidden sm:block" />
            {LAYER_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayerMode(item.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  layerMode === item.id
                    ? 'bg-[#0E3D3A] text-white'
                    : 'text-[#1A2220] hover:bg-[#F4ECE0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {gpsActive ? (
              <>
                <button
                  type="button"
                  onClick={handleRecenter}
                  title="Centrar en mi ubicación"
                  aria-label="Centrar en mi ubicación"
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

        {/* GPS error notice */}
        {gpsError && (
          <div className="absolute bottom-3 left-3 z-[500] max-w-xs rounded-xl bg-[#092B29]/92 text-[#FDE8D4] border border-[#FFF8EE]/15 shadow-lg px-3 py-2 text-xs">
            {gpsError}
          </div>
        )}
      </div>

      {/* Trail selector bar + persistent 'Cómo llegar en Google Maps' button below the map */}
      <div className="bg-[#FAF9F6] border-t border-[#E2DED6] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {trails.map((trail) => (
              <button
                key={trail.id}
                type="button"
                onClick={() => setActiveTrailId(trail.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTrailId === trail.id
                    ? 'bg-[#C56F34] text-white'
                    : 'bg-white text-[#0E3D3A] border border-[#E2DED6] hover:bg-[#F4ECE0]'
                }`}
              >
                {trail.shortLabel}
              </button>
            ))}
          </div>

          {trailWhatsAppHref && (
            <a
              href={trailWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#176B45] text-white text-xs font-semibold hover:bg-[#115235] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Consultar ruta</span>
            </a>
          )}
        </div>

        {/* Clickable scenic stops strip for active trail */}
        {activeRouteData.stops.length > 1 && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {activeRouteData.stops.map((stop) => {
                const isSelected = activeStopId === stop.id;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => handleFocusStop(stop.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#0E3D3A] text-white border-[#0E3D3A]'
                        : 'bg-white text-[#1A2220] border-[#E2DED6] hover:bg-[#F4ECE0]'
                    }`}
                  >
                    <span
                      className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold text-white shrink-0"
                      style={{
                        backgroundColor: isSelected ? '#C56F34' : activeRouteData.color,
                      }}
                    >
                      {stop.order}
                    </span>
                    <span>{stop.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#6B726D] leading-snug">
              {hasCustomTrailStopCoords(activeRouteData, settings.trailStopOverrides)
                ? 'Paradas escénicas con coordenadas GPS personalizadas. El guía confirma el acceso final según clima y grupo.'
                : 'Trazado y paradas referenciales desde el punto de encuentro; el guía local confirma el acceso exacto según clima y grupo.'}
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1.5 border-t border-[#E2DED6]/80">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#0E3D3A] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#C56F34] shrink-0" />
              <span className="truncate">{activeTrail.title}</span>
              <span className="text-xs font-medium text-[#55635E] hidden sm:inline">
                · {activeTrail.duration}
              </span>
            </p>
            <p className="text-xs text-[#55635E] leading-relaxed mt-0.5 tabular-nums">
              Menque, Tomé, Región del Biobío, Chile · {lat.toFixed(5)}, {lng.toFixed(5)}
            </p>
          </div>

          <a
            href={externalDirectionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Cómo llegar en Google Maps</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
