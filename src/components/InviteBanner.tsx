import { ArrowRight, MessageCircle } from 'lucide-react';
import { buildWhatsAppHref } from '../lib/firestoreService';
import { SiteSettingsRecord } from '../types/menque';

interface InviteBannerProps {
  settings: SiteSettingsRecord;
  onReserveClick: () => void;
}

export function InviteBanner({ settings, onReserveClick }: InviteBannerProps) {
  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    'Hola, quiero consultar por una salida especial o paseo grupal en Cabalgatas Menque.'
  );

  return (
    <section className="py-14 lg:py-20 bg-[#0E3D3A] text-[#FAF3E8] relative overflow-hidden">
      <div
        className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#C56F34]/25 blur-[90px] pointer-events-none"
        aria-hidden="true"
      />
      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#F0B078] mb-2">
            ¡Una experiencia inolvidable! · #cabalgatasmenque
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#FFF8EE] mb-3"
            style={{ textWrap: 'balance' }}
          >
            ¿Planeas un paseo en familia, celebración o sesión de equinoterapia?
          </h2>
          <p className="text-sm sm:text-base text-[#D7E1DD] leading-relaxed max-w-[56ch]">
            Armamos el recorrido según el grupo, el horario y la experiencia que buscas. También puedes escribirnos directo al {settings.whatsappNumber || '+56 9 5522 1427'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReserveClick}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#1A130D] bg-[#E89B58] rounded-xl hover:bg-[#F2AA6A] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>Coordinar visita</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-white/10 border border-[#FFF8EE]/25 rounded-xl hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
