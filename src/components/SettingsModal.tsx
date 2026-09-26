import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

interface SettingsModalProps {
  profile: any;
  libraryDirs: string[];
  defaultDownloadDir: string | null;
  tempUploadDir: string | null;
  bandwidthLimit: number;
  startInBigPicture: boolean;
  autostart: boolean;
  sgdbApiKey: string | null;
  onClose: () => void;
  onUpdateDirs: (dirs: string[], defaultDir: string | null, tempDir: string | null, bandwidth: number, bigPicture: boolean, apiKey: string, autoStart: boolean) => void;
  onResetCredentials: () => void;
  onLogout: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  libraryDirs,
  defaultDownloadDir,
  tempUploadDir,
  bandwidthLimit,
  startInBigPicture,
  autostart,
  sgdbApiKey,
  onClose,
  onUpdateDirs,
  onResetCredentials,
  onLogout
}) => {
  const [dirs, setDirs] = useState<string[]>(libraryDirs);
  const [defaultDir, setDefaultDir] = useState<string | null>(defaultDownloadDir);
  const [tempDir, setTempDir] = useState<string | null>(tempUploadDir);
  const [bandwidth, setBandwidth] = useState<number>(bandwidthLimit);
  const [bigPicture, setBigPicture] = useState<boolean>(startInBigPicture);
  const [autoStart, setAutoStart] = useState<boolean>(autostart);
  const [apiKey, setApiKey] = useState<string>(sgdbApiKey || "");
  const [customPeer, setCustomPeer] = useState<string>(localStorage.getItem("easytier_custom_peer") || "");
  const [currentTheme, setCurrentTheme] = useState<string>(localStorage.getItem("gvault_theme") || "P33R");
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [resetConfirmText, setResetConfirmText] = useState<string>("");

  React.useEffect(() => {
    if (currentTheme === "P33R") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", currentTheme);
    }
    localStorage.setItem("gvault_theme", currentTheme);
  }, [currentTheme]);

  const handleSelectTempDir = async () => {
    try {
      const res = await open({ directory: true, multiple: false, title: "Seleccionar directorio temporal" });
      if (res && typeof res === "string") {
        setTempDir(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddDir = async () => {
    try {
      const res = await open({ directory: true, multiple: false, title: "Añadir carpeta de biblioteca" });
      if (res && typeof res === "string" && !dirs.includes(res)) {
        const newDirs = [...dirs, res];
        setDirs(newDirs);
        if (!defaultDir) setDefaultDir(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveDir = (dir: string) => {
    const newDirs = dirs.filter(d => d !== dir);
    setDirs(newDirs);
    if (defaultDir === dir) {
      setDefaultDir(newDirs.length > 0 ? newDirs[0] : null);
    }
  };

  const handleSave = () => {
    localStorage.setItem("easytier_custom_peer", customPeer);
    onUpdateDirs(dirs, defaultDir, tempDir, bandwidth, bigPicture, apiKey, autoStart);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
      <div className="bg-black border-[2px] border-gvault-ornate p-8 shadow-[0_10px_40px_rgba(0,0,0,0.8)] max-w-3xl w-full text-slate-100 flex flex-col max-h-[90vh] [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)] relative">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none" />
        
        <div className="flex justify-between items-center mb-8 border-b-2 border-gvault-ornate/50 pb-4 relative z-10">
          <h2 className="text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]">
            Ajustes
          </h2>
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white flex items-center justify-center transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] border border-gvault-ornate/50"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-4 flex flex-col gap-10 custom-scrollbar relative z-10">
          {/* Perfil */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Perfil</h3>
            <div className="flex items-center gap-6 bg-black/60 p-6 border-[1px] border-gvault-ornate/30 shadow-lg [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]">
              <img src={profile.picture} alt="Avatar" className="w-16 h-16 border-[2px] border-gvault-ornate [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]" />
              <div className="flex-1">
                <p className="font-display font-black text-2xl uppercase tracking-wider text-white">{profile.name}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{profile.email}</p>
              </div>
              <button 
                onClick={onLogout}
                className="px-6 py-3 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
              >
                Cerrar Sesión
              </button>
            </div>
          </section>

          {/* Almacenamiento */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Almacenamiento (Discos)</h3>
            <div className="flex flex-col gap-4">
              {dirs.length === 0 ? (
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest italic bg-black/40 p-4 border border-slate-800">
                  No hay discos configurados.
                </p>
              ) : (
                dirs.map((dir) => (
                  <div key={dir} className={`flex items-center justify-between p-4 border-[1px] ${defaultDir === dir ? "bg-gvault-accent/10 border-gvault-accent" : "bg-black/60 border-gvault-ornate/30"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md`}>
                    <div className="flex items-center gap-4 overflow-hidden">
                      <svg className={`shrink-0 ${defaultDir === dir ? "text-gvault-accent" : "text-gvault-ornate"}`} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <ellipse cx="12" cy="5" rx="9" ry="3" />
                        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
                        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                      </svg>
                      <span className="truncate font-mono text-[11px] tracking-wider text-slate-300" title={dir}>{dir}</span>
                      {defaultDir === dir && (
                        <span className="shrink-0 bg-gvault-accent text-[9px] uppercase font-black px-2 py-1 text-white ml-2 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] tracking-widest">
                          Por defecto
                        </span>
                      )}
                    </div>
                    <div className="flex gap-3 shrink-0">
                      {defaultDir !== dir && (
                        <button 
                          onClick={() => setDefaultDir(dir)}
                          className="text-[10px] font-black uppercase tracking-widest text-gvault-ornate hover:text-white px-3 py-1.5 bg-gvault-dark hover:bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors"
                        >
                          Hacer defecto
                        </button>
                      )}
                      <button 
                        onClick={() => handleRemoveDir(dir)}
                        className="text-red-500 hover:text-white p-2 hover:bg-gvault-accent border border-transparent hover:border-red-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
              <button 
                onClick={handleAddDir}
                className="mt-2 flex items-center justify-center gap-3 w-full py-4 bg-gvault-card hover:bg-gvault-dark border border-gvault-ornate/50 hover:border-gvault-accent text-gvault-ornate hover:text-white transition-colors font-black text-[10px] uppercase tracking-widest [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Añadir Disco / Carpeta
              </button>
            </div>
          </section>

          {/* Directorio Temporal */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Directorio Temporal de Trabajo (Opcional)</h3>
            <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest mb-4">
              Si vas a subir juegos muy pesados, selecciona un disco duro con mucho espacio libre para crear el archivo comprimido temporalmente sin saturar tu SSD principal.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between p-4 bg-black/60 border-[1px] border-gvault-ornate/30 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
                <div className="flex items-center gap-4 overflow-hidden">
                  <svg className="shrink-0 text-gvault-ornate" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                  <span className="truncate font-mono text-[11px] text-slate-300" title={tempDir || "Usar disco por defecto"}>
                    {tempDir || "Usar disco por defecto"}
                  </span>
                </div>
                <div className="flex gap-3 shrink-0">
                  <button 
                    onClick={handleSelectTempDir}
                    className="text-[10px] font-black uppercase tracking-widest text-gvault-ornate hover:text-white px-4 py-2 bg-gvault-dark hover:bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors"
                  >
                    Cambiar
                  </button>
                  {tempDir && (
                    <button 
                      onClick={() => setTempDir(null)}
                      className="text-red-500 hover:text-white p-2 hover:bg-gvault-accent border border-transparent hover:border-red-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors"
                      title="Restaurar por defecto"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Red y Ancho de Banda */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Red y Ancho de Banda</h3>
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <h4 className="font-display font-black uppercase text-white tracking-widest">Limitar Velocidad</h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Evita que Atelier sature tu red. 0 = Sin límite.</p>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="number" 
                    min="0" 
                    max="1000" 
                    value={bandwidth} 
                    onChange={(e) => setBandwidth(parseInt(e.target.value) || 0)}
                    className="bg-black border-[2px] border-gvault-ornate/50 px-3 py-2 text-white text-right w-24 focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]" 
                  />
                  <span className="text-gvault-ornate text-[10px] font-black tracking-widest uppercase">MB/s</span>
                </div>
              </label>
            </div>
          </section>

          {/* Experiencia e Interfaz */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Experiencia e Interfaz</h3>
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between">
              <div>
                <h4 className="font-display font-black uppercase text-white tracking-widest">Modo Big Picture</h4>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Arrancar Atelier directamente en pantalla completa para consolas.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={bigPicture} 
                  onChange={(e) => setBigPicture(e.target.checked)} 
                />
                <div className="w-11 h-6 bg-black border-[2px] border-gvault-ornate/50 peer-focus:outline-none peer peer-checked:after:translate-x-[1.1rem] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-gvault-ornate after:border-transparent after:border after:h-[14px] after:w-[14px] after:transition-all peer-checked:bg-gvault-accent [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] after:[clip-path:polygon(20%_0,100%_0,80%_100%,0%_100%)]" />
              </label>
            </div>
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between mt-4">
              <div>
                <h4 className="font-display font-black uppercase text-white tracking-widest">Iniciar con el Sistema</h4>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Arranca Atelier automáticamente (minimizado) al encender el PC.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={autoStart} 
                  onChange={(e) => setAutoStart(e.target.checked)} 
                />
                <div className="w-11 h-6 bg-black border-[2px] border-gvault-ornate/50 peer-focus:outline-none peer peer-checked:after:translate-x-[1.1rem] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-gvault-ornate after:border-transparent after:border after:h-[14px] after:w-[14px] after:transition-all peer-checked:bg-gvault-accent [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] after:[clip-path:polygon(20%_0,100%_0,80%_100%,0%_100%)]" />
              </label>
            </div>
            
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between mt-4">
              <div>
                <h4 className="font-display font-black uppercase text-white tracking-widest">Tema Visual</h4>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Cambia la paleta de colores de toda la aplicación.</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentTheme("P33R")}
                  className={`px-4 py-2 font-black uppercase tracking-widest text-[10px] transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${currentTheme === "P33R" ? "bg-[#e51a22] text-white shadow-[0_0_10px_rgba(229,26,34,0.5)]" : "bg-black text-slate-400 border border-gvault-ornate/30 hover:bg-white/10"}`}
                >
                  P33R
                </button>
                <button
                  onClick={() => setCurrentTheme("POGR")}
                  className={`px-4 py-2 font-black uppercase tracking-widest text-[10px] transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${currentTheme === "POGR" ? "bg-[#0ea5e9] text-white shadow-[0_0_10px_rgba(14,165,233,0.5)]" : "bg-black text-slate-400 border border-slate-700 hover:bg-white/10"}`}
                >
                  POGR
                </button>
                <button
                  onClick={() => setCurrentTheme("P2077R")}
                  className={`px-4 py-2 font-black uppercase tracking-widest text-[10px] transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] ${currentTheme === "P2077R" ? "bg-[#fce300] text-black shadow-[0_0_10px_rgba(252,227,0,0.5)]" : "bg-black text-slate-400 border border-slate-700 hover:bg-white/10"}`}
                >
                  P2077R
                </button>
              </div>
            </div>
          </section>

          {/* Integraciones */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Integraciones</h3>
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
              <label className="flex flex-col gap-3">
                <div>
                  <h4 className="font-display font-black uppercase text-white tracking-widest">
                    SteamGridDB API Key <span className="text-gvault-ornate text-[9px]">(Opcional)</span>
                  </h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                    Úsala para autocompletar portadas. Crea tu API Key en <a href="#" onClick={(e) => { e.preventDefault(); invoke("open_url", { url: "https://www.steamgriddb.com/profile/preferences/api" }) }} className="text-gvault-accent hover:text-white underline">este enlace</a>.
                  </p>
                </div>
                <input 
                  type="password" 
                  placeholder="Introduce tu Bearer Token" 
                  value={apiKey} 
                  onChange={(e) => setApiKey(e.target.value)}
                  className="bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white w-full focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]" 
                />
              </label>
            </div>
          </section>

          {/* Red Multijugador (P2P) */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-4">Red Multijugador (P2P)</h3>
            <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
              <label className="flex flex-col gap-3">
                <div>
                  <h4 className="font-display font-black uppercase text-white tracking-widest">
                    Servidor P2P Personalizado <span className="text-gvault-ornate text-[9px]">(Opcional)</span>
                  </h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                    Deja en blanco para usar el servidor público. Usa este campo solo si alojas tu propio servidor de descubrimiento.
                  </p>
                </div>
                <input 
                  type="text" 
                  placeholder="Ej: tcp://tuservidor.com:11010" 
                  value={customPeer} 
                  onChange={(e) => setCustomPeer(e.target.value)}
                  className="bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white w-full focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]" 
                />
              </label>
            </div>
          </section>

          {/* Seguridad y Avanzado */}
          <section>
            <h3 className="text-[10px] font-black text-gvault-accent uppercase tracking-widest mb-4">Seguridad y Avanzado</h3>
            <div className="bg-black/80 border-[1px] border-gvault-accent/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md relative overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-gvault-accent/50" />
              <div className="flex items-center justify-between pl-4">
                <div>
                  <h4 className="font-display font-black uppercase text-white tracking-widest">Borrar Credenciales de Google</h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Borra el Client ID y Secret guardados. Tendrás que configurar credenciales nuevas.</p>
                </div>
                {!showResetConfirm && (
                  <button 
                    onClick={() => setShowResetConfirm(true)}
                    className="px-6 py-3 bg-gvault-card hover:bg-gvault-accent text-gvault-accent hover:text-white text-[10px] font-black uppercase tracking-widest border border-gvault-accent/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                  >
                    Borrar
                  </button>
                )}
              </div>
              {showResetConfirm && (
                <div className="mt-5 pt-5 border-t border-gvault-accent/20 pl-4">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gvault-accent mb-3">
                    Esta acción es irreversible. Escribe <span className="text-white bg-gvault-accent/20 px-2 py-1 border border-gvault-accent">BORRAR</span> para confirmar:
                  </p>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      value={resetConfirmText} 
                      onChange={(e) => setResetConfirmText(e.target.value)} 
                      placeholder="BORRAR"
                      className="flex-1 bg-black border-[2px] border-gvault-accent/50 px-4 py-2 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]" 
                    />
                    <button 
                      onClick={onResetCredentials} 
                      disabled={resetConfirmText !== "BORRAR"}
                      className="px-6 bg-gvault-accent hover:bg-white disabled:bg-slate-800 text-black font-black uppercase tracking-widest transition-colors disabled:text-slate-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                    >
                      Confirmar
                    </button>
                    <button 
                      onClick={() => { setShowResetConfirm(false); setResetConfirmText(""); }}
                      className="px-6 bg-gvault-dark hover:bg-black text-gvault-ornate font-black uppercase tracking-widest border border-gvault-ornate/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="bg-black/80 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md mt-4 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50" />
              <div className="flex items-center justify-between pl-4">
                <div>
                  <h4 className="font-display font-black uppercase text-white tracking-widest">Limpiar Caché Local</h4>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Borra el catálogo temporal guardado en tu computadora. Útil si hay juegos "fantasma".</p>
                </div>
                <button 
                  onClick={async () => {
                    try {
                      await invoke("clear_catalog_cache");
                      alert("Caché borrado con éxito. Haz clic en Refrescar en la pantalla principal.");
                    } catch (err) {
                      alert("Error: " + err);
                    }
                  }}
                  className="px-6 py-3 bg-gvault-card hover:bg-gvault-dark text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest border border-gvault-ornate/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                >
                  Limpiar Caché
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-8 pt-6 border-t-2 border-gvault-ornate/50 flex justify-end gap-4 relative z-10">
          <button 
            onClick={onClose}
            className="px-8 py-3 font-black text-gvault-ornate hover:text-white uppercase tracking-widest hover:bg-black transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] border border-transparent hover:border-gvault-ornate/50"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSave}
            className="px-10 py-3 bg-gvault-accent hover:bg-white text-white hover:text-black font-black uppercase tracking-widest shadow-[0_0_20px_rgba(229,26,34,0.5)] transition-all transform hover:scale-105 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]"
          >
            Guardar Cambios
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
