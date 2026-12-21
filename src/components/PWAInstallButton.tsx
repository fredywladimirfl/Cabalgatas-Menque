import { Download, PlusSquare, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'footer';
}

export function PWAInstallButton({ variant = 'hero' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'footer'
      ? 'inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#F4C095] hover:text-white transition-colors cursor-pointer whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#FFF8EE] bg-white/10 border border-[#FFF8EE]/25 rounded-xl hover:bg-white/18 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={baseClass}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={baseClass}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Instalar en iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Instalar Cabalgatas Menque en iPhone"
            className="fixed inset-0 z-50 bg-[#092B29]/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-2xl p-6 shadow-2xl text-[#1A2220]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3 className="font-display text-xl font-semibold text-[#0E3D3A]">
                  Agregar a tu pantalla de inicio
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar instrucciones"
                  className="p-1.5 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-[#55635E] leading-relaxed mb-5">
                <li className="flex items-start gap-2.5">
                  <Share className="w-4 h-4 text-[#C56F34] shrink-0 mt-0.5" />
                  <span>
                    Toca el botón <strong className="text-[#1A2220]">Compartir</strong> en la barra de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare className="w-4 h-4 text-[#C56F34] shrink-0 mt-0.5" />
                  <span>
                    Desliza y elige <strong className="text-[#1A2220]">Agregar a pantalla de inicio</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-xl hover:bg-[#092B29] transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
