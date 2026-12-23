import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-0 pt-safe left-4 right-4 z-50 flex justify-center pointer-events-none">
      <div className="mt-2 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFB300] text-[#1A1200] text-xs font-bold shadow-lg">
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span>Offline — live sync paused until reconnected</span>
      </div>
    </div>
  );
};
