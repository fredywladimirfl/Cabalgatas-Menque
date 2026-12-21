import { ArrowRight, Check, MessageCircle, Share2 } from 'lucide-react';
import { useState } from 'react';
import { buildWhatsAppHref } from '../lib/firestoreService';
import { BRAND_LOGO_PATH, OFFICIAL_SLOGAN, SiteSettingsRecord } from '../types/menque';
import { PWAInstallButton } from './PWAInstallButton';
import { WeatherBadge } from './WeatherBadge';

interface HeroSectionProps {
  activityCount: number;
  reviewCount: number;
  averageRating: number | null;
  photoCount: number;
  settings: SiteSettingsRecord;
  onExploreActivities: () => void;
  onOpenGallery: () => void;
}

export function HeroSection({
  activityCount,
  reviewCount,
  averageRating,
  photoCount,
  settings,
  onExploreActivities,
  onOpenGallery,
}: HeroSectionProps) {
  const [copied, setCopied] = useState(false);

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    settings.whatsappMessage || 'Hola, quiero conocer más sobre Cabalgatas Menque.'
  );

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: 'Cabalgatas Menque — Paseos Guiados',
      text: 'Descubre cabalgatas, trekking, paseos al aire libre y equinoterapia en Cabalgatas Menque.',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="inicio" className="relative overflow-hidden">
      {/* Deep pine sunset hero canvas matching the official emblem */}
      <div className="relative bg-gradient-to-br from-[#092B29] via-[#0E3D3A] to-[#174E4A] text-[#FAF3E8]">
        {/* Atmospheric sunset glow & subtle landscape contours */}
        <div
          className="absolute -top-28 right-[-8%] w-[520px] h-[520px] rounded-full bg-[#DC8341]/28 blur-[110px] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute bottom-[-120px] left-[-10%] w-[440px] h-[440px] rounded-full bg-[#C56F34]/16 blur-[100px] pointer-events-none"
          aria-hidden="true"
        />
        <svg
          viewBox="0 0 1440 220"
          className="absolute bottom-0 inset-x-0 w-full h-24 sm:h-36 pointer-events-none opacity-25"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 150 Q240 60 520 125 T1040 90 T1440 135 L1440 220 L0 220 Z"
            fill="#07211F"
          />
          <path
            d="M0 175 Q320 115 680 160 T1440 140 L1440 220 L0 220 Z"
            fill="#051A18"
          />
        </svg>

        <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left column: Warm editorial proposition */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <p className="text-sm font-medium text-[#F0B078] tracking-wide">
                  {OFFICIAL_SLOGAN}
                </p>
                <WeatherBadge
                  variant="hero"
                  locationLabel={settings.locationLabel}
                  mapQuery={settings.mapQuery}
                  latitude={settings.latitude}
                  longitude={settings.longitude}
                />
              </div>

              <h1
                className="font-display font-semibold tracking-tight text-[#FFF8EE] leading-[1.07] mb-5 max-w-2xl"
                style={{
                  fontSize: 'clamp(2.35rem, 4.3vw, 3.8rem)',
                  textWrap: 'balance',
                }}
              >
                Una experiencia inolvidable entre senderos, cascadas y caballos.
              </h1>

              <p className="text-base sm:text-lg text-[#D7E1DD] leading-relaxed max-w-[56ch] mb-8">
                Rutas guiadas desde 15 minutos por la Ex Línea Férrea hasta La Cascada y La Montaña Chilena de Menque, además de equinoterapia y salidas a medida.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onExploreActivities}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#1A130D] bg-[#E89B58] rounded-xl hover:bg-[#F2AA6A] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E3D3A]"
                >
                  <span>Explorar actividades</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#176B45] border border-[#2B8A5E]/50 rounded-xl hover:bg-[#1D7F53] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp {settings.whatsappNumber}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenGallery}
                    className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-[#FFF8EE] bg-white/10 border border-[#FFF8EE]/25 rounded-xl hover:bg-white/18 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]"
                  >
                    Ver galería de fotos
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-[#D7E1DD] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58] rounded-lg"
                >
                  {copied ? <Check className="w-4 h-4 text-[#F0B078]" /> : <Share2 className="w-4 h-4" />}
                  <span>{copied ? 'Enlace copiado' : 'Compartir'}</span>
                </button>

                <PWAInstallButton variant="hero" />
              </div>
            </div>

            {/* Right column: Luminous framed official emblem */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative flex items-center justify-center p-5 sm:p-7">
                <div
                  className="absolute inset-3 rounded-full bg-gradient-to-tr from-[#C56F34]/30 via-[#E89B58]/20 to-transparent blur-2xl pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative w-full max-w-[330px] sm:max-w-[360px] aspect-square rounded-full p-2 ring-1 ring-[#F4ECE0]/25 bg-[#060E18] drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)] transition-transform duration-500 hover:scale-[1.02]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#060E18]">
                    <img
                      src={BRAND_LOGO_PATH}
                      alt="Emblema oficial de Cabalgatas Menque"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover -translate-x-[0.9%] translate-y-[3%] scale-[1.09]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live 4-column proof strip directly below hero */}
      <div className="bg-white border-b border-[#E2DED6]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <p className="font-display text-3xl font-semibold text-[#0E3D3A] tabular-nums">
              {activityCount}
            </p>
            <p className="text-sm text-[#55635E] mt-0.5">Experiencias guiadas</p>
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-[#0E3D3A] tabular-nums">
              {averageRating !== null ? `${averageRating.toFixed(1)} / 5` : '—'}
            </p>
            <p className="text-sm text-[#55635E] mt-0.5">Calificación promedio</p>
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-[#0E3D3A] tabular-nums">
              {reviewCount}
            </p>
            <p className="text-sm text-[#55635E] mt-0.5">Reseñas de visitantes</p>
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-[#0E3D3A] tabular-nums">
              {photoCount}
            </p>
            <p className="text-sm text-[#55635E] mt-0.5">Fotos compartidas</p>
          </div>
        </div>
      </div>
    </section>
  );
}
