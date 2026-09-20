import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { confirm } from '@tauri-apps/plugin-dialog';
import { GameUIState } from '../types/game';

interface EditGameModalProps {
  game: GameUIState;
  installDir: string;
  sgdbApiKey?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const EditGameModal: React.FC<EditGameModalProps> = ({ game, installDir, sgdbApiKey, onClose, onSuccess }) => {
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
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncingPrefix, setIsSyncingPrefix] = useState(false);

  useEffect(() => {
    if (steamAppId) {
      invoke<string>('fetch_steam_achievements', { appid: steamAppId })
        .then(res => setAvailableAchievements(JSON.parse(res)))
        .catch(console.error);
    } else {
      setAvailableAchievements([]);
    }
  }, [steamAppId]);

  const searchSteam = async () => {
    if (!title) { alert('Por favor ingresa un título para buscar en Steam.'); return; }
    try {
      const res = await invoke<string>('search_steam_game', { title });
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
    if (!sgdbApiKey) { alert('Necesitas configurar tu API Key de SteamGridDB en la configuración (engranaje) primero.'); return; }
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
      await invoke('edit_game_metadata', {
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
      });
      onSuccess();
    } catch (e) {
      alert('Error al guardar: ' + e);
      setIsSaving(false);
    }
  };

  const syncCloudPrefix = async () => {
    const confirmed = await confirm(
      '¿Estás seguro de sobrescribir el Prefix de la nube con tu versión local? Esto actualizará la configuración de Wine (incluyendo Winetricks y Partidas Guardadas) para todos los que descarguen este juego en el futuro.',
      { title: 'Confirmar Subida', kind: 'warning' }
    );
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
      const confirmed = await confirm(
        '¿Estás seguro de que quieres comprimir esta carpeta y sobrescribir el archivo de juego base en la nube? Esto iniciará un proceso largo en segundo plano.',
        { title: 'Confirmar Reempaquetado', kind: 'warning' }
      );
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
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-gvault-card border border-slate-700 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
        <h2 className="text-2xl font-bold text-white mb-6">Editar Metadata del Juego</h2>

        {isSaving ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin mb-6" />
            <p className="text-lg text-slate-300 animate-pulse text-center">Guardando en Google Drive...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Title + Developer */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] text-slate-400">Título del Juego *</label>
                  <div className="flex gap-3">
                    <button onClick={searchSteamGridDB} className="text-[10px] text-gvault-accent font-black uppercase tracking-widest hover:text-white transition-colors">
                      Autocomplete SGDB
                    </button>
                    <button onClick={searchSteam} className="text-[10px] text-blue-400 font-black uppercase tracking-widest hover:text-white transition-colors">
                      Steam
                    </button>
                  </div>
                </div>
                <input
                  type="text" value={title} onChange={e => setTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:outline-none focus:border-gvault-accent"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[11px] text-slate-400 mb-1">Desarrollador</label>
                <input
                  type="text" value={developer} onChange={e => setDeveloper(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:outline-none focus:border-gvault-accent"
                />
              </div>
            </div>

            {/* Steam AppID */}
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Steam AppID</label>
              <input
                type="text" value={steamAppId} onChange={e => setSteamAppId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:outline-none focus:border-gvault-accent font-mono"
                placeholder="ej: 292030"
              />
            </div>

            {/* Use Goldberg */}
            <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700">
              <input
                type="checkbox" id="goldberg" checked={useGoldberg} onChange={e => setUseGoldberg(e.target.checked)}
                className="w-4 h-4 accent-gvault-accent"
              />
              <label htmlFor="goldberg" className="text-[11px] text-slate-300 cursor-pointer">
                Usar Goldberg Emulator (Steam multi-local)
              </label>
            </div>

            {/* Image URLs */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-bold text-slate-300 uppercase tracking-widest">Imágenes</h3>
              {[
                { label: 'Banner (Hero)', value: banner, set: setBanner },
                { label: 'Cover (600x900)', value: cover, set: setCover },
                { label: 'Logo', value: logo, set: setLogo },
              ].map(({ label, value, set }) => (
                <div key={label}>
                  <label className="block text-[10px] text-slate-500 mb-1">{label}</label>
                  <input
                    type="text" value={value} onChange={e => set(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-[11px] focus:outline-none focus:border-gvault-accent font-mono"
                  />
                </div>
              ))}
            </div>

            {/* Genres */}
            <div>
              <label className="block text-[11px] text-slate-400 mb-2">Géneros</label>
              <div className="flex flex-wrap gap-2">
                {GENRE_OPTIONS.map(g => (
                  <button
                    key={g} onClick={() => toggleGenre(g)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-colors ${genres.has(g) ? 'bg-gvault-accent text-white border-transparent' : 'border-slate-700 text-slate-400 hover:border-gvault-accent'}`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Achievements */}
            {availableAchievements.length > 0 && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-2">Logros Desbloqueados ({unlockedAchievements.size}/{availableAchievements.length})</label>
                <div className="max-h-40 overflow-y-auto space-y-1 custom-scrollbar pr-1">
                  {availableAchievements.map((ach: any) => (
                    <div key={ach.name} className="flex items-center gap-2">
                      <input
                        type="checkbox" checked={unlockedAchievements.has(ach.name)}
                        onChange={() => toggleAchievement(ach.name)}
                        className="accent-gvault-accent"
                      />
                      <span className="text-[10px] text-slate-300">{ach.displayName || ach.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Wine/Prefix actions */}
            <div className="border-t border-slate-700 pt-4 space-y-2">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Acciones Avanzadas (Wine)</h3>
              <button
                onClick={syncCloudPrefix} disabled={isSyncingPrefix}
                className="w-full text-left px-4 py-2 rounded-lg border border-slate-700 text-[11px] text-slate-300 hover:bg-slate-700 transition-colors disabled:opacity-50"
              >
                {isSyncingPrefix ? 'Subiendo Prefix...' : '☁️ Subir Prefix de Wine a la nube'}
              </button>
              <button
                onClick={repackAndUploadBaseGame}
                className="w-full text-left px-4 py-2 rounded-lg border border-amber-900/50 text-[11px] text-amber-400 hover:bg-amber-900/20 transition-colors"
              >
                📦 Reempaquetar y subir juego base a la nube
              </button>
            </div>
          </div>
        )}

        {!isSaving && (
          <div className="p-4 border-t border-slate-700 bg-slate-800/80 flex justify-end gap-3 mt-6 -mx-6 -mb-6 rounded-b-2xl">
            <button onClick={onClose} className="px-6 py-2 rounded-lg font-bold text-slate-300 hover:bg-slate-700 transition-colors">
              Cancelar
            </button>
            <button onClick={handleSave} className="px-6 py-2 rounded-lg font-bold bg-gvault-accent hover:bg-gvault-accent/90 text-white shadow-lg shadow-gvault-accent/20 transition-all">
              Guardar Cambios
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
