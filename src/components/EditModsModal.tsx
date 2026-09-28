import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

interface EditModsModalProps {
  game: any;
  onClose: () => void;
  onModsUpdated: (mods: string[]) => void;
}

const EditModsModal: React.FC<EditModsModalProps> = ({ game, onClose, onModsUpdated }) => {
  const [tab, setTab] = useState("mods");
  const [cloudMods, setCloudMods] = useState<any[]>([]);
  const [enabledMods, setEnabledMods] = useState<string[]>(game.metadata?.enabled_mods || []);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStatus, setProcessStatus] = useState("");
  const [downloadingMod, setDownloadingMod] = useState<string | null>(null);
  const [downloadStatus, setDownloadStatus] = useState("");
  const [modNameInput, setModNameInput] = useState("");
  const [gamepadMode, setGamepadMode] = useState("x360ce");
  const [gamepadName, setGamepadName] = useState("");

  useEffect(() => {
    fetchMods();
    let unlisten: () => void;
    
    const setupListener = async () => {
      unlisten = await listen("transfer_progress", (event: any) => {
        const payload = event.payload;
        if ((payload.game_id === modNameInput.trim() || payload.game_id === game.id) && payload.is_upload) {
          setProcessStatus(`${payload.text || payload.status} (${payload.progress.toFixed(1)}%)`);
        }
        if (payload.game_id === `mod_dl_${downloadingMod}` && !payload.is_upload) {
          setDownloadStatus(`${payload.text || payload.status} (${payload.progress.toFixed(1)}%)`);
        }
      });
    };
    
    setupListener();
    return () => {
      if (unlisten) unlisten();
    };
  }, [modNameInput, game.id, downloadingMod]);

  const fetchMods = async () => {
    try {
      setIsLoading(true);
      const res = await invoke<any[]>("fetch_cloud_mods", { installDir: game._installedDir || "", gameId: game.id });
      setCloudMods(res);
    } catch (err) {
      console.error("Error fetching mods:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMod = (modName: string, isGamepad: boolean = false) => {
    let newEnabled = [...enabledMods];
    if (isGamepad) {
      newEnabled = newEnabled.filter(name => !name.startsWith("Gamepad_"));
      if (!enabledMods.includes(modName)) {
        newEnabled.push(modName);
      }
    } else {
      if (enabledMods.includes(modName)) {
        newEnabled = newEnabled.filter(name => name !== modName);
      } else {
        newEnabled.push(modName);
      }
    }
    setEnabledMods(newEnabled);
    onModsUpdated(newEnabled);
  };

  const packMod = async () => {
    if (modNameInput.trim()) {
      try {
        setIsProcessing(true);
        setProcessStatus("Iniciando...");
        await invoke("pack_and_upload_mod", { installDir: game._installedDir || "", gameId: game.id, modName: modNameInput.trim() });
        setModNameInput("");
        await fetchMods();
      } catch (err) {
        console.error("Error packing mod:", err);
        alert(`Error al empaquetar mod: ${err}`);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const createGamepad = async () => {
    if (gamepadName.trim()) {
      try {
        setIsProcessing(true);
        setProcessStatus("Iniciando herramienta...");
        await invoke("create_gamepad_config", { installDir: game._installedDir || "", gameId: game.id, mode: gamepadMode, configName: gamepadName.trim().replace(/\s+/g, "_") });
        setGamepadName("");
        await fetchMods();
      } catch (err) {
        console.error("Error creating gamepad:", err);
        alert(`Error al crear configuración: ${err}`);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const downloadMod = async (modName: string) => {
    try {
      setDownloadingMod(modName);
      setDownloadStatus("Iniciando descarga...");
      await invoke("download_mod", { installDir: game._installedDir || "", gameId: game.id, modName: modName });
      await fetchMods();
    } catch (err) {
      console.error("Error downloading mod:", err);
      alert(`Error al descargar mod: ${err}`);
    } finally {
      setDownloadingMod(null);
      setDownloadStatus("");
    }
  };

  const renderModItem = (mod: any, isGamepad: boolean = false) => {
    const isEnabled = enabledMods.includes(mod.name);
    const displayName = isGamepad ? mod.name.replace("Gamepad_", "") : mod.name;
    return (
      <div key={mod.name} className={`flex items-center justify-between p-4 transition-colors border-[2px] [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] ${isEnabled ? "bg-gvault-accent/20 border-gvault-accent text-white" : "bg-black/60 border-gvault-ornate/50 text-slate-300"}`}>
        <label className={`flex items-center gap-4 cursor-pointer flex-1 ${!mod.is_local && !isEnabled ? "opacity-50" : ""}`}>
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={() => toggleMod(mod.name, isGamepad)}
            disabled={!mod.is_local && !isEnabled}
            className="w-5 h-5 accent-gvault-accent bg-black border-gvault-ornate disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <span className="font-display font-black text-lg tracking-widest uppercase">{displayName}</span>
          {!mod.is_local && (
            <span className="text-[9px] bg-red-900/50 text-red-300 px-2 py-1 rounded font-bold tracking-widest uppercase border border-red-900">
              NO DESCARGADO
            </span>
          )}
        </label>
        {!mod.is_local && (
          <button
            onClick={() => downloadMod(mod.name)}
            disabled={downloadingMod !== null}
            className="bg-gvault-card border border-gvault-ornate/50 text-[10px] text-gvault-ornate hover:text-white hover:border-white px-4 py-2 font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50 min-w-[120px]"
          >
            {downloadingMod === mod.name ? downloadStatus : "DESCARGAR"}
          </button>
        )}
      </div>
    );
  };

  const regularMods = cloudMods.filter(m => !m.name.startsWith("Gamepad_"));
  const gamepadMods = cloudMods.filter(m => m.name.startsWith("Gamepad_"));

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate p-8 w-full max-w-2xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative max-h-[90vh] flex flex-col [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none" />
        
        <div className="flex justify-between items-center mb-6 border-b-2 border-gvault-ornate/50 pb-4 relative z-10">
          <h2 className="text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]">
            Gestor de Extras
          </h2>
          <button onClick={onClose} className="text-gvault-ornate hover:text-white transition-colors text-2xl font-black px-2">
            ×
          </button>
        </div>

        <div className="flex gap-4 mb-6 relative z-10 border-b-[1px] border-gvault-ornate/30 pb-4">
          <button
            onClick={() => setTab("mods")}
            className={`px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === "mods" ? "bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]" : "bg-black border-[2px] border-gvault-ornate/50 text-gvault-ornate hover:text-white"}`}
          >
            Mods
          </button>
          <button
            onClick={() => setTab("mandos")}
            className={`px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === "mandos" ? "bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]" : "bg-black border-[2px] border-gvault-ornate/50 text-gvault-ornate hover:text-white"}`}
          >
            Mandos
          </button>
        </div>

        <div className="space-y-8 overflow-y-auto custom-scrollbar pr-4 flex-1 relative z-10">
          {tab === "mods" && (
            <>
              <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Empaquetar modificaciones locales</h3>
                <div className="flex gap-4 mt-4">
                  <input
                    type="text"
                    placeholder="Nombre corto del Mod (ej: TexturasHD)"
                    value={modNameInput}
                    onChange={(e) => setModNameInput(e.target.value)}
                    className="flex-1 bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                  />
                  <button
                    onClick={packMod}
                    disabled={isProcessing || !modNameInput.trim()}
                    className="bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-8 py-3 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap min-w-[150px]"
                  >
                    {isProcessing && modNameInput.trim() ? processStatus : "SUBIR MOD"}
                  </button>
                </div>
              </div>

              <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Mods en la Nube</h3>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="w-10 h-10 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : regularMods.length === 0 ? (
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center py-4">No hay mods subidos.</p>
                ) : (
                  <div className="flex flex-col gap-3 max-h-48 overflow-y-auto custom-scrollbar">
                    {regularMods.map((m) => renderModItem(m))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === "mandos" && (
            <>
              <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Crear nueva configuración</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">Adapta tu mando a este juego. Se guardará en la nube para usarla cuando quieras.</p>
                <div className="flex flex-col gap-4">
                  <div className="flex gap-4">
                    <select
                      value={gamepadMode}
                      onChange={(e) => setGamepadMode(e.target.value)}
                      className="bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]"
                    >
                      <option value="wine">Nativo (Forzar Lutris/joy.cpl)</option>
                      <option value="x360ce">x360ce (Mandos Genéricos)</option>
                      <option value="antimicrox">AntiMicroX (Mapeo a Teclado)</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Nombre (ej: Mando PS4)"
                      value={gamepadName}
                      onChange={(e) => setGamepadName(e.target.value)}
                      className="flex-1 bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-display tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] placeholder-slate-600"
                    />
                  </div>
                  <button
                    onClick={createGamepad}
                    disabled={isProcessing || !gamepadName.trim()}
                    className="w-full bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-accent hover:text-white hover:border-transparent px-8 py-4 text-[10px] font-black uppercase tracking-widest transition-colors [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isProcessing && gamepadName.trim() ? processStatus : "INICIAR CONFIGURACIÓN Y GUARDAR"}
                  </button>
                </div>
              </div>

              <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]">
                <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Configuraciones en la Nube</h3>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="w-10 h-10 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : gamepadMods.length === 0 ? (
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest text-center py-4">No hay mandos configurados.</p>
                ) : (
                  <div className="flex flex-col gap-3 max-h-48 overflow-y-auto custom-scrollbar">
                    {gamepadMods.map((m) => renderModItem(m, true))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-4 mt-8 relative z-10 border-t-2 border-gvault-ornate/50 pt-6">
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="bg-black border-[2px] border-gvault-ornate text-gvault-ornate hover:bg-gvault-ornate hover:text-black px-10 py-4 text-[10px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-[0_0_15px_rgba(197,160,89,0.2)] hover:shadow-[0_0_25px_rgba(197,160,89,0.5)] disabled:opacity-50"
          >
            CERRAR
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditModsModal;
