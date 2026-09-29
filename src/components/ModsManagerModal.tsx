import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { useConfirm } from '../contexts/ConfirmContext';
import { GameUIState, TransferStats } from '../types/game';
import { useTranslation } from 'react-i18next';

interface ModsManagerModalProps {
  game: GameUIState;
  onClose: () => void;
  onModsUpdated: (enabledMods: string[]) => void;
}

interface ModInfo {
  name: string;
  is_local: boolean;
}

export const ModsManagerModal: React.FC<ModsManagerModalProps> = ({ game, onClose, onModsUpdated }) => {
  const confirm = useConfirm();
  const { t } = useTranslation();

  const [tab, setTab] = useState<'mods'|'gamepad'>('mods');
  const [availableMods, setAvailableMods] = useState<ModInfo[]>([]);
  const [enabledMods, setEnabledMods] = useState<string[]>(game.metadata.enabled_mods || []);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  
  const [dlModName, setDlModName] = useState<string | null>(null);
  const [uploadModName, setUploadModName] = useState('');
  const [gamepadMode, setGamepadMode] = useState('x360ce');
  const [gamepadName, setGamepadName] = useState('');

  useEffect(() => {
    fetchCloudMods();
    const unlisten = listen<TransferStats>('transfer_progress', event => {
      const stats = event.payload;
      if ((stats.game_id === uploadModName.trim() || stats.game_id === game.id) && stats.is_upload) {
        setProgressMsg(`${stats.text || 'Subiendo'} (${stats.progress.toFixed(1)}%)`);
      }
      if (stats.game_id === `mod_dl_${dlModName}` && !stats.is_upload) {
        console.log(`Downloading mod: ${stats.text || 'Descargando'} (${stats.progress.toFixed(1)}%)`);
      }
    });
    return () => {
      unlisten.then(f => f());
    };
  }, [uploadModName, game.id, dlModName]);

  const fetchCloudMods = async () => {
    try {
      setLoading(true);
      const mods = await invoke<ModInfo[]>('fetch_cloud_mods', { installDir: game._installedDir || '', gameId: game.id });
      setAvailableMods(mods);
    } catch (e) {
      console.error('Error fetching mods:', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleMod = (mod: string, isGamepad = false) => {
    let next = [...enabledMods];
    if (isGamepad) {
      next = next.filter(m => !m.startsWith('Gamepad_'));
      if (!enabledMods.includes(mod)) next.push(mod);
    } else {
      if (next.includes(mod)) next = next.filter(m => m !== mod);
      else next.push(mod);
    }
    setEnabledMods(next);
    onModsUpdated(next);
  };

  const uploadNewMod = async () => {
    if (uploadModName.trim()) {
      try {
        setIsProcessing(true);
        setProgressMsg('Iniciando...');
        await invoke('pack_and_upload_mod', { installDir: game._installedDir || '', gameId: game.id, modName: uploadModName.trim() });
        setUploadModName('');
        await fetchCloudMods();
      } catch (e) {
        console.error(e);
        alert(`Error al empaquetar mod: ${e}`);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const createGamepadConfig = async () => {
    if (gamepadName.trim()) {
      try {
        setIsProcessing(true);
        setProgressMsg('Iniciando herramienta...');
        await invoke('create_gamepad_config', { installDir: game._installedDir || '', gameId: game.id, mode: gamepadMode, configName: gamepadName.trim().replace(/\s+/g, '_') });
        setGamepadName('');
        await fetchCloudMods();
      } catch (e) {
        console.error(e);
        alert(`Error al crear configuración: ${e}`);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const downloadCloudMod = async (modName: string) => {
    try {
      setDlModName(modName);
      console.log('Iniciando descarga...');
      await invoke('download_mod', { installDir: game._installedDir || '', gameId: game.id, modName });
      await fetchCloudMods();
    } catch (e) {
      console.error(e);
      alert(`Error al descargar mod: ${e}`);
    } finally {
      setDlModName(null);
    }
  };

  const deleteLocalMod = async (modName: string) => {
    const confirmed = await confirm({ title: "Borrar Mod", message: `¿Estás seguro de que quieres borrar el mod local "${modName}"?` });
    if (confirmed) {
      try {
        await invoke('delete_local_mod', { installDir: game._installedDir || '', gameId: game.id, modName });
        await fetchCloudMods();
      } catch (e) {
        alert(`Error al borrar mod local: ${e}`);
      }
    }
  };

  const deleteCloudMod = async (modName: string) => {
    const confirmed = await confirm({ title: "Borrar Mod de la Nube", message: `¿Estás seguro de que quieres borrar el mod "${modName}" de LA NUBE de forma permanente?` });
    if (confirmed) {
      try {
        setIsProcessing(true);
        setProgressMsg('Borrando de la nube...');
        await invoke('delete_cloud_mod', { gameId: game.id, modName });
        await fetchCloudMods();
      } catch (e) {
        alert(`Error al borrar mod de la nube: ${e}`);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[200] backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(197,160,89,0.15)] flex flex-col max-h-[90vh]">
        <div className="p-6 border-b-[2px] border-gvault-ornate/40 flex justify-between items-center relative">
          <div className="absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50" />
          <div>
            <h2 className="text-3xl font-black font-display text-white uppercase tracking-[0.2em] drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
              GESTOR DE EXTRAS
            </h2>
          </div>
          <button onClick={onClose} className="text-gvault-ornate hover:text-white text-2xl transition-colors font-bold">×</button>
        </div>

        <div className="flex border-b-[1px] border-gvault-ornate/30 px-6 pt-4 gap-4">
          <button onClick={() => setTab('mods')} className={`px-10 py-3 text-[11px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === 'mods' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-transparent text-gvault-ornate hover:bg-gvault-ornate/10'}`}>{t("mod_tab_mods")}</button>
          <button onClick={() => setTab('gamepad')} className={`px-10 py-3 text-[11px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === 'gamepad' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-transparent text-gvault-ornate hover:bg-gvault-ornate/10'}`}>{t("mod_tab_controllers")}</button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8 bg-black/50">
          {tab === 'mods' && (
            <>
              {loading ? (
                <div className="flex justify-center items-center py-12"><div className="animate-spin w-8 h-8 border-4 border-gvault-accent border-t-transparent rounded-full"/></div>
              ) : (
                <div className="space-y-8">
                  <div className="border border-gvault-ornate/40 p-5 relative">
                    <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                    <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-5">{t("mod_pack_title")}</h3>
                    <div className="flex gap-4 items-center">
                      <input 
                        type="text" 
                        value={uploadModName} 
                        onChange={e => setUploadModName(e.target.value)} 
                        placeholder={t("mod_name_placeholder")} 
                        className="flex-1 bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c]" 
                        disabled={isProcessing}
                      />
                      <button 
                        onClick={uploadNewMod} 
                        disabled={!uploadModName || isProcessing} 
                        className="px-6 py-3 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[10px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50"
                      >
                        {isProcessing ? 'PROCESANDO...' : 'SUBIR MOD'}
                      </button>
                    </div>
                    {isProcessing && <p className="text-[10px] text-gvault-accent mt-3 font-bold uppercase tracking-widest">{progressMsg}</p>}
                  </div>

                  <div className="border border-gvault-ornate/40 p-5 relative">
                    <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                    <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-5">{t("mod_cloud_title")}</h3>
                    <div className="space-y-3">
                      {availableMods.filter(m => !m.name.startsWith('Gamepad_')).length === 0 ? (
                        <p className="text-[#8e9bb0] text-[10px] uppercase font-bold tracking-wider">No hay mods guardados en la nube.</p>
                      ) : (
                        availableMods.map(modInfo => {
                          const isGamepad = modInfo.name.startsWith('Gamepad_');
                          if (isGamepad) return null;
                          const mod = modInfo.name;
                          const isEnabled = enabledMods.includes(mod);
                          return (
                            <div key={mod} className="flex items-center justify-between py-4 border-[1px] border-gvault-ornate/30 px-5 bg-[#050505]">
                              <div className="flex items-center gap-5">
                                <label className="flex items-center cursor-pointer relative">
                                  <input type="checkbox" checked={isEnabled} onChange={() => toggleMod(mod)} className="peer sr-only" />
                                  <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center">
                                    {isEnabled && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                                  </div>
                                </label>
                                <span className="text-[15px] font-black tracking-[0.2em] text-[#d4d4d4] uppercase">{mod}</span>
                                {!modInfo.is_local && (
                                  <span className="px-3 py-1 bg-[#3a0b0f] text-[#ff4b4b] border-[1px] border-[#ff4b4b]/30 text-[9px] font-black uppercase tracking-widest rounded-sm">
                                    NO DESCARGADO
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                {!modInfo.is_local ? (
                                  <button 
                                    onClick={() => downloadCloudMod(mod)} 
                                    className="px-4 py-2 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                                  >
                                    DESCARGAR
                                  </button>
                                ) : (
                                  <button 
                                    onClick={() => deleteLocalMod(mod)} 
                                    className="px-4 py-2 bg-[#111] border-[1px] border-orange-700/50 hover:bg-orange-700 hover:text-white text-orange-600 font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                                  >
                                    BORRAR LOCAL
                                  </button>
                                )}
                                <button 
                                  onClick={() => deleteCloudMod(mod)} 
                                  disabled={isProcessing}
                                  className="px-4 py-2 bg-[#111] border-[1px] border-red-700/50 hover:bg-red-700 hover:text-white text-red-600 font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50"
                                >
                                  BORRAR NUBE
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'gamepad' && (
            <div className="space-y-8">
              <div className="border border-gvault-ornate/40 p-5 relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-1">CREAR NUEVA CONFIGURACIÓN</h3>
                <p className="text-[10px] text-[#8e9bb0] uppercase tracking-wider font-bold mb-5">ADAPTA TU MANDO A ESTE JUEGO. SE GUARDARÁ EN LA NUBE PARA USARLA CUANDO QUIERAS.</p>
                
                <div className="flex gap-4 items-center">
                  <div className="flex-1 relative">
                    <select 
                      value={gamepadMode} 
                      onChange={e => setGamepadMode(e.target.value)} 
                      className="w-full bg-[#1a1a1a] appearance-none border-l-[2px] border-gvault-accent border-y-[1px] border-r-[1px] border-gvault-ornate/30 p-3 text-[12px] text-white outline-none cursor-pointer pr-10"
                    >
                      <option value="native" className="bg-[#1a1a1a] text-white">Nativo (Forzar Lutris/joy.cpl)</option>
                      <option value="x360ce" className="bg-[#1a1a1a] text-white">x360ce (Mandos Genéricos)</option>
                      <option value="antimicrox" className="bg-[#1a1a1a] text-white">AntiMicroX (Mapeo a Teclado)</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gvault-ornate">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                  </div>
                  
                  <input 
                    type="text" 
                    value={gamepadName} 
                    onChange={e => setGamepadName(e.target.value)} 
                    placeholder="Nombre (ej: Mando PS4)" 
                    className="flex-1 bg-transparent border-b-[1px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c]" 
                    disabled={isProcessing}
                  />
                  
                  <button 
                    onClick={createGamepadConfig} 
                    disabled={!gamepadName || isProcessing} 
                    className="px-6 py-3 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[10px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50"
                  >
                    GUARDAR
                  </button>
                </div>
                {isProcessing && <p className="text-[10px] text-gvault-accent mt-3 font-bold uppercase tracking-widest">{progressMsg}</p>}
              </div>

              <div className="border border-gvault-ornate/40 p-5 relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-5">CONFIGURACIONES EN LA NUBE</h3>
                <div className="space-y-3">
                  {availableMods.filter(m => m.name.startsWith('Gamepad_')).length === 0 ? (
                    <p className="text-[#8e9bb0] text-[10px] uppercase font-bold tracking-wider">No hay layouts guardados en la nube.</p>
                  ) : (
                    availableMods.filter(m => m.name.startsWith('Gamepad_')).map(modInfo => {
                      const mod = modInfo.name;
                      const isEnabled = enabledMods.includes(mod);
                      return (
                        <div key={mod} className="flex items-center justify-between py-3 border-b-[1px] border-gvault-ornate/20">
                          <div className="flex items-center gap-4">
                            <label className="flex items-center cursor-pointer relative">
                              <input type="checkbox" checked={isEnabled} onChange={() => toggleMod(mod, true)} className="peer sr-only" />
                              <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center">
                                {isEnabled && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                              </div>
                            </label>
                            <span className="text-[14px] font-black tracking-[0.2em] text-[#d4d4d4] uppercase">{mod.replace('Gamepad_', '')}</span>
                            {!modInfo.is_local && (
                              <span className="px-2 py-1 bg-[#3a0b0f] text-[#ff4b4b] border-[1px] border-[#ff4b4b]/30 text-[8px] font-black uppercase tracking-widest rounded-sm">
                                NO DESCARGADO
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {!modInfo.is_local ? (
                              <button 
                                onClick={() => downloadCloudMod(mod)} 
                                className="px-4 py-2 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                              >
                                DESCARGAR
                              </button>
                            ) : (
                              <button 
                                onClick={() => deleteLocalMod(mod)} 
                                className="px-4 py-2 bg-[#111] border-[1px] border-orange-700/50 hover:bg-orange-700 hover:text-white text-orange-600 font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                              >
                                BORRAR LOCAL
                              </button>
                            )}
                            <button 
                              onClick={() => deleteCloudMod(mod)} 
                              disabled={isProcessing}
                              className="px-4 py-2 bg-[#111] border-[1px] border-red-700/50 hover:bg-red-700 hover:text-white text-red-600 font-black text-[9px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50"
                            >
                              BORRAR NUBE
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="mt-auto pt-6 border-t-[2px] border-gvault-ornate/40 flex justify-end p-6 bg-black">
          <button onClick={onClose} className="px-10 py-3 bg-black border-[2px] border-gvault-ornate text-gvault-ornate hover:bg-gvault-ornate hover:text-black font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">{t("mod_close")}</button>
        </div>
      </div>
    </div>
  );
};
