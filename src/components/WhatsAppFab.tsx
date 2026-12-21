import { MessageCircle } from 'lucide-react';
import { buildWhatsAppHref } from '../lib/firestoreService';
import { SiteSettingsRecord } from '../types/menque';

interface WhatsAppFabProps {
  settings: SiteSettingsRecord;
}

export function WhatsAppFab({ settings }: WhatsAppFabProps) {
  const href = buildWhatsAppHref(
    settings.whatsappNumber,
    settings.whatsappMessage || 'Hola, quiero consultar por Cabalgatas Menque.'
  );

  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp a Cabalgatas Menque"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 h-12 px-4 rounded-full bg-[#176B45] text-white text-sm font-semibold shadow-lg hover:bg-[#115235] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] focus-visible:ring-offset-2"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
