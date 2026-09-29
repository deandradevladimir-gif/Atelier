import React from "react";
import { useTranslation } from "react-i18next";
import { TransferStats } from '../types/game';

interface BottomBarProps {
  transfers: Map<string, { stats: TransferStats; history: number[] }>;
}

export const BottomBar: React.FC<BottomBarProps> = ({ transfers }) => {
  const { t } = useTranslation();
  if (transfers.size === 0) return null;

  // Just show the first active transfer for simplicity, or aggregate them
  const activeTransfers = Array.from(transfers.values());
  const currentTransfer = activeTransfers[0].stats;
  
  return (
    <div className="h-12 bg-slate-900 border-t border-slate-800 flex items-center px-4 justify-between flex-shrink-0 z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
      <div className="flex items-center gap-4 text-[11px] flex-1">
        <div className="text-gvault-accent font-medium flex items-center gap-2">
          {currentTransfer.is_upload ? (
            <svg className="w-4 h-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" style={{transform: "rotate(180deg)", transformOrigin: "center"}} />
            </svg>
          ) : (
            <svg className="w-4 h-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          )}
          {currentTransfer.is_upload ? t("dl_uploading") : t("dl_downloading")}
        </div>
        <div className="text-slate-300 font-medium truncate max-w-[200px]">
          {currentTransfer.game_id}
        </div>
        <div className="flex-1 max-w-md bg-slate-800 h-2 rounded-full overflow-hidden">
          <div 
            className="bg-gvault-accent h-full transition-all duration-300 ease-out"
            style={{ width: `${currentTransfer.progress}%` }}
          />
        </div>
        <div className="text-slate-400 font-mono text-[10px] w-32">
          {currentTransfer.speed_mbps.toFixed(1)} MB/s
        </div>
      </div>
      
      <div className="text-slate-500 text-[10px]">
        {activeTransfers.length} {activeTransfers.length === 1 
          ? (currentTransfer.is_upload ? t("bb_upload_active") : t("bb_download_active")) 
          : (currentTransfer.is_upload ? t("bb_uploads_active") : t("bb_downloads_active"))}
      </div>
    </div>
  );
};

