import { ArrowRight, Clock, Instagram, MessageCircle } from 'lucide-react';
import { DEFAULT_ROUTES } from '../data/defaultCatalog';
import { buildInstagramHref, buildWhatsAppHref } from '../lib/firestoreService';
import {
  OFFICIAL_HASHTAG,
  RoutePricingItem,
  SiteSettingsRecord,
} from '../types/menque';

interface RoutesSectionProps {
  routes: RoutePricingItem[];
  settings: SiteSettingsRecord;
  onReserveRoute: (route: RoutePricingItem) => void;
}

export function RoutesSection({ routes, settings, onReserveRoute }: RoutesSectionProps) {
  const instagramLink = buildInstagramHref(settings.instagramHandle);
  const visibleRoutes = routes.length > 0 ? routes : DEFAULT_ROUTES;

  const getRouteWhatsAppHref = (route: RoutePricingItem) =>
    buildWhatsAppHref(
      settings.whatsappNumber,
      `Hola, me interesa reservar la ruta "${route.routeName}" (${route.duration} — ${route.priceLabel} por persona) en Cabalgatas Menque.`
    );

  return (
    <section
      id="rutas"
      className="py-16 lg:py-24 bg-white border-b border-[#E2DED6]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C56F34] mb-2">
              Rutas, valores y tiempos
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
              style={{ textWrap: 'balance' }}
            >
              Conoce nuestras rutas y tarifas por persona
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#55635E] max-w-md leading-relaxed">
            Salidas desde paseos breves por la Ex Línea Férrea hasta recorridos de aventura por La Cascada y La Montaña Chilena de Menque.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
          {visibleRoutes.map((route) => {
            const waHref = getRouteWhatsAppHref(route);
            return (
              <article
                key={route.id}
                className={`rounded-2xl border p-6 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-16px_rgba(14,61,58,0.25)] ${
                  route.featured
                    ? 'bg-[#0E3D3A] text-[#FFF8EE] border-[#0E3D3A]'
                    : 'bg-[#FAF9F6] text-[#1A2220] border-[#E2DED6]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase ${
                      route.featured ? 'text-[#F0B078]' : 'text-[#C56F34]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{route.duration}</span>
                  </span>
                  {route.featured && (
                    <span className="text-[11px] font-semibold tracking-wide text-[#FFF8EE]/85">
                      Ruta destacada
                    </span>
                  )}
                </div>

                <h3
                  className={`font-display text-xl sm:text-2xl font-semibold leading-snug mb-2 ${
                    route.featured ? 'text-[#FFF8EE]' : 'text-[#0E3D3A]'
                  }`}
                >
                  {route.routeName}
                </h3>

                <p
                  className={`text-sm leading-relaxed mb-6 flex-1 ${
                    route.featured ? 'text-[#D7E1DD]' : 'text-[#55635E]'
                  }`}
                >
                  {route.note}
                </p>

                <div
                  className={`pt-4 border-t mb-5 flex items-baseline justify-between gap-3 ${
                    route.featured ? 'border-[#FAF3E8]/20' : 'border-[#E2DED6]'
                  }`}
                >
                  <span
                    className={`font-display text-3xl font-semibold tabular-nums ${
                      route.featured ? 'text-[#F4C095]' : 'text-[#0E3D3A]'
                    }`}
                  >
                    {route.priceLabel}
                  </span>
                  <span
                    className={`text-xs ${
                      route.featured ? 'text-[#D7E1DD]' : 'text-[#55635E]'
                    }`}
                  >
                    por persona
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onReserveRoute(route)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap flex-1 ${
                      route.featured
                        ? 'bg-[#E89B58] text-[#1A130D] hover:bg-[#F2AA6A]'
                        : 'bg-[#0E3D3A] text-white hover:bg-[#092B29]'
                    }`}
                  >
                    <span>Reservar ruta</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Consultar "${route.routeName}" por WhatsApp`}
                      aria-label={`Consultar ${route.routeName} por WhatsApp`}
                      className={`inline-flex items-center justify-center p-2.5 rounded-xl border transition-colors shrink-0 ${
                        route.featured
                          ? 'bg-[#FAF3E8]/10 text-[#FFF8EE] border-[#FAF3E8]/25 hover:bg-[#176B45] hover:border-[#176B45]'
                          : 'bg-white text-[#176B45] border-[#C9C2B6] hover:bg-[#176B45] hover:text-white hover:border-[#176B45]'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}

                  {route.instagramChoice && instagramLink && (
                    <a
                      href={instagramLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] rounded-xl hover:bg-[#F4ECE0] transition-colors whitespace-nowrap"
                      title="Ver opciones de rutas de 2 horas en Instagram"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>Ver rutas</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-xs sm:text-sm text-[#55635E] text-center">
          ¡Una experiencia inolvidable! · Comparte tus fotos usando{' '}
          <span className="font-semibold text-[#0E3D3A]">{OFFICIAL_HASHTAG}</span>
        </p>
      </div>
    </section>
  );
}
