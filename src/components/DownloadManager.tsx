import React from 'react';
import { TransferStats } from '../types/game';

interface DownloadManagerProps {
  transfers: Map<string, { stats: TransferStats, history: number[], isPaused?: boolean }>;
  onCancel: (gameId: string) => void;
  onPause?: (gameId: string, pause: boolean) => void;
}

export const DownloadManager: React.FC<DownloadManagerProps> = ({ transfers, onCancel, onPause }) => {
  const activeTransfers = Array.from(transfers.values());

  if (activeTransfers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-500">
        <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        <p className="text-xl font-display font-bold tracking-widest uppercase">No hay transferencias activas</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <h2 className="text-3xl font-display font-black text-white uppercase tracking-widest mb-8 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">Descargas Activas</h2>
      {activeTransfers.map(({ stats, isPaused }) => (
        <div key={stats.game_id} className="bg-gvault-card border border-slate-700 p-6 shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 h-1 bg-gvault-accent transition-all duration-300" style={{ width: `${stats.progress}%` }} />
          
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-bold text-white mb-1 flex items-center gap-3">
                {stats.is_upload ? 'Subiendo' : 'Descargando'} {stats.game_id}
                {isPaused && <span className="bg-yellow-500/20 text-yellow-500 text-[10px] px-2 py-0.5 rounded border border-yellow-500/50 uppercase tracking-widest">Pausado</span>}
              </h3>
              <p className="text-sm text-slate-400 font-mono">{stats.text}</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-gvault-accent mb-1 drop-shadow-[0_0_10px_rgba(229,26,34,0.3)]">{stats.progress.toFixed(1)}%</div>
              <div className="text-xs text-slate-400 font-mono">
                {stats.speed_mbps.toFixed(1)} MB/s • ETA: {Math.ceil(stats.eta_seconds / 60)} min
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">
                {(stats.transferred_bytes / 1024 / 1024 / 1024).toFixed(2)} GB / {(stats.total_bytes / 1024 / 1024 / 1024).toFixed(2)} GB
              </div>
            </div>
          </div>
          
          <div className="mt-4 flex gap-3 justify-end relative z-10">
            {onPause && (
              <button onClick={() => onPause(stats.game_id, !isPaused)} className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
                {isPaused ? 'Reanudar' : 'Pausar'}
              </button>
            )}
            <button onClick={() => onCancel(stats.game_id)} className="px-6 py-2 bg-red-900/30 hover:bg-red-600 text-red-500 hover:text-white border border-red-900/50 hover:border-transparent text-xs font-bold uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
              Cancelar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
