import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 rounded-xl bg-[#092B29] text-[#FFF8EE] border border-[#E89B58]/50 px-4 py-2.5 text-xs sm:text-sm font-medium shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-[#F0B078] shrink-0" />
      <span>Sin conexión — viendo contenido guardado</span>
    </div>
  );
}
