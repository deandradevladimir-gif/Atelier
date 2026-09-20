import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { GameUIState, TransferStats } from '../types/game';

interface ModsManagerModalProps {
  game: GameUIState;
  onClose: () => void;
  onModsUpdated: (enabledMods: string[]) => void;
}

export const ModsManagerModal: React.FC<ModsManagerModalProps> = ({ game, onClose, onModsUpdated }) => {
  const [tab, setTab] = useState<'mods'|'gamepad'>('mods');
  const [availableMods, setAvailableMods] = useState<string[]>([]);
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
      const mods = await invoke<string[]>('fetch_cloud_mods', { installDir: game._installedDir || '', gameId: game.id });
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

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[200] backdrop-blur-sm">
      <div className="bg-gvault-card border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-700 bg-slate-800/50 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-white uppercase tracking-widest">Extras & Mods</h2>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">Gestor de Parches y Joysticks</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-2xl transition-colors">×</button>
        </div>

        <div className="flex border-b border-slate-700 bg-slate-800/30">
          <button onClick={() => setTab('mods')} className={`flex-1 py-3 text-[11px] font-bold uppercase tracking-wider ${tab === 'mods' ? 'text-gvault-accent border-b-2 border-gvault-accent bg-gvault-accent/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'}`}>Mods / Parches</button>
          <button onClick={() => setTab('gamepad')} className={`flex-1 py-3 text-[11px] font-bold uppercase tracking-wider ${tab === 'gamepad' ? 'text-gvault-accent border-b-2 border-gvault-accent bg-gvault-accent/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'}`}>Virtual Gamepad</button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">
          {tab === 'mods' && (
            <>
              {loading ? (
                <div className="flex justify-center items-center py-12"><div className="animate-spin w-8 h-8 border-4 border-gvault-accent border-t-transparent rounded-full"/></div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-slate-900/50 p-4 border border-slate-700 rounded-xl">
                    <h3 className="font-bold text-white mb-2 uppercase tracking-widest text-[10px]">Añadir Nuevo Mod</h3>
                    <div className="flex gap-2">
                      <input type="text" value={uploadModName} onChange={e => setUploadModName(e.target.value)} placeholder="Nombre del Mod (ej: HD_Textures)" className="flex-1 bg-slate-800 border border-slate-700 p-2 rounded text-[11px] text-white" disabled={isProcessing}/>
                      <button onClick={uploadNewMod} disabled={!uploadModName || isProcessing} className="px-4 py-2 bg-gvault-accent hover:bg-blue-600 text-white font-bold text-[10px] uppercase tracking-widest rounded disabled:opacity-50">{isProcessing ? 'Procesando...' : 'Empaquetar y Subir'}</button>
                    </div>
                    {isProcessing && <p className="text-[10px] text-gvault-accent mt-2">{progressMsg}</p>}
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-300 mb-3 uppercase tracking-widest text-[10px]">Mods Disponibles</h3>
                    {availableMods.length === 0 ? (
                      <p className="text-slate-500 text-[11px]">No hay mods disponibles para este juego.</p>
                    ) : (
                      <div className="space-y-2">
                        {availableMods.map(mod => {
                          const isGamepad = mod.startsWith('Gamepad_');
                          if (isGamepad) return null;
                          const isEnabled = enabledMods.includes(mod);
                          return (
                            <div key={mod} className="flex items-center justify-between p-3 bg-slate-800/40 border border-slate-700 rounded-lg">
                              <div className="flex items-center gap-3">
                                <input type="checkbox" checked={isEnabled} onChange={() => toggleMod(mod)} className="w-4 h-4 accent-gvault-accent" />
                                <span className="text-[11px] font-mono text-white">{mod}</span>
                              </div>
                              <button onClick={() => downloadCloudMod(mod)} className="text-[10px] text-slate-400 hover:text-white px-3 py-1 bg-slate-800 rounded">
                                Descargar
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'gamepad' && (
            <div className="space-y-6">
              <div className="bg-slate-900/50 p-4 border border-slate-700 rounded-xl space-y-4">
                <h3 className="font-bold text-white uppercase tracking-widest text-[10px]">Crear Configuración de Mando</h3>
                <p className="text-[10px] text-slate-400">Si el juego no detecta tu mando, puedes emular uno de Xbox 360 (x360ce) o usar un mapeador de teclado a mando.</p>
                
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-[11px] text-slate-300">
                    <input type="radio" checked={gamepadMode === 'x360ce'} onChange={() => setGamepadMode('x360ce')} className="accent-gvault-accent" />
                    x360ce (Emulador Xbox)
                  </label>
                </div>
                
                <div className="flex gap-2">
                  <input type="text" value={gamepadName} onChange={e => setGamepadName(e.target.value)} placeholder="Nombre para este layout (ej: Layout_Volante)" className="flex-1 bg-slate-800 border border-slate-700 p-2 rounded text-[11px] text-white" disabled={isProcessing}/>
                  <button onClick={createGamepadConfig} disabled={!gamepadName || isProcessing} className="px-4 py-2 bg-gvault-accent hover:bg-blue-600 text-white font-bold text-[10px] uppercase tracking-widest rounded disabled:opacity-50">Crear Layout</button>
                </div>
                {isProcessing && <p className="text-[10px] text-gvault-accent mt-2">{progressMsg}</p>}
              </div>

              <div>
                <h3 className="font-bold text-slate-300 mb-3 uppercase tracking-widest text-[10px]">Layouts Guardados</h3>
                <div className="space-y-2">
                  {availableMods.filter(m => m.startsWith('Gamepad_')).length === 0 ? (
                    <p className="text-slate-500 text-[11px]">No hay layouts guardados.</p>
                  ) : (
                    availableMods.filter(m => m.startsWith('Gamepad_')).map(mod => {
                      const isEnabled = enabledMods.includes(mod);
                      return (
                        <div key={mod} className="flex items-center justify-between p-3 bg-slate-800/40 border border-slate-700 rounded-lg">
                          <div className="flex items-center gap-3">
                            <input type="checkbox" checked={isEnabled} onChange={() => toggleMod(mod, true)} className="w-4 h-4 accent-gvault-accent" />
                            <span className="text-[11px] font-mono text-white">{mod.replace('Gamepad_', '')}</span>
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
        
        <div className="mt-auto pt-6 border-t-2 border-gvault-ornate/50 flex justify-end p-6 bg-slate-900/80">
          <button onClick={onClose} className="px-8 py-3 bg-gvault-accent hover:bg-white text-white hover:text-black font-black uppercase tracking-widest shadow-[0_0_20px_rgba(229,26,34,0.5)] transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">Cerrar</button>
        </div>
      </div>
    </div>
  );
};
