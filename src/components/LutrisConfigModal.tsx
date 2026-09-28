import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface LutrisConfigModalProps {
  gameId: string;
  lutrisSlug: string;
  installDir: string;
  onClose: () => void;
}

const LutrisConfigModal: React.FC<LutrisConfigModalProps> = ({ gameId, lutrisSlug, installDir, onClose }) => {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'wine' | 'system' | 'overrides'>('wine');

  // Wine toggles
  const [dxvk, setDxvk] = useState(true);
  const [vkd3d, setVkd3d] = useState(true);
  const [esync, setEsync] = useState(true);
  const [fsync, setFsync] = useState(true);

  const [args, setArgs] = useState("");
  const [envVars, setEnvVars] = useState<{ key: string, value: string }[]>([]);
  const [overrides, setOverrides] = useState<{ key: string, value: string }[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await invoke<string>("get_lutris_config", { lutrisSlug });
        const data = JSON.parse(res);
        setConfig(data);
        
        setDxvk(data?.wine?.dxvk ?? true);
        setVkd3d(data?.wine?.vkd3d ?? true);
        setEsync(data?.wine?.esync ?? true);
        setFsync(data?.wine?.fsync ?? true);
        setArgs(data?.game?.args ?? "");
        
        if (data?.system?.env) {
          setEnvVars(Object.entries(data.system.env).map(([k, v]) => ({ key: k, value: String(v) })));
        }
        if (data?.wine?.overrides) {
          setOverrides(Object.entries(data.wine.overrides).map(([k, v]) => ({ key: k, value: String(v) })));
        }
      } catch (e) {
        console.error("Error loading config:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, [lutrisSlug]);

  const handleSave = async () => {
    if (!config) return;
    setLoading(true);
    const newConfig = { ...config };
    
    newConfig.wine = { ...newConfig.wine, dxvk, vkd3d, esync, fsync };
    
    if (overrides.length > 0) {
      newConfig.wine.overrides = {};
      overrides.forEach(({ key, value }) => {
        if (key.trim()) newConfig.wine.overrides[key.trim()] = value.trim();
      });
    } else {
      delete newConfig.wine?.overrides;
    }

    if (envVars.length > 0) {
      newConfig.system = newConfig.system || {};
      newConfig.system.env = {};
      envVars.forEach(({ key, value }) => {
        if (key.trim()) newConfig.system.env[key.trim()] = value.trim();
      });
    } else if (newConfig.system?.env) {
      delete newConfig.system.env;
    }

    if (args.trim()) {
      newConfig.game = newConfig.game || {};
      newConfig.game.args = args.trim();
    } else if (newConfig.game?.args) {
      delete newConfig.game.args;
    }

    try {
      await invoke("save_lutris_config", {
        installDir,
        gameId,
        lutrisSlug,
        configJson: JSON.stringify(newConfig)
      });
      onClose();
    } catch (e) {
      alert("Error al guardar: " + e);
      setLoading(false);
    }
  };

  const forceGPU = (vendor: string) => {
    let current = [...envVars].filter(v => !["__NV_PRIME_RENDER_OFFLOAD", "__GLX_VENDOR_LIBRARY_NAME", "DRI_PRIME"].includes(v.key));
    if (vendor === "nvidia") {
      current.push({ key: "__NV_PRIME_RENDER_OFFLOAD", value: "1" });
      current.push({ key: "__GLX_VENDOR_LIBRARY_NAME", value: "nvidia" });
    } else if (vendor === "amd") {
      current.push({ key: "DRI_PRIME", value: "1" });
    }
    setEnvVars(current);
    alert("Variables inyectadas en la pestaña 'Sistema / Entorno'.");
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-[200] backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(197,160,89,0.15)] flex flex-col max-h-[90vh]">
        <div className="p-6 border-b-[2px] border-gvault-ornate/40 flex justify-between items-center relative">
          <div className="absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50" />
          <div>
            <h2 className="text-3xl font-black font-display text-white uppercase tracking-[0.2em] drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
              AJUSTES DE MOTOR
            </h2>
            <p className="text-[11px] text-gvault-ornate mt-1 font-mono">{lutrisSlug}.yml</p>
          </div>
          <button onClick={onClose} className="text-gvault-ornate hover:text-white text-2xl transition-colors font-bold">×</button>
        </div>

        <div className="flex border-b-[1px] border-gvault-ornate/30 px-6 pt-4 gap-4">
          <button onClick={() => setTab('wine')} className={`px-8 py-3 text-[11px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === 'wine' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-transparent text-gvault-ornate hover:bg-gvault-ornate/10'}`}>GRÁFICOS / MOTOR</button>
          <button onClick={() => setTab('system')} className={`px-8 py-3 text-[11px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === 'system' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-transparent text-gvault-ornate hover:bg-gvault-ornate/10'}`}>SISTEMA / ENTORNO</button>
          <button onClick={() => setTab('overrides')} className={`px-8 py-3 text-[11px] font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${tab === 'overrides' ? 'bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]' : 'bg-transparent text-gvault-ornate hover:bg-gvault-ornate/10'}`}>DLL OVERRIDES</button>
        </div>

        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8 bg-black/50">
          {loading ? (
            <div className="flex justify-center py-12"><div className="w-10 h-10 border-4 border-gvault-accent border-t-transparent rounded-full animate-spin"></div></div>
          ) : (
            <>
              {tab === 'wine' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 gap-4">
                    <label className="flex items-center space-x-4 p-4 border-[1px] border-gvault-ornate/40 bg-[#0a0a0a] cursor-pointer hover:border-gvault-ornate transition-colors relative">
                      <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/30" />
                      <input type="checkbox" checked={dxvk} onChange={e => setDxvk(e.target.checked)} className="peer sr-only" />
                      <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center shrink-0">
                        {dxvk && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                      </div>
                      <div>
                        <div className="font-black tracking-widest text-white uppercase text-[12px]">DXVK</div>
                        <div className="text-[9px] text-[#8e9bb0] uppercase font-bold tracking-wider">DirectX 9/10/11 a Vulkan</div>
                      </div>
                    </label>

                    <label className="flex items-center space-x-4 p-4 border-[1px] border-gvault-ornate/40 bg-[#0a0a0a] cursor-pointer hover:border-gvault-ornate transition-colors relative">
                      <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/30" />
                      <input type="checkbox" checked={vkd3d} onChange={e => setVkd3d(e.target.checked)} className="peer sr-only" />
                      <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center shrink-0">
                        {vkd3d && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                      </div>
                      <div>
                        <div className="font-black tracking-widest text-white uppercase text-[12px]">VKD3D</div>
                        <div className="text-[9px] text-[#8e9bb0] uppercase font-bold tracking-wider">DirectX 12 a Vulkan</div>
                      </div>
                    </label>

                    <label className="flex items-center space-x-4 p-4 border-[1px] border-gvault-ornate/40 bg-[#0a0a0a] cursor-pointer hover:border-gvault-ornate transition-colors relative">
                      <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/30" />
                      <input type="checkbox" checked={esync} onChange={e => setEsync(e.target.checked)} className="peer sr-only" />
                      <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center shrink-0">
                        {esync && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                      </div>
                      <div>
                        <div className="font-black tracking-widest text-white uppercase text-[12px]">Esync</div>
                        <div className="text-[9px] text-[#8e9bb0] uppercase font-bold tracking-wider">Mejora rendimiento (eventfd)</div>
                      </div>
                    </label>

                    <label className="flex items-center space-x-4 p-4 border-[1px] border-gvault-ornate/40 bg-[#0a0a0a] cursor-pointer hover:border-gvault-ornate transition-colors relative">
                      <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/30" />
                      <input type="checkbox" checked={fsync} onChange={e => setFsync(e.target.checked)} className="peer sr-only" />
                      <div className="w-5 h-5 bg-[#111] border-[1px] border-gvault-ornate/50 peer-checked:bg-gvault-button peer-checked:border-gvault-button transition-colors flex items-center justify-center shrink-0">
                        {fsync && <svg className="w-3 h-3 text-white pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                      </div>
                      <div>
                        <div className="font-black tracking-widest text-white uppercase text-[12px]">Fsync</div>
                        <div className="text-[9px] text-[#8e9bb0] uppercase font-bold tracking-wider">Mejora rendimiento (futex)</div>
                      </div>
                    </label>
                  </div>

                  <div className="border border-gvault-ornate/40 p-5 relative">
                    <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                    <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-4">SELECCIÓN DE GPU DEDICADA</h3>
                    <div className="flex-1 relative">
                      <select 
                        onChange={e => { forceGPU(e.target.value); e.target.value = ""; }}
                        defaultValue=""
                        className="w-full bg-[#1a1a1a] appearance-none border-[1px] border-gvault-ornate/30 p-3 text-[12px] text-white outline-none cursor-pointer pr-10"
                      >
                        <option value="" className="bg-[#1a1a1a] text-white">-- Añadir variables para forzar GPU... --</option>
                        <option value="nvidia" className="bg-[#1a1a1a] text-white">Forzar NVIDIA (PRIME Offload)</option>
                        <option value="amd" className="bg-[#1a1a1a] text-white">Forzar AMD (DRI_PRIME)</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gvault-ornate">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                      </div>
                    </div>
                  </div>

                  <div className="border border-gvault-ornate/40 p-5 relative">
                    <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                    <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px] mb-4">ARGUMENTOS DEL JUEGO (GAME ARGUMENTS)</h3>
                    <input 
                      type="text" 
                      value={args} 
                      onChange={e => setArgs(e.target.value)} 
                      placeholder="Ej: -windowed -noborder" 
                      className="w-full bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                    />
                  </div>
                </div>
              )}

              {tab === 'system' && (
                <div className="border border-gvault-ornate/40 p-5 relative space-y-6">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                  <div className="flex justify-between items-center">
                    <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px]">VARIABLES DE ENTORNO</h3>
                    <button 
                      onClick={() => setEnvVars([...envVars, { key: "", value: "" }])}
                      className="px-6 py-2 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[10px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                    >
                      + AÑADIR
                    </button>
                  </div>
                  <p className="text-[10px] text-[#8e9bb0] uppercase font-bold tracking-wider">Se inyectarán antes de lanzar el juego.</p>
                  
                  <div className="space-y-3">
                    {envVars.length === 0 && (
                      <p className="text-[#8e9bb0] text-[10px] uppercase font-bold tracking-wider border-[1px] border-dashed border-gvault-ornate/30 p-4 text-center">No hay variables configuradas.</p>
                    )}
                    {envVars.map((v, i) => (
                      <div key={i} className="flex gap-4">
                        <input 
                          value={v.key} 
                          onChange={e => { const nw = [...envVars]; nw[i].key = e.target.value; setEnvVars(nw); }} 
                          placeholder="WINEFSYNC" 
                          className="w-1/3 bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono uppercase"
                        />
                        <input 
                          value={v.value} 
                          onChange={e => { const nw = [...envVars]; nw[i].value = e.target.value; setEnvVars(nw); }} 
                          placeholder="1" 
                          className="flex-1 bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono"
                        />
                        <button 
                          onClick={() => setEnvVars(envVars.filter((_, idx) => idx !== i))}
                          className="w-12 bg-[#3a0b0f] text-[#ff4b4b] border-[1px] border-[#ff4b4b]/30 hover:bg-[#ff4b4b] hover:text-white font-black transition-colors"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'overrides' && (
                <div className="border border-gvault-ornate/40 p-5 relative space-y-6">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gvault-ornate/50" />
                  <div className="flex justify-between items-center">
                    <h3 className="font-black text-gvault-ornate uppercase tracking-widest text-[11px]">REEMPLAZOS DE DLL (WINE OVERRIDES)</h3>
                    <button 
                      onClick={() => setOverrides([...overrides, { key: "", value: "" }])}
                      className="px-6 py-2 bg-[#111] border-[1px] border-gvault-ornate/50 hover:bg-gvault-ornate hover:text-black text-gvault-ornate font-black text-[10px] uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                    >
                      + AÑADIR
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {overrides.length === 0 && (
                      <p className="text-[#8e9bb0] text-[10px] uppercase font-bold tracking-wider border-[1px] border-dashed border-gvault-ornate/30 p-4 text-center">No hay overrides configurados.</p>
                    )}
                    {overrides.map((v, i) => (
                      <div key={i} className="flex gap-4">
                        <input 
                          value={v.key} 
                          onChange={e => { const nw = [...overrides]; nw[i].key = e.target.value; setOverrides(nw); }} 
                          placeholder="dsound" 
                          className="w-1/3 bg-transparent border-b-[1px] border-l-[2px] border-gvault-ornate/50 p-3 text-[12px] text-white outline-none placeholder:text-[#3d495c] font-mono lowercase"
                        />
                        <div className="flex-1 relative">
                          <select 
                            value={v.value} 
                            onChange={e => { const nw = [...overrides]; nw[i].value = e.target.value; setOverrides(nw); }}
                            className="w-full bg-[#1a1a1a] appearance-none border-[1px] border-gvault-ornate/30 p-3 text-[12px] text-white outline-none cursor-pointer pr-10"
                          >
                            <option value="n,b" className="bg-[#1a1a1a] text-white">Nativo, luego Builtin (n,b)</option>
                            <option value="b,n" className="bg-[#1a1a1a] text-white">Builtin, luego Nativo (b,n)</option>
                            <option value="n" className="bg-[#1a1a1a] text-white">Solo Nativo (n)</option>
                            <option value="b" className="bg-[#1a1a1a] text-white">Solo Builtin (b)</option>
                            <option value="" className="bg-[#1a1a1a] text-white">Desactivado</option>
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gvault-ornate">
                            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                          </div>
                        </div>
                        <button 
                          onClick={() => setOverrides(overrides.filter((_, idx) => idx !== i))}
                          className="w-12 bg-[#3a0b0f] text-[#ff4b4b] border-[1px] border-[#ff4b4b]/30 hover:bg-[#ff4b4b] hover:text-white font-black transition-colors"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        
        <div className="mt-auto pt-6 border-t-[2px] border-gvault-ornate/40 flex justify-end gap-4 p-6 bg-black">
          <button onClick={onClose} className="px-10 py-3 bg-[#111] border-[2px] border-gvault-ornate/50 text-gvault-ornate hover:bg-gvault-ornate hover:text-black font-black uppercase tracking-widest transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
            CANCELAR
          </button>
          <button onClick={handleSave} disabled={loading} className="px-10 py-3 bg-gvault-accent text-white hover:bg-white hover:text-black font-black uppercase tracking-widest shadow-[0_0_15px_var(--color-gvault-accent)] transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50">
            GUARDAR CAMBIOS
          </button>
        </div>
      </div>
    </div>
  );
};

export default LutrisConfigModal;
