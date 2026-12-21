import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  onReserveClick: () => void;
}

export function Header({ onReserveClick }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '#actividades', label: 'Actividades' },
    { href: '#galeria', label: 'Galería' },
    { href: '#resenas', label: 'Reseñas' },
    { href: '#contacto', label: 'Contacto' },
  ];

  const handleReserve = () => {
    setMobileOpen(false);
    onReserveClick();
  };

  return (
    <header className="sticky top-0 z-40 bg-[#092B29]/95 backdrop-blur-sm border-b border-[#FAF3E8]/10">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#inicio"
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#FFF8EE] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58] rounded-sm"
        >
          Cabalgatas Menque
        </a>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#D0DCD7]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#FFF8EE] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#E89B58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58] rounded-sm"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReserve}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#1A130D] bg-[#E89B58] rounded-lg hover:bg-[#F2AA6A] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#092B29]"
          >
            Reservar
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#FFF8EE] hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#FAF3E8]/10 bg-[#092B29] px-5 py-4">
          <nav aria-label="Navegación móvil" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-3 px-2 text-base font-medium text-[#FAF3E8] hover:text-[#F0B078] border-b border-[#FAF3E8]/10 last:border-b-0 whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={handleReserve}
              className="mt-3 w-full py-3 px-4 text-sm font-semibold text-[#1A130D] bg-[#E89B58] rounded-lg hover:bg-[#F2AA6A] transition-colors whitespace-nowrap"
            >
              Reservar
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
