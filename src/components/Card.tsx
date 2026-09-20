import React from 'react';
import { Tooltip } from './Tooltip';

// Asumiendo que Game y GameState están en types
// import { Game, GameState } from '../types';

export enum GameState {
  CLOUD = "CLOUD",
  QUEUED = "QUEUED",
  LOCAL = "LOCAL",
  DOWNLOADING = "DOWNLOADING",
  UPLOADING = "UPLOADING",
  MOUNTING = "MOUNTING",
  RUNNING = "RUNNING",
  MOUNTED = "MOUNTED",
  SYNCING = "SYNCING"
}

interface CardProps {
  game: any;
  onAction: (action: string, game: any) => void;
  onSelect?: (game: any) => void;
  ownerPhoto?: string;
  ownerName?: string;
}

const Card: React.FC<CardProps> = ({ game, onAction, onSelect, ownerPhoto, ownerName }) => {
  const isCloud = game.currentState === GameState.CLOUD;
  const isQueued = game.currentState === GameState.QUEUED;
  const isLocal = game.currentState === GameState.LOCAL;
  const isDownloading = game.currentState === GameState.DOWNLOADING;
  const isUploading = game.currentState === GameState.UPLOADING;
  const isMounting = game.currentState === GameState.MOUNTING;
  const isRunning = game.currentState === GameState.RUNNING;
  const isMounted = game.currentState === GameState.MOUNTED;
  const isSyncing = game.currentState === GameState.SYNCING;
  const isShared = !!game.friend_library_id;

  return (
    <div
      onClick={() => onSelect && onSelect(game)}
      className="relative group w-full bg-gvault-card shadow-xl transition-all duration-300 hover:shadow-2xl hover:scale-105 hover:z-50 cursor-pointer [clip-path:polygon(0_0,100%_0,100%_95%,95%_100%,0%_100%)] border border-transparent hover:border-gvault-accent flex flex-col"
    >
      <div className="absolute inset-0 border-[1px] border-gvault-ornate/40 group-hover:border-gvault-ornate pointer-events-none z-10 transition-colors duration-300" />
      <div className="aspect-[3/4] w-full overflow-hidden relative bg-black/80">
        <img
          src={game.assets?.cover || "https://via.placeholder.com/600x900?text=No+Cover"}
          alt={game.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-all duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-100" />
        
        {!isShared && (
          <Tooltip content="Editar metadata">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAction("edit", game);
              }}
              className="w-8 h-8 flex items-center justify-center bg-black/80 border border-gvault-ornate/50 hover:bg-gvault-accent hover:border-white text-white opacity-0 group-hover:opacity-100 transition-all duration-300 font-bold [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-lg"
            >
              ⋮
            </button>
          </Tooltip>
        )}

        {ownerPhoto && (
          <div className="absolute top-3 left-3 z-20">
            <Tooltip content={`Juego de ${ownerName || "un amigo"}`}>
              <img
                src={ownerPhoto}
                alt={ownerName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-none border-[1px] border-gvault-ornate shadow-[0_0_10px_rgba(197,160,89,0.5)] [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] object-cover"
              />
            </Tooltip>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1 relative z-20 bg-gradient-to-t from-gvault-card to-black">
        <div>
          <h3 className="text-lg font-display font-bold text-white truncate drop-shadow-md tracking-wide">
            {game.title}
          </h3>
          <p className="text-[10px] font-semibold text-gvault-ornate truncate uppercase tracking-widest">
            {game.developer}
          </p>
        </div>

        <div className="flex gap-2 text-[10px] text-slate-400 mt-auto uppercase tracking-widest font-black">
          {isShared ? (
            game.metadata.playtime_seconds ? (
              <span className="flex items-center">
                <svg className="w-3 h-3 text-gvault-accent mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="6" width="20" height="12" rx="2" />
                  <path d="M6 12h4" />
                  <path d="M8 10v4" />
                  <path d="M15 11h.01" />
                  <path d="M18 11h.01" />
                  <path d="M15 13h.01" />
                  <path d="M18 13h.01" />
                </svg>{" "}
                {Math.round(game.metadata.playtime_seconds / 3600)} HRS
              </span>
            ) : null
          ) : game.metadata.playtime_seconds ? (
            <span className="flex items-center">
              <svg className="w-3 h-3 text-gvault-accent mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>{" "}
              {Math.round(game.metadata.playtime_seconds / 3600)} HRS
            </span>
          ) : (
            <span className="flex items-center">
              <svg className="w-3 h-3 text-gvault-accent mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>{" "}
              {game.metadata.date_added ? new Date(game.metadata.date_added).toLocaleDateString() : "NUEVO"}
            </span>
          )}
        </div>

        <div className="mt-2 flex gap-2 h-10">
          {isCloud && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); onAction("download", game); }}
                className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-white text-black hover:bg-gvault-accent hover:text-white [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] flex items-center justify-center"
              >
                Instalar ({game.metadata?.compressed_size_gb || "?"}GB)
              </button>
              {!isShared && (
                <Tooltip content="Borrar de la nube">
                  <button
                    onClick={(e) => { e.stopPropagation(); onAction("delete_cloud", game); }}
                    className="w-16 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-accent text-gvault-ornate hover:text-white [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                </Tooltip>
              )}
            </>
          )}

          {isQueued && (
            <button disabled className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-slate-800 text-slate-500 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] cursor-wait">
              En Cola...
            </button>
          )}

          {isDownloading && (
            <>
              <button disabled className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-white text-black [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] cursor-wait relative overflow-hidden">
                <div className="absolute inset-0 bg-gvault-accent/20" style={{ width: `${game.downloadProgress || 0}%` }} />
                <span className="relative z-10">Descargando... {game.downloadProgress || 0}%</span>
              </button>
              <Tooltip content="Cancelar Descarga">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("cancel_transfer", game); }}
                  className="w-12 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-accent text-gvault-ornate hover:text-white [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  </svg>
                </button>
              </Tooltip>
            </>
          )}

          {isUploading && (
            <>
              <button disabled className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-white text-black [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] cursor-wait relative overflow-hidden">
                <div className="absolute inset-0 bg-gvault-accent/20" style={{ width: `${game.downloadProgress || 0}%` }} />
                <span className="relative z-10">Subiendo... {game.downloadProgress || 0}%</span>
              </button>
              <Tooltip content="Cancelar Subida">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("cancel_transfer", game); }}
                  className="w-12 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-accent text-gvault-ornate hover:text-white [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  </svg>
                </button>
              </Tooltip>
            </>
          )}

          {isSyncing && (
            <button disabled className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-slate-800 text-slate-400 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] cursor-wait flex items-center justify-center gap-2">
              <svg className="w-4 h-4 animate-spin text-gvault-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              PROCESANDO...
            </button>
          )}

          {isLocal && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); onAction("play", game); }}
                className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(229,26,34,0.4)] transition-all duration-300 bg-gvault-accent hover:bg-white text-white hover:text-black [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] flex items-center justify-center"
              >
                Jugar
              </button>
              <Tooltip content="Montar disco">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("mount", game); }}
                  className="w-12 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-ornate text-gvault-ornate hover:text-black [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </button>
              </Tooltip>
              <Tooltip content="Borrar del disco">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("delete", game); }}
                  className="w-12 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-accent text-gvault-ornate hover:text-white [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </Tooltip>
            </>
          )}

          {isMounting && (
            <button disabled className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-slate-800 text-slate-500 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] cursor-wait">
              Preparando...
            </button>
          )}

          {isMounted && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); onAction("play", game); }}
                className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-[0_0_15px_rgba(229,26,34,0.4)] transition-all duration-300 bg-gvault-accent hover:bg-white text-white hover:text-black [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] flex items-center justify-center"
              >
                Jugar
              </button>
              <Tooltip content="Configurar">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("config", game); }}
                  className="w-16 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-white text-gvault-ornate hover:text-black [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </button>
              </Tooltip>
              <Tooltip content="Desmontar">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("unmount", game); }}
                  className="w-12 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-accent text-gvault-ornate hover:text-white [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </Tooltip>
            </>
          )}

          {isRunning && (
            <>
              <button disabled className="flex-1 text-[11px] font-black uppercase tracking-widest shadow-lg transition-all duration-300 bg-gvault-accent text-white [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] flex items-center justify-center opacity-70 animate-pulse">
                Jugando...
              </button>
              <Tooltip content="Forzar Cierre">
                <button
                  onClick={(e) => { e.stopPropagation(); onAction("stop", game); }}
                  className="w-12 flex-shrink-0 text-[11px] font-black shadow-lg transition-all duration-300 bg-black border border-gvault-ornate/50 hover:bg-gvault-accent text-gvault-ornate hover:text-white [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] flex items-center justify-center"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  </svg>
                </button>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Card;
