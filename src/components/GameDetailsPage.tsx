// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { ModsManagerModal } from './ModsManagerModal';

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

interface GameDetailsPageProps {
  game: any;
  onBack: () => void;
  onAction: (action: string, game: any) => void;
  onUpdateGame?: (game: any) => void;
  ownerPhoto?: string;
  ownerName?: string;
  isProcessing?: boolean;
}

const GameDetailsPage: React.FC<GameDetailsPageProps> = ({ game, onBack, onAction, onUpdateGame, ownerPhoto, ownerName, isProcessing }) => {
  const { t, i18n } = useTranslation();
  const [steamData, setSteamData] = useState<any>(null);
  const [currentMedia, setCurrentMedia] = useState<any>(null);
  const [failedMedia, setFailedMedia] = useState<Set<string>>(new Set());
  const [isLoadingSteam, setIsLoadingSteam] = useState(false);
  const [showExtras, setShowExtras] = useState(false); // Used for EditGameModal (cg) in original code
  const [isManuallyMounted, setIsManuallyMounted] = useState(false);
  const [steamFetchError, setSteamFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (game && (game.currentState === GameState.LOCAL || game.currentState === GameState.MOUNTED)) {
      invoke("is_game_mounted", { gameId: game.id })
        .then((mounted) => setIsManuallyMounted(mounted as boolean))
        .catch(console.error);
    }
  }, [game]);

  useEffect(() => {
    const rawAppid = game.metadata?.steam_appid;
    if (rawAppid) {
      const appid = rawAppid.toString().trim();
      setIsLoadingSteam(true);
      setSteamFetchError(null);
      invoke("fetch_steam_app_details", { appid, lang: i18n.language })
        .then((res: any) => {
          try {
            const parsed = JSON.parse(res);
            // Steam might return the data under a different appid key than the one requested if there are redirects
            const firstApp = Object.values(parsed)[0] as any;
            const data = firstApp?.data;
            if (data) {
              setSteamData(data);
              if (data.movies && data.movies.length > 0) {
                const movie = data.movies[0];
                const url = movie.webm?.max || movie.mp4?.max || `https://video.akamai.steamstatic.com/store_trailers/${movie.id}/movie_max.mp4`;
                setCurrentMedia({ type: "video", url: url.replace("http://", "https://") });
              } else if (data.screenshots && data.screenshots.length > 0 && data.screenshots[0].path_full) {
                setCurrentMedia({ type: "image", url: data.screenshots[0].path_full.replace("http://", "https://") });
              }
            } else {
              setSteamFetchError(`Data empty. Raw response: ${res.substring(0, 150)}`);
            }
          } catch (e: any) {
            setSteamFetchError("Parse error: " + e.message + "\nRes: " + res.substring(0, 100));
          }
        })
        .catch((e: any) => {
          setSteamFetchError("Fetch error: " + e);
        })
        .finally(() => setIsLoadingSteam(false));
    } else {
      setSteamFetchError("No Steam AppID in game metadata");
    }
  }, [game]);

  const isLocalOrMounted = game.currentState === GameState.LOCAL || game.currentState === GameState.MOUNTED || game.currentState === GameState.RUNNING;
  const isCloud = game.currentState === GameState.CLOUD;
  const isDownloading = game.currentState === GameState.DOWNLOADING;
  const isQueued = game.currentState === GameState.QUEUED;
  const isRunning = game.currentState === GameState.RUNNING;
  const isSyncing = game.currentState === GameState.SYNCING;

  const handleMainAction = () => {
    if (isRunning) {
      onAction("stop", game);
    } else if (isLocalOrMounted) {
      onAction("play", game);
    } else if (isCloud) {
      onAction("download", game);
    }
  };

  const syncLutrisConfig = async () => {
    try {
      await invoke("sync_lutris_config", {
        installDir: game._installedDir || "",
        gameId: game.id,
        lutrisSlug: game.lutris_slug
      });
      alert(t("alert_lutris_success", {defaultValue: "¡Configuración de Lutris (YAML) subida exitosamente a la nube!"}));
    } catch (e) {
      console.error(e);
      alert(t("alert_lutris_error", {defaultValue: "Error al subir la configuración de Lutris: {{e}}", e}));
    }
  };

  const formatPlaytime = (seconds: number) => `${(seconds / 3600).toFixed(1)} hrs`;

  const mediaList: any[] = [];
  if (steamData?.movies) {
    steamData.movies.forEach((m: any) => {
      const url = m.webm?.max || m.mp4?.max || `https://video.akamai.steamstatic.com/store_trailers/${m.id}/movie_max.mp4`;
      mediaList.push({
        type: "video",
        url: url.replace("http://", "https://"),
        thumb: m.thumbnail?.replace("http://", "https://")
      });
    });
  }
  if (steamData?.screenshots) {
    steamData.screenshots.forEach((s: any) => {
      if (s.path_full) {
        mediaList.push({
          type: "image",
          url: s.path_full.replace("http://", "https://"),
          thumb: s.path_thumbnail?.replace("http://", "https://") || s.path_full.replace("http://", "https://")
        });
      }
    });
  }

  const validMedia = mediaList.filter(m => !failedMedia.has(m.url));

  const prevMedia = () => {
    if (validMedia.length === 0 || !currentMedia) return;
    const idx = validMedia.findIndex(m => m.url === currentMedia.url);
    if (idx > 0) setCurrentMedia({ type: validMedia[idx - 1].type, url: validMedia[idx - 1].url });
    else setCurrentMedia({ type: validMedia[validMedia.length - 1].type, url: validMedia[validMedia.length - 1].url });
  };

  const nextMedia = () => {
    if (validMedia.length === 0 || !currentMedia) return;
    const idx = validMedia.findIndex(m => m.url === currentMedia.url);
    if (idx !== -1 && idx < validMedia.length - 1) setCurrentMedia({ type: validMedia[idx + 1].type, url: validMedia[idx + 1].url });
    else setCurrentMedia({ type: validMedia[0].type, url: validMedia[0].url });
  };

  const renderMediaCarousel = () => {
    if (validMedia.length === 0) return null;
    return (
      <div className="flex gap-2 mt-4 overflow-x-auto pb-2 custom-scrollbar">
        {validMedia.map((m, i) => (
          <button
            key={i}
            onClick={() => setCurrentMedia({ type: m.type, url: m.url })}
            className={`flex-shrink-0 w-32 h-20 rounded border-2 transition-all overflow-hidden relative ${currentMedia?.url === m.url ? "border-sky-400 scale-105" : "border-transparent opacity-60 hover:opacity-100"}`}
          >
            {m.type === "video" ? (
              <div className="w-full h-full relative group/vid">
                {m.thumb ? (
                  <img
                    src={m.thumb}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={() => setFailedMedia(prev => new Set(prev).add(m.url))}
                  />
                ) : (
                  <div className="w-full h-full bg-slate-900" />
                )}
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover/vid:bg-black/20 transition-colors">
                  <svg className="w-8 h-8 text-white/90 drop-shadow-lg" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            ) : (
              <img
                src={m.thumb}
                alt=""
                className="w-full h-full object-cover"
                onError={() => setFailedMedia(prev => new Set(prev).add(m.url))}
              />
            )}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col relative overflow-hidden bg-gvault-dark text-slate-200">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20 blur-2xl scale-110"
        style={{ backgroundImage: `url(${game.assets?.banner || game.assets?.cover})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-gvault-dark/60 via-black/80 to-black" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-50 pointer-events-none" />

      <div className="relative z-10 px-8 py-6 flex items-center justify-between border-b-2 border-gvault-ornate shadow-2xl bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-6">
          <button
            onClick={onBack}
            className="w-12 h-12 bg-white text-black hover:bg-gvault-accent hover:text-white transition-all duration-300 flex items-center justify-center [clip-path:polygon(20%_0%,100%_0,80%_100%,0%_100%)] shadow-lg hover:scale-110"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <div className="flex items-center gap-6">
            {game.assets?.logo ? (
              <img src={game.assets.logo} alt={game.title} className="h-16 object-contain drop-shadow-[0_2px_15px_rgba(0,0,0,0.8)]" />
            ) : (
              <h1 className="text-5xl font-black font-display text-white tracking-widest drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)] uppercase">
                {game.title}
              </h1>
            )}
          </div>
        </div>

        {ownerPhoto && (
          <div className="flex items-center gap-4 bg-gvault-card px-6 py-2 border-[1px] border-gvault-ornate shadow-[0_0_15px_rgba(197,160,89,0.2)] [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
            <span className="text-[11px] font-bold tracking-widest text-gvault-ornate uppercase">
              {t('vault_of', {name: ownerName})}
            </span>
            <img src={ownerPhoto} alt="" className="w-10 h-10 border border-gvault-ornate object-cover" />
          </div>
        )}
      </div>

      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6 w-full">
        <div className="max-w-[1400px] mx-auto flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0">
            <div className="aspect-video bg-black/80 rounded-xl overflow-hidden shadow-2xl border border-white/5 relative">
              {currentMedia?.type === "video" ? (
                <video
                  src={currentMedia.url}
                  controls
                  controlsList="nofullscreen nodownload"
                  disablePictureInPicture
                  autoPlay
                  className="w-full h-full object-contain"
                  onLoadStart={(e) => {
                    const el = e.currentTarget;
                    el.dataset.timeoutId = window.setTimeout(() => {
                      if (el.readyState < 3) {
                        console.warn("Video timeout (10s), hiding it:", currentMedia.url);
                        setFailedMedia(prev => new Set(prev).add(currentMedia.url));
                        if (steamData?.screenshots && steamData.screenshots.length > 0) {
                          setCurrentMedia({ type: "image", url: steamData.screenshots[0].path_full?.replace("http://", "https://") || "" });
                        } else {
                          setCurrentMedia({ type: "image", url: game.assets?.banner || game.assets?.cover || "" });
                        }
                      }
                    }, 10000).toString();
                  }}
                  onCanPlay={(e) => {
                    const tid = e.currentTarget.dataset.timeoutId;
                    if (tid) clearTimeout(parseInt(tid));
                  }}
                  onError={() => {
                    console.error("Video failed to load, hiding it:", currentMedia.url);
                    setFailedMedia(prev => new Set(prev).add(currentMedia.url));
                    if (steamData?.screenshots && steamData.screenshots.length > 0) {
                      setCurrentMedia({ type: "image", url: steamData.screenshots[0].path_full?.replace("http://", "https://") || "" });
                    } else {
                      setCurrentMedia({ type: "image", url: game.assets?.banner || game.assets?.cover || "" });
                    }
                  }}
                />
              ) : currentMedia?.type === "image" ? (
                <img src={currentMedia.url} className="w-full h-full object-contain" alt="" />
              ) : (
                <img src={game.assets?.banner || game.assets?.cover} className="w-full h-full object-cover" alt="" />
              )}

              {validMedia.length > 1 && (
                <>
                  <button
                    onClick={prevMedia}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/60 hover:bg-black/90 rounded-full flex items-center justify-center text-white opacity-0 hover:opacity-100 transition-opacity"
                    style={{ opacity: 0.8 }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                  </button>
                  <button
                    onClick={nextMedia}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/60 hover:bg-black/90 rounded-full flex items-center justify-center text-white opacity-0 hover:opacity-100 transition-opacity"
                    style={{ opacity: 0.8 }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </>
              )}

              {isLoadingSteam && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <div className="animate-spin w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full" />
                </div>
              )}
            </div>

            {renderMediaCarousel()}
          </div>

          <div className="w-full lg:w-96 flex-shrink-0 flex flex-col gap-6">
            <div className="rounded-xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.8)] border-[1px] border-gvault-ornate/40 hidden lg:block relative group">
              <div className="absolute inset-0 bg-gvault-ornate opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none" />
              <img src={game.assets?.cover} alt={game.title} className="w-full aspect-[3/4] object-cover grayscale-[20%]" />
            </div>

            <div className="bg-black/60 p-6 border-[1px] border-gvault-ornate/40 shadow-xl relative">
              <div className="absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50" />
              <p className="text-slate-300 text-[11px] leading-relaxed mb-6 font-medium" dangerouslySetInnerHTML={{ __html: steamData?.short_description || "{t('game_in_vault')}" }} />
              {steamFetchError && (
                <div className="bg-red-500/20 text-red-300 text-xs p-2 rounded mb-6 border border-red-500/50">
                  ⚠️ Steam Sync Error: {steamFetchError}
                </div>
              )}
              
              <div className="space-y-3 text-[10px]">
                {steamData?.release_date?.date && (
                  <div className="flex">
                    <span className="w-32 text-gvault-ornate font-bold uppercase tracking-wider">{t('release_date')}</span>
                    <span className="text-white font-semibold">{steamData.release_date.date}</span>
                  </div>
                )}
                <div className="flex">
                  <span className="w-32 text-gvault-ornate font-bold uppercase tracking-wider">{t('developer')}</span>
                  <span className="text-white font-semibold">{steamData?.developers?.join(", ") || game.developer}</span>
                </div>
                {steamData?.publishers && (
                  <div className="flex">
                    <span className="w-32 text-gvault-ornate font-bold uppercase tracking-wider">{t('publisher')}</span>
                    <span className="text-white font-semibold">{steamData.publishers.join(", ")}</span>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                {game.metadata?.genres?.map((g: string) => (
                  <span key={g} className="px-3 py-1 bg-gvault-card border border-gvault-ornate/30 text-[10px] font-bold text-slate-300 uppercase tracking-widest [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
                    {g}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-black p-6 border-[2px] border-gvault-ornate flex flex-col gap-6 shadow-[0_0_30px_rgba(197,160,89,0.15)] relative">
              <div className="flex items-center justify-between text-[11px]">
                <div>
                  <div className="text-gvault-ornate uppercase tracking-widest text-[10px] font-black mb-1">{t('playtime')}</div>
                  <div className="text-3xl font-display font-black text-white">{formatPlaytime(game.metadata?.playtime_seconds || 0)}</div>
                </div>
                {game.metadata?.last_played && (
                  <div className="text-right">
                    <div className="text-gvault-ornate uppercase tracking-widest text-[10px] font-black mb-1">{t('last_played')}</div>
                    <div className="text-lg font-bold text-slate-300">{new Date(game.metadata.last_played).toLocaleDateString()}</div>
                  </div>
                )}
              </div>

              <button
                onClick={handleMainAction}
                className={`w-full py-5 font-black text-xl lg:text-3xl uppercase tracking-widest transition-all duration-300 shadow-2xl [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] relative overflow-hidden group
                  ${isLocalOrMounted && !isRunning && !isSyncing ? "bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)] hover:scale-105" : ""}
                  ${isRunning ? "bg-black border-[3px] border-gvault-accent text-gvault-accent animate-pulse" : ""}
                  ${isCloud && !isDownloading && !isQueued && !isSyncing ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:bg-gvault-accent hover:text-white hover:scale-105" : ""}
                  ${isDownloading || isQueued || isSyncing || isProcessing ? "bg-slate-800 text-slate-500 cursor-not-allowed flex items-center justify-center gap-4" : ""}
                `}
                disabled={isDownloading || isQueued || isSyncing || isProcessing}
              >
                <div className="absolute inset-0 bg-white/20 -translate-x-full group-hover:translate-x-full transition-transform duration-500 skew-x-12" />
                <span className="relative z-10 drop-shadow-md flex items-center justify-center w-full">
                  {(isSyncing || isProcessing) && (
                    <svg className="w-8 h-8 animate-spin text-gvault-accent mr-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  )}
                  {isProcessing ? t('processing') : isRunning ? t('stop') : isSyncing ? t('processing') : isLocalOrMounted ? t('play') : isDownloading ? t('downloading') : isQueued ? t('queued') : t('install')}
                </span>
              </button>

              {!game.friend_library_id && (
                <div className="flex flex-col gap-3 mt-2">
                  {isLocalOrMounted ? (
                    <div className="flex flex-col gap-3">
                      <div className="flex justify-between gap-3">
                        {game.category !== "emulator" && (
                          <button
                            onClick={() => onAction("config", game)}
                            className="flex-1 py-2 bg-gvault-card border border-gvault-ornate/50 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:text-gvault-ornate hover:bg-black transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                          >
                            {t('btn_settings')}
                          </button>
                        )}
                        {game.category !== "emulator" && (
                          <button
                            onClick={() => setShowExtras(true)}
                            className="flex-1 py-2 bg-gvault-card border border-gvault-ornate/50 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:text-gvault-ornate hover:bg-black transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                          >
                            {t('btn_extras')}
                          </button>
                        )}
                        <button
                          onClick={() => onAction("edit", game)}
                          className="flex-1 py-2 bg-gvault-card border border-gvault-ornate/50 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:text-white hover:bg-black transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                        >
                          {t('btn_edit')}
                        </button>
                      </div>
                      <div className="flex justify-between gap-2">
                        {game.category !== "emulator" && (
                          <button
                            onClick={syncLutrisConfig}
                            className="flex-1 py-2 bg-black border-[1px] border-gvault-ornate/50 text-[9px] font-black uppercase tracking-widest text-gvault-ornate hover:bg-gvault-ornate hover:text-black transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]"
                            title="Subir YAML de Lutris actualizado a G-Vault"
                          >
                            {t('btn_sync_lutris')}
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            try {
                              if (isManuallyMounted) {
                                await invoke("unmount_game", {
                                  installDir: game._installedDir || "",
                                  gameId: game.id
                                });
                                setIsManuallyMounted(false);
                              } else {
                                await invoke("mount_game", {
                                  installDir: game._installedDir || "",
                                  gameId: game.id,
                                  enabledMods: game._enabledMods || []
                                });
                                setIsManuallyMounted(true);
                              }
                            } catch (e) {
                              console.error(e);
                            }
                          }}
                          className={`flex-1 py-2 border-[1px] text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${isManuallyMounted ? "bg-gvault-accent text-white border-gvault-accent hover:bg-black hover:text-gvault-accent" : "bg-black border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-ornate hover:text-black"}`}
                        >
                          {isManuallyMounted ? t('unmount_disk') : t('mount_disk')}
                        </button>
                        <button
                          onClick={() => onAction("delete", game)}
                          disabled={isRunning}
                          className={`flex-1 py-2 border-[1px] border-red-900 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${isRunning ? "bg-black text-red-900 cursor-not-allowed" : "bg-black text-red-500 hover:bg-red-600 hover:text-white"}`}
                        >
                          {t('btn_uninstall')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => onAction("edit", game)}
                      className="w-full py-2 bg-gvault-card border border-gvault-ornate/50 text-[10px] font-bold uppercase tracking-widest text-slate-300 hover:text-white hover:bg-black transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]"
                    >
                      {t('btn_edit_info')}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showExtras && (
        <ModsManagerModal 
          game={game} 
          onClose={() => setShowExtras(false)} 
          onModsUpdated={(enabledMods) => {
            if (onUpdateGame) {
              onUpdateGame({ ...game, _enabledMods: enabledMods });
            }
          }}
        />
      )}
    </div>
  );
};

export default GameDetailsPage;
