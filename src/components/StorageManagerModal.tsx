import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Game, GameState as GameInstallState } from '../types';
import { invoke } from '@tauri-apps/api/core';

interface StorageManagerModalProps {
  onClose: () => void;
  games: Game[];
  libraryDirs: string[];
  onDeleteGame?: (game: Game) => void;
}

const StorageManagerModal: React.FC<StorageManagerModalProps> = ({ onClose, games, libraryDirs, onDeleteGame }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'cloud' | 'local'>('cloud');
  const [diskTotal, setDiskTotal] = useState<number>(libraryDirs.length > 0 ? libraryDirs.length * 2000.0 : 2000.0);
  const [diskUsed, setDiskUsed] = useState<number>(0);

  useEffect(() => {
    if (libraryDirs.length > 0) {
      invoke('get_disk_usage', { dirs: libraryDirs })
        .then((res: any) => {
          setDiskTotal(res.total_bytes / (1024 * 1024 * 1024));
          setDiskUsed(res.used_bytes / (1024 * 1024 * 1024));
        })
        .catch(console.error);
    }
  }, [libraryDirs]);

  const cloudGames = games.filter(g => g.currentState === GameInstallState.CLOUD);
  const localGames = games.filter(g => g.currentState === GameInstallState.LOCAL || g.currentState === GameInstallState.RUNNING || g.currentState === GameInstallState.MOUNTED);

  const totalCloudUsed = cloudGames.reduce((acc, g) => acc + (g.metadata?.compressed_size_gb || 0), 0);
  const totalCloudAllocated = 5120.0; // 5TB Google Drive
  const cloudPercent = Math.min(100, (totalCloudUsed / totalCloudAllocated) * 100);

  const totalLocalUsedByGames = localGames.reduce((acc, g) => acc + (g.metadata?.compressed_size_gb || 0), 0);
  const localPercent = Math.min(100, (diskUsed / (diskTotal || 1)) * 100);

  const currentGames = activeTab === 'cloud' ? cloudGames : localGames;
  const currentUsed = activeTab === 'cloud' ? totalCloudUsed : totalLocalUsedByGames;
  
  const currentPercent = activeTab === 'cloud' ? cloudPercent : localPercent;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#050505] border-[2px] border-gvault-ornate/50 w-full max-w-4xl max-h-[90vh] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.8)] [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] relative">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <svg className="w-8 h-8 text-gvault-accent drop-shadow-[0_0_15px_var(--color-gvault-accent)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
              <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
              <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
            </svg>
            <h2 className="text-3xl font-display font-black text-white uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
              {t('sm_title')}
            </h2>
          </div>
          <button onClick={onClose} className="w-10 h-10 border border-gvault-ornate/50 text-gvault-ornate hover:text-white hover:bg-gvault-accent hover:border-gvault-accent transition-colors flex items-center justify-center [clip-path:polygon(20%_0,100%_0,80%_100%,0%_100%)]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"></path></svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-6 pt-6 gap-2">
          <button 
            onClick={() => setActiveTab('cloud')}
            className={`flex-1 flex justify-center items-center gap-2 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${activeTab === 'cloud' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-black text-gvault-ornate hover:bg-white/5 border-t border-gvault-ornate/30'}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
            {t('sm_tab_cloud')}
          </button>
          <button 
            onClick={() => setActiveTab('local')}
            className={`flex-1 flex justify-center items-center gap-2 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${activeTab === 'local' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-black text-gvault-ornate hover:bg-white/5 border-t border-gvault-ornate/30'}`}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>
            {t('sm_tab_local')}
          </button>
        </div>

        {/* Storage Bar */}
                <div className="px-6 py-6 border-b border-white/5">
          <div className="flex justify-between items-end mb-2">
            <h3 className="text-lg font-black text-white uppercase tracking-widest font-display">
              {t('storage_of')} {activeTab === 'cloud' ? t('storage_drive') : t('storage_local')}
            </h3>
            {activeTab === 'cloud' ? (
              <span className="text-gvault-ornate text-[10px] font-bold tracking-widest">
                {currentUsed.toFixed(1)} GB / 5120.0 GB
              </span>
            ) : (
              <span className="text-gvault-ornate text-[10px] font-bold tracking-widest">
                {t('storage_games')} {currentUsed.toFixed(1)} GB | {t('storage_disk')} {diskUsed.toFixed(1)} GB / {diskTotal.toFixed(1)} GB
              </span>
            )}
          </div>
          <>
            <div className="w-full h-3 bg-black/50 border border-white/10 relative overflow-hidden [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]">
              <div className="absolute top-0 left-0 h-full bg-gvault-accent transition-all duration-500" style={{ width: `${currentPercent}%` }}></div>
              {activeTab === 'local' && (
                <div className="absolute top-0 left-0 h-full bg-blue-500/50 transition-all duration-500" style={{ width: `${Math.min(100, (currentUsed / (diskTotal || 1)) * 100)}%` }}></div>
              )}
            </div>
            <div className="flex justify-end mt-2">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">
                {currentPercent.toFixed(1)}% {activeTab === 'local' ? t('storage_used_disk') : t('storage_used')}
              </span>
            </div>
          </>
        </div>

        {/* Games List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <h4 className="text-gvault-accent text-[10px] font-black uppercase tracking-widest mb-4">
            {t('storage_games_in')} {activeTab === 'cloud' ? t('storage_cloud') : t('storage_local')} ({currentGames.length})
          </h4>
          
          <div className="flex flex-col gap-4">
            {currentGames.map(game => (
              <div key={game.id} className="flex items-center gap-4 border-b border-white/5 pb-4">
                <div className="w-12 h-16 bg-black border border-white/10 flex-shrink-0 overflow-hidden">
                  <img src={game.assets?.cover} alt={game.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <h5 className="text-[11px] font-black text-white uppercase tracking-widest font-display">
                    {game.title}
                  </h5>
                  <span className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">
                    {(activeTab === 'cloud' ? game.metadata?.compressed_size_gb : (game.metadata?.compressed_size_gb))?.toFixed(2) || '0.00'} GB
                  </span>
                </div>
                <button 
                  onClick={() => onDeleteGame && onDeleteGame(game)}
                  className="bg-[#3a080a] hover:bg-gvault-accent text-[#ffb5b8] hover:text-white border border-[#ffb5b8]/20 px-6 py-2 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                >
                  {t('sm_btn_delete')}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StorageManagerModal;
