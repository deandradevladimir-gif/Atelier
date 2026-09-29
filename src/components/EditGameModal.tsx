import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { useConfirm } from '../contexts/ConfirmContext';
import { GameUIState } from '../types/game';

interface EditGameModalProps {
  game: GameUIState;
  installDir: string;
  sgdbApiKey?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const EditGameModal: React.FC<EditGameModalProps> = ({ game, installDir, sgdbApiKey, onClose, onSuccess }) => {
  const confirm = useConfirm();
  const { t, i18n } = useTranslation();
  const [title, setTitle] = useState(game.title);
  const [developer, setDeveloper] = useState(game.developer);
  const [genres, setGenres] = useState<Set<string>>(new Set(game.metadata.genres || []));
  const [steamAppId, setSteamAppId] = useState(game.metadata.steam_appid || '');
  const [banner, setBanner] = useState(game.assets?.banner || '');
  const [cover, setCover] = useState(game.assets?.cover || '');
  const [logo, setLogo] = useState(game.assets?.logo || '');
  const [unlockedAchievements, setUnlockedAchievements] = useState<Set<string>>(new Set(game.metadata.unlocked_achievements || []));
  const [availableAchievements, setAvailableAchievements] = useState<any[]>([]);
  const [useGoldberg, setUseGoldberg] = useState(game.metadata.use_goldberg || false);
  const [executablePath, setExecutablePath] = useState(game.metadata.executable_path || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncingPrefix, setIsSyncingPrefix] = useState(false);

  useEffect(() => {
    if (steamAppId) {
      invoke<string>('fetch_steam_achievements', { appid: steamAppId, lang: i18n.language })
        .then(res => setAvailableAchievements(JSON.parse(res)))
        .catch(console.error);
    } else {
      setAvailableAchievements([]);
    }
  }, [steamAppId]);

  const searchSteam = async () => {
    if (!title) { alert('Por favor ingresa un título para buscar en Steam.'); return; }
    try {
      const res = await invoke<string>('search_steam_game', { title, lang: i18n.language });
      const data = JSON.parse(res);
      if (data.items && data.items.length > 0) {
        const appId = data.items[0].id;
        setSteamAppId(appId.toString());
        setBanner(`https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_hero.jpg`);
        setCover(`https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900_2x.jpg`);
        setLogo(`https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/logo.png`);
      } else {
        alert('No se encontró el juego en Steam.');
      }
    } catch {
      alert('Error al buscar en Steam.');
    }
  };

  const searchSteamGridDB = async () => {
    if (!title) { alert('Por favor ingresa un título para buscar.'); return; }
    if (!sgdbApiKey) { alert('Necesitas configurar tu API Key de SteamGridDB en la configuración primero.'); return; }
    try {
      const res = await invoke<string>('search_steamgriddb', { title, apiKey: sgdbApiKey });
      const data = JSON.parse(res);
      if (data.success) {
        setCover(data.cover);
        setBanner(data.banner);
        setLogo(data.logo);
      } else {
        alert('No se encontraron resultados en SteamGridDB.');
      }
    } catch (e) {
      alert('Error al buscar en SteamGridDB: ' + e);
    }
  };

  const handleSave = async () => {
    if (!title) { alert('El título es obligatorio.'); return; }
    setIsSaving(true);
    try {
      const result = await invoke<string>('edit_game_metadata', {
        installDir,
        gameId: game.id,
        title,
        developer: developer || 'Desconocido',
        banner: banner || 'https://via.placeholder.com/1920x1080?text=No+Banner',
        cover: cover || 'https://via.placeholder.com/600x900?text=No+Cover',
        logo: logo || 'https://via.placeholder.com/800x400?text=No+Logo',
        genres: Array.from(genres),
        steamAppid: steamAppId,
        unlockedAchievements: Array.from(unlockedAchievements),
        useGoldberg,
        executablePath,
      });
      
      if (result) {
        alert('AVISO:\n' + result);
      }
      
      onSuccess();
    } catch (e) {
      alert('Error crítico al guardar: ' + e);
      setIsSaving(false);
    }
  };

  const syncCloudPrefix = async () => {
    const confirmed = await confirm({ title: "Confirmar Subida", message: '¿Estás seguro de sobrescribir el Prefix de la nube con tu versión local? Esto actualizará la configuración de Wine (incluyendo Winetricks y Partidas Guardadas) para todos los que descarguen este juego en el futuro.' });
    if (!confirmed) return;
    setIsSyncingPrefix(true);
    try {
      await invoke('sync_cloud_prefix', { installDir, gameId: game.id });
      alert('¡Prefix subido a la nube con éxito! Ahora cualquier descarga futura de este juego incluirá tus arreglos locales.');
    } catch (e) {
      alert('Error subiendo el prefix: ' + e);
    } finally {
      setIsSyncingPrefix(false);
    }
  };

  const repackAndUploadBaseGame = async () => {
    try {
      const dir = await open({ directory: true, multiple: false, title: 'Selecciona la carpeta raíz del juego limpio instalado' });
      if (!dir) return;
      const confirmed = await confirm({ title: "Confirmar Reempaquetado", message: '¿Estás seguro de que quieres comprimir esta carpeta y sobrescribir el archivo de juego base en la nube? Esto iniciará un proceso largo en segundo plano.' });
      if (!confirmed) return;
      invoke('repack_and_upload_base_game', { sourceDir: dir, gameId: game.id, installDir })
        .catch(e => console.error('Error en subida de juego base:', e));
      onClose();
    } catch (e) {
      console.error(e);
      alert('Error seleccionando la carpeta: ' + e);
    }
  };

  const toggleGenre = (genre: string) => {
    setGenres(prev => {
      const next = new Set(prev);
      if (next.has(genre)) next.delete(genre);
      else next.add(genre);
      return next;
    });
  };

  const toggleAchievement = (id: string) => {
    setUnlockedAchievements(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const GENRE_OPTIONS = ['Acción', 'Aventura', 'RPG', 'Estrategia', 'Simulación', 'Deportes', 'Carreras', 'Plataformas', 'Puzzle', 'Terror', 'Indie', 'Multijugador'];

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[200] backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(197,160,89,0.15)] flex flex-col max-h-[90vh]">
        <div className="p-6 border-b-[2px] border-gvault-ornate/40 flex justify-between items-center relative">
          <div className="absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50" />
          <div>
            <h2 className="text-3xl font-black font-display text-white uppercase tracking-[0.2em] drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
              EDITAR METADATA
            </h2>
            <p className="text-[11px] text-gvault-ornate mt-1 font-mono uppercase tracking-widest">{game.title}</p>
          </div>
          <button onClick={onClose} className="text-gvault-ornate hover:text-white text-2xl transition-colors font-bold">×</button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8 bg-black/50">
          {isSaving ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-16 h-16 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin mb-6" />
              <p className="text-[12px] text-gvault-ornate uppercase tracking-widest font-black animate-pulse text-center">{t('edit_saving')}</p>
            </div>
          ) : (
            <div className="space-y-8">
              
              <div className="border border-gvault-ornate/40 p-5 relative space-y-4">
                <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                <div className="flex justify-between items-center">
                  <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px]">{t('edit_main_data')}</h3>
                  <div className="flex gap-2">
                    <button onClick={searchSteamGridDB} className="px-3 py-1 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
                      SGDB
                    </button>
                    <button onClick={searchSteam} className="px-3 py-1 bg-[#111] border-[1px] border-[#3b82f6]/50 hover:bg-[#3b82f6] hover:text-white text-[#3b82f6] font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
                      STEAM
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[10px] font-bold text-[#8e9bb0] uppercase tracking-wider mb-2">{t('edit_game_title')}</label>
                    <input
                      type="text" value={title} onChange={e => setTitle(e.target.value)}
                      className="w-full bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[10px] font-bold text-[#8e9bb0] uppercase tracking-wider mb-2">{t('edit_developer')}</label>
                    <input
                      type="text" value={developer} onChange={e => setDeveloper(e.target.value)}
                      className="w-full bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[10px] font-bold text-[#8e9bb0] uppercase tracking-wider mb-2">{t('edit_steamid')}</label>
                    <input
                      type="text" value={steamAppId} onChange={e => setSteamAppId(e.target.value)}
                      placeholder="Ex: 292030"
                      className="w-full bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[10px] font-bold text-[#8e9bb0] uppercase tracking-wider mb-2">{t('edit_exe')}</label>
                    <input
                      type="text" value={executablePath} onChange={e => setExecutablePath(e.target.value)}
                      placeholder="Ex: bin/Game.exe"
                      className="w-full bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="border border-gvault-ornate/40 p-5 relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-4">{t('edit_images')}</h3>
                <div className="space-y-4">
                  {[
                    { label: 'BANNER (HERO)', value: banner, set: setBanner },
                    { label: 'COVER (600x900)', value: cover, set: setCover },
                    { label: 'LOGO', value: logo, set: setLogo },
                  ].map(({ label, value, set }) => (
                    <div key={label}>
                      <label className="block text-[10px] font-bold text-[#8e9bb0] uppercase tracking-wider mb-2">{label}</label>
                      <input
                        type="text" value={value} onChange={e => set(e.target.value)}
                        className="w-full bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[10px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-gvault-ornate/40 p-5 relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-4">{t('edit_genres')}</h3>
                <div className="flex flex-wrap gap-3">
                  {GENRE_OPTIONS.map(g => (
                    <button
                      key={g} onClick={() => toggleGenre(g)}
                      className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] border-[1px] ${genres.has(g) ? 'bg-gvault-accent border-gvault-accent text-white' : 'bg-[#111] border-gvault-ornate/30 text-gvault-ornate/60 hover:border-gvault-ornate hover:text-gvault-ornate'}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {availableAchievements.length > 0 && (
                <div className="border border-gvault-ornate/40 p-5 relative">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                  <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-4">{t('edit_achievements')} ({unlockedAchievements.size}/{availableAchievements.length})</h3>
                  <div className="max-h-40 overflow-y-auto space-y-2 custom-scrollbar pr-2">
                    {availableAchievements.map((ach: any) => {
                      const isUnlocked = unlockedAchievements.has(ach.name);
                      return (
                        <div key={ach.name} className="flex items-center gap-4 py-2 border-b-[1px] border-gvault-ornate/10 hover:bg-white/5 transition-colors px-2">
                          <label className="flex items-center cursor-pointer relative shrink-0">
                            <input type="checkbox" checked={isUnlocked} onChange={() => toggleAchievement(ach.name)} className="peer sr-only" />
                            <div className="w-4 h-4 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center">
                              {isUnlocked && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                            </div>
                          </label>
                          {ach.icon && (
                            <img src={ach.icon} alt={ach.name} className={`w-8 h-8 object-cover border-[1px] border-gvault-ornate/40 transition-all shrink-0 ${!isUnlocked ? 'grayscale opacity-50' : 'shadow-[0_0_8px_rgba(212,175,55,0.2)]'}`} />
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="text-[11px] text-[#d4d4d4] uppercase font-bold tracking-wider truncate">{ach.displayName || ach.name}</span>
                            {ach.description && <span className="text-[9px] text-[#8e9bb0] italic truncate" title={ach.description}>{ach.description}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="border border-[#ff4b4b]/40 p-5 relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4b4b]/50" />
                <h3 className="font-black text-[#ff4b4b] uppercase tracking-widest text-[11px] mb-4">{t('edit_advanced')}</h3>
                <div className="space-y-4">
                  <label className="flex items-center gap-4 p-4 border-[1px] border-gvault-ornate/30 bg-[#050505] cursor-pointer hover:border-gvault-ornate transition-colors">
                    <input type="checkbox" checked={useGoldberg} onChange={e => setUseGoldberg(e.target.checked)} className="peer sr-only" />
                    <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center">
                      {useGoldberg && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                    </div>
                    <div>
                      <div className="font-black tracking-widest text-white uppercase text-[11px]">{t('edit_goldberg')}</div>
                      <div className="text-[9px] text-[#8e9bb0] uppercase font-bold tracking-wider">{t('edit_goldberg_desc')}</div>
                    </div>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={syncCloudPrefix} disabled={isSyncingPrefix}
                      className="px-4 py-3 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] disabled:opacity-50"
                    >
                      {isSyncingPrefix ? t('edit_uploading') : t('edit_upload_prefix')}
                    </button>
                    <button
                      onClick={repackAndUploadBaseGame}
                      className="px-4 py-3 bg-[#3a0b0f] border-[1px] border-[#ff4b4b]/50 hover:bg-[#ff4b4b] hover:text-white text-[#ff4b4b] font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]"
                    >
                      REEMPAQUETAR JUEGO BASE
                    </button>
                  </div>
                </div>
              </div>

            </div>
          )}
        </div>
        
        {!isSaving && (
          <div className="mt-auto pt-6 border-t-[2px] border-gvault-ornate/40 flex justify-end gap-4 p-6 bg-black">
            <button onClick={onClose} className="px-10 py-3 bg-[#111] border-[2px] border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-ornate hover:text-black font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
              CANCELAR
            </button>
            <button onClick={handleSave} className="px-10 py-3 bg-gvault-accent text-white hover:bg-white hover:text-black font-black uppercase tracking-widest shadow-[0_0_15px_var(--color-gvault-accent)] transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
              GUARDAR CAMBIOS
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
