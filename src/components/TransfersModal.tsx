import React, { useState } from 'react';
import { SpeedChart } from './SpeedChart';
import { useTranslation } from 'react-i18next';

interface TransferStats {
  text: string;
  speed_mbps: number;
  eta_seconds: number;
  transferred_bytes: number;
  total_bytes: number;
  progress: number;
}

interface Transfer {
  stats: TransferStats;
  history: any[];
  isPaused: boolean;
}

interface QueuedItem {
  id: string;
  type: "download" | "upload";
}

interface CompletedTransfer {
  id: string;
  type: "download" | "upload";
  date: Date;
  success: boolean;
  payload?: any;
}

interface TransfersModalProps {
  transfers: Map<string, Transfer>;
  queue: QueuedItem[];
  games: any[];
  completedTransfers: CompletedTransfer[];
  onCancel: (id: string) => void;
  onPause: (id: string, pause: boolean) => void;
  onRetry: (payload: any, type: string, id: string) => void;
  onClearHistory: () => void;
}

const TransfersModal: React.FC<TransfersModalProps> = ({
  transfers,
  queue,
  games,
  completedTransfers,
  onCancel,
  onPause,
  onRetry,
  onClearHistory
}) => {
  const { t } = useTranslation();

  const [confirmClear, setConfirmClear] = useState(false);

  if (transfers.size === 0 && queue.length === 0 && completedTransfers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-500">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-50">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <p className="text-xl font-semibold">{t("prof_no_transfers")}</p>
        <p className="text-[11px] mt-2">{t("prof_transfers_desc")}</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6">
      {/* Active Transfers */}
      {Array.from(transfers.entries())
        .filter(([_, t]) => !t.isPaused)
        .map(([id, { stats, history, isPaused }]) => (
          <div key={id} className={`bg-black border-2 border-gvault-ornate/50 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,98%_100%,0%_100%)] transition-opacity ${isPaused ? "opacity-75" : ""}`}>
            <div className="flex justify-between items-end mb-4">
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">{stats.text}</h2>
                <p className="text-slate-400 text-[11px] mt-1 uppercase tracking-wider">{id}</p>
              </div>
              <div className="text-right flex items-center justify-end gap-4 relative z-20 pointer-events-auto">
                <div className="text-3xl font-black text-gvault-accent font-mono">
                  {stats.speed_mbps > 0 ? stats.speed_mbps.toFixed(1) : "0.0"} <span className="text-lg text-slate-400">{t("prof_mbps")}</span>
                </div>
                <button 
                  title={isPaused ? "Reanudar descarga" : "Pausar descarga"}
                  onClick={() => onPause(id, !isPaused)}
                  className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  {isPaused ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                  )}
                </button>
                <button 
                  title={t("prof_tooltip_stop")}
                  onClick={() => onCancel(id)}
                  className="w-10 h-10 rounded-full bg-red-900/50 hover:bg-red-600 text-red-200 hover:text-white flex items-center justify-center transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4 mb-4 text-[10px] font-black tracking-widest uppercase">
              <div className="bg-gvault-dark border border-gvault-ornate text-gvault-ornate px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                ETA: {stats.eta_seconds > 0 ? `${Math.floor(stats.eta_seconds / 60)}m ${Math.floor(stats.eta_seconds % 60)}s` : "--"}
              </div>
              <div className="bg-gvault-dark border border-gvault-ornate text-gvault-ornate px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                {(stats.transferred_bytes / 1024 / 1024 / 1024).toFixed(2)} GB / {(stats.total_bytes / 1024 / 1024 / 1024).toFixed(2)} GB
              </div>
              <div className="bg-gvault-accent text-black px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] drop-shadow-[0_0_15px_var(--color-gvault-accent)]">
                {stats.progress.toFixed(1)}%
              </div>
            </div>
            <div className="mb-4">
              <div className="w-full bg-gvault-dark border border-gvault-ornate/30 h-3">
                <div 
                  className="bg-gvault-accent h-full transition-all duration-300 ease-linear shadow-[0_0_15px_var(--color-gvault-accent)]" 
                  style={{ width: `${stats.progress}%` }} 
                />
              </div>
            </div>
            <div className="mt-4 filter sepia hue-rotate-[-30deg] saturate-[2]">
              <SpeedChart data={history} color="#e51a22" />
            </div>
          </div>
        ))}

      {/* Queued Transfers */}
      {queue.filter(q => !transfers.has(q.id)).map((item, i) => {
        const gameName = games.find(g => g.id === item.id || g.lutris_slug === item.id)?.title || item.id;
        const text = item.type === "download" ? t("prof_wait_dl") : t("prof_wait_up");
        
        return (
          <div key={`${item.id}-${i}`} className="bg-black border-2 border-gvault-ornate/50 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,98%_100%,0%_100%)] opacity-50 relative overflow-hidden">
            <div className="absolute inset-0 bg-black/40 z-10 flex items-center justify-center pointer-events-none">
              <span className="text-xl font-black tracking-widest text-gvault-ornate drop-shadow-[0_0_10px_rgba(197,160,89,0.8)] bg-black border border-gvault-ornate px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                EN COLA ({t("prof_pos")} {i + 1})
              </span>
            </div>
            <div className="flex justify-between items-end mb-4">
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">{text}</h2>
                <p className="text-slate-400 text-[11px] mt-1 uppercase tracking-wider">{gameName}</p>
              </div>
              <div className="text-right flex items-center justify-end gap-4">
                <button 
                  title={t("prof_tooltip_cancel")}
                  onClick={() => onCancel(item.id)}
                  className="w-10 h-10 bg-gvault-dark border border-gvault-ornate/50 hover:bg-gvault-accent hover:border-transparent text-gvault-ornate hover:text-white flex items-center justify-center transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] relative z-20 pointer-events-auto"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="mb-4">
              <div className="w-full bg-gvault-dark border border-gvault-ornate/30 h-3">
                <div className="bg-gvault-ornate h-full w-full animate-pulse opacity-30" />
              </div>
            </div>
          </div>
        );
      })}

      {/* Paused Transfers */}
      {Array.from(transfers.entries())
        .filter(([_, t]) => t.isPaused)
        .map(([id, { stats }]) => (
          <div key={id} className="bg-black border-2 border-gvault-ornate/50 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,98%_100%,0%_100%)] transition-opacity opacity-75 grayscale">
            <div className="flex justify-between items-end mb-4">
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">{stats.text} (Pausado)</h2>
                <p className="text-slate-400 text-[11px] mt-1 uppercase tracking-wider">{id}</p>
              </div>
              <div className="text-right flex items-center justify-end gap-4">
                <div className="text-3xl font-black text-slate-500 font-mono">
                  0.0 <span className="text-lg text-slate-600">{t("prof_mbps")}</span>
                </div>
                <button 
                  title={t("prof_tooltip_resume")}
                  onClick={() => onPause(id, false)}
                  className="w-10 h-10 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors shadow-lg shadow-black/50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </button>
                <button 
                  title={t("prof_tooltip_stop")}
                  onClick={() => onCancel(id)}
                  className="w-10 h-10 rounded-full bg-red-900/50 hover:bg-red-600 text-red-200 hover:text-white flex items-center justify-center transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4 mb-4 text-[10px] font-black tracking-widest uppercase opacity-70">
              <div className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate/50 px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                ETA: --
              </div>
              <div className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate/50 px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                {(stats.transferred_bytes / 1024 / 1024 / 1024).toFixed(2)} GB / {(stats.total_bytes / 1024 / 1024 / 1024).toFixed(2)} GB
              </div>
              <div className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate/50 px-4 py-1.5 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
                {stats.progress.toFixed(1)}%
              </div>
            </div>
            <div className="mb-4">
              <div className="w-full bg-gvault-dark border border-gvault-ornate/30 h-3 opacity-50">
                <div 
                  className="bg-gvault-ornate/50 h-full transition-all duration-300 ease-linear" 
                  style={{ width: `${stats.progress}%` }} 
                />
              </div>
            </div>
          </div>
        ))}

      {/* History */}
      {completedTransfers.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="text-xl font-bold text-slate-400">{t("prof_history")}</h3>
            {onClearHistory && (
              confirmClear ? (
                <div className="flex items-center gap-4 bg-slate-900 px-4 py-2 rounded border border-red-900 shadow-md">
                  <span className="text-red-400 font-bold text-[11px]">{t("prof_del_hist")}</span>
                  <button 
                    onClick={() => { onClearHistory(); setConfirmClear(false); }}
                    className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white rounded text-[10px] font-bold transition-colors"
                  >{t("prof_yes")}</button>
                  <button 
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded text-[10px] font-bold transition-colors"
                  >{t("prof_no")}</button>
                </div>
              ) : (
                <button 
                  onClick={() => setConfirmClear(true)}
                  className="px-4 py-2 bg-red-900/40 hover:bg-red-700 text-red-300 hover:text-white rounded text-[10px] font-bold tracking-widest uppercase transition-all shadow-[0_0_10px_rgba(220,38,38,0.2)]"
                >
                  {t("prof_clear_hist")}
                </button>
              )
            )}
          </div>
          <div className="flex flex-col gap-3">
            {completedTransfers.map((item, i) => {
              const gameName = games.find(g => g.id === item.id || g.lutris_slug === item.id)?.title || item.id;
              return (
                <div key={`${item.id}-${i}`} className="bg-gvault-card border border-slate-800 rounded-lg p-4 flex items-center justify-between opacity-80">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${item.success ? "bg-green-900/30 text-green-400" : "bg-red-900/30 text-red-400"}`}>
                      {item.type === "download" ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-200">{gameName}</h4>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                        {item.type === "download" ? t("prof_dl") : t("prof_up")} • {item.date.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className={`font-mono text-[11px] font-bold ${item.success ? "text-green-500" : "text-red-500"}`}>
                      {item.success ? t("prof_done") : t("prof_err")}
                    </div>
                    {!item.success && item.payload && onRetry && (
                      <button 
                        title={t("prof_tooltip_retry")}
                        onClick={() => onRetry(item.payload || {}, item.type, item.id)}
                        className="p-2 rounded-full bg-blue-900/30 hover:bg-blue-600 text-blue-400 hover:text-white transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="23 4 23 10 17 10" />
                          <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default TransfersModal;
