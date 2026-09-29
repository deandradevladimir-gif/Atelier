import React from "react";
import { useTranslation } from "react-i18next";
import { TransferStats } from '../types/game';

interface DownloadManagerProps {
  transfers: Map<string, { stats: TransferStats, history: number[], isPaused?: boolean }>;
  onCancel: (gameId: string) => void;
  onPause?: (gameId: string, pause: boolean) => void;
}

export const DownloadManager: React.FC<DownloadManagerProps> = ({ transfers, onCancel, onPause }) => {
  const { t } = useTranslation();
  const activeTransfers = Array.from(transfers.values());

  if (activeTransfers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500">
        <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        <p className="text-xl font-display font-bold tracking-widest uppercase">{t("dl_empty")}</p>
      </div>
    );
  }

  return (
    <div className="p-10 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <h2 className="text-3xl font-display font-black text-white uppercase tracking-widest mb-8 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">{t("dl_title")}</h2>
      {activeTransfers.map(({ stats, isPaused }) => (
        <div key={stats.game_id} className="bg-black/80 border-[2px] border-gvault-ornate/40 p-8 shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative overflow-hidden group hover:border-gvault-ornate transition-all duration-300 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
          
          {/* Progress Bar Background */}
          <div className="absolute inset-0 bg-slate-900/30 opacity-20 pointer-events-none" />
          
          {/* Dynamic Progress Bar */}
          <div className="absolute top-0 left-0 bottom-0 bg-gradient-to-r from-gvault-accent/20 to-gvault-accent/5 transition-all duration-500 ease-out z-0 border-r-2 border-gvault-accent" style={{ width: `${stats.progress}%` }} />
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative z-10 gap-6">
            <div className="flex-1">
              <h3 className="text-2xl font-black text-white mb-2 flex items-center gap-4 uppercase font-display tracking-widest drop-shadow-md">
                {stats.is_upload ? t("dl_uploading") : t("dl_downloading")} {stats.game_id}
                {isPaused && <span className="bg-yellow-500/10 text-yellow-500 text-[10px] px-3 py-1 border border-yellow-500/50 uppercase tracking-widest [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">{t("dl_paused")}</span>}
              </h3>
              <p className="text-[11px] text-gvault-ornate font-bold uppercase tracking-widest">{stats.text}</p>
            </div>
            
            <div className="text-left md:text-right flex flex-col gap-1 min-w-[200px]">
              <div className="text-4xl font-black text-gvault-accent drop-shadow-[0_0_15px_var(--color-gvault-accent)] tracking-tighter">
                {stats.progress.toFixed(1)}%
              </div>
              <div className="text-[10px] text-white font-bold uppercase tracking-widest bg-black/60 px-3 py-1 inline-block border border-gvault-ornate/30 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] mt-2">
                {stats.speed_mbps.toFixed(1)} MB/s • ETA: {Math.ceil(stats.eta_seconds / 60)} min
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-widest font-black mt-2">
                {(stats.transferred_bytes / 1024 / 1024 / 1024).toFixed(2)} GB / {(stats.total_bytes / 1024 / 1024 / 1024).toFixed(2)} GB
              </div>
            </div>
          </div>
          
          <div className="mt-8 flex gap-4 justify-end relative z-10">
            {onPause && (
              <button onClick={() => onPause(stats.game_id, !isPaused)} className="px-8 py-3 bg-black border border-gvault-ornate/50 hover:bg-gvault-ornate text-slate-300 hover:text-black text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-300 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-lg">
                {isPaused ? t("dl_resume") : t("dl_pause")}
              </button>
            )}
            <button onClick={() => onCancel(stats.game_id)} className="px-8 py-3 bg-[#831818] hover:bg-white text-white hover:text-black text-[11px] font-black uppercase tracking-[0.2em] transition-all duration-300 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-lg shadow-red-900/20">{t("dl_cancel")}</button>
          </div>
        </div>
      ))}
    </div>
  );
};
