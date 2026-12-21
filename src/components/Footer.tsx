import { useAuth } from '../contexts/AuthContext';
import { buildInstagramHref } from '../lib/firestoreService';
import {
  BRAND_LOGO_PATH,
  OFFICIAL_HASHTAG,
  OFFICIAL_SLOGAN,
  PUBLIC_CONTACT_EMAIL,
  SiteSettingsRecord,
  SOCIAL_FACEBOOK_URL,
} from '../types/menque';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  settings: SiteSettingsRecord;
  onOpenAdmin: () => void;
}

export function Footer({ settings, onOpenAdmin }: FooterProps) {
  const { user, isAdmin, signInWithGoogle, logout } = useAuth();
  const year = new Date().getFullYear();
  const contactEmail = settings.contactEmail.trim() || PUBLIC_CONTACT_EMAIL;
  const instagram = buildInstagramHref(settings.instagramHandle);

  return (
    <footer className="bg-[#092B29] text-[#F4ECE0] border-t border-[#0E3D3A]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden bg-[#060E18] ring-1 ring-[#F4ECE0]/20 shrink-0">
            <img
              src={BRAND_LOGO_PATH}
              alt="Logo Cabalgatas Menque"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover -translate-x-[0.9%] translate-y-[3%] scale-[1.09]"
            />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#FAF9F6]">
              Cabalgatas Menque
            </p>
            <p className="text-xs text-[#C7D1CD]">
              {OFFICIAL_SLOGAN} · {year}
            </p>
            <p className="text-xs text-[#A8B8B2] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{settings.whatsappNumber || OFFICIAL_HASHTAG}</span>
              <span>·</span>
              <a
                href={`mailto:${contactEmail}`}
                className="hover:text-white transition-colors underline decoration-[#3A635F] underline-offset-2"
              >
                {contactEmail}
              </a>
              {instagram && (
                <>
                  <span>·</span>
                  <a
                    href={instagram.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    IG {instagram.label}
                  </a>
                </>
              )}
              <span>·</span>
              <a
                href={SOCIAL_FACEBOOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                FB @cabalgatasmenque
              </a>
            </p>
          </div>
        </div>

        <nav aria-label="Enlaces de pie de página" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#C7D1CD]">
          <a href="#actividades" className="hover:text-white transition-colors whitespace-nowrap">
            Actividades
          </a>
          <a href="#galeria" className="hover:text-white transition-colors whitespace-nowrap">
            Galería
          </a>
          <a href="#resenas" className="hover:text-white transition-colors whitespace-nowrap">
            Reseñas
          </a>
          <a href="#regala" className="hover:text-white transition-colors whitespace-nowrap">
            Tarjetas de regalo
          </a>
          <a href="#contacto" className="hover:text-white transition-colors whitespace-nowrap">
            Contacto
          </a>
          <PWAInstallButton variant="footer" />
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#F4C095] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Panel administrador
            </button>
          )}
          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Cerrar sesión
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Ingresar
            </button>
          )}
        </nav>
      </div>
    </footer>
  );
}
