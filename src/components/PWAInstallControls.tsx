import React from 'react';
import { WifiOff } from 'lucide-react';
import { useFlock } from '../context/FlockContext';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const { s } = useFlock();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-20 md:bottom-4 start-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3 py-1.5 text-[11px] font-semibold shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{s.offlineBannerMsg}</span>
    </div>
  );
};
