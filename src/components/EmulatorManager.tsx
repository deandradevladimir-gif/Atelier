import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { EmulatorConfigModal } from './EmulatorConfigModal';

interface EmulatorProfile {
  id: string;
  name: string;
  platform: string;
  executable_path: string;
  cli_arguments: string;
  requires_wine: boolean;
  logo_url?: string;
  custom_bg?: string;
}

export const EmulatorManager: React.FC<{ sgdbApiKey: string }> = ({ sgdbApiKey }) => {
  const [emulators, setEmulators] = useState<EmulatorProfile[]>([]);
  const [showConfig, setShowConfig] = useState(false);
  const [editingProfile, setEditingProfile] = useState<EmulatorProfile | null>(null);

  const fetchEmulators = async () => {
    try {
      const data = await invoke<EmulatorProfile[]>('get_local_emulators');
      setEmulators(data);
    } catch (e) {
      console.error("Error fetching emulators", e);
    }
  };

  useEffect(() => {
    fetchEmulators();
  }, []);

  const launchEmulator = async (emulatorId: string, platform: string) => {
    try {
      await invoke('run_emulator_game', {
        installDir: "",
        gameId: "emulator-config-" + Date.now(),
        platform: emulatorId || platform || "",
        executablePath: "",
        sgdbApiKey: sgdbApiKey
      });
    } catch (e) {
      alert("Error iniciando emulador: " + e);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("¿Seguro que deseas eliminar este emulador?")) {
      await invoke('delete_emulator_profile', { id });
      fetchEmulators();
    }
  };

  // Smart Templates detection
  interface EmulatorStyle {
    bg: string;
    accent: string;
    img?: string;
    icon?: string | React.ReactNode;
  }

  const getEmulatorStyle = (name: string, id: string): EmulatorStyle => {
    const search = (name + id).toLowerCase();
    
    // NINTENDO SWITCH
    if (search.includes('yuzu') || search.includes('ryujinx') || search.includes('suyu') || search.includes('eden')) 
      return { bg: 'from-red-600 to-blue-600', accent: 'border-white', icon: 'NSW' };
    
    // PLAYSTATION
    if (search.includes('pcsx2')) return { bg: 'from-blue-900 to-black', accent: 'border-blue-500', icon: 'PS2' };
    if (search.includes('rpcs3')) return { bg: 'from-red-900 to-black', accent: 'border-red-500', icon: 'PS3' };
    if (search.includes('duckstation') || search.includes('epxe') || search.includes('psx')) 
      return { bg: 'from-slate-700 to-black', accent: 'border-slate-400', icon: 'PS1' };
    if (search.includes('ppsspp')) return { bg: 'from-yellow-800 to-blue-900', accent: 'border-yellow-400', icon: 'PSP' };
    if (search.includes('vita3k')) return { bg: 'from-blue-600 to-black', accent: 'border-blue-400', icon: 'PSV' };
    
    // NINTENDO RETRO
    if (search.includes('dolphin')) return { bg: 'from-cyan-700 to-blue-900', accent: 'border-cyan-400', icon: 'WII' };
    if (search.includes('cemu')) return { bg: 'from-blue-800 to-teal-900', accent: 'border-teal-400', icon: 'WII U' };
    if (search.includes('citra')) return { bg: 'from-orange-600 to-red-800', accent: 'border-orange-400', icon: '3DS' };
    if (search.includes('melon') || search.includes('desmume')) return { bg: 'from-slate-600 to-black', accent: 'border-slate-300', icon: 'NDS' };
    
    // GAMEBOY
    if (search.includes('mgba') || search.includes('vba') || search.includes('boy')) 
      return { bg: 'from-purple-900 to-black', accent: 'border-purple-400', icon: 'GBA' };
    
    // NES / SNES
    if (search.includes('snes') || search.includes('bsnes') || search.includes('mesen-s')) 
      return { bg: 'from-purple-800 to-slate-900', accent: 'border-purple-300', icon: 'SNES' };
    if (search.includes('nes') || search.includes('mesen') || search.includes('fceux')) 
      return { bg: 'from-red-800 to-black', accent: 'border-red-400', icon: 'NES' };

    // SEGA
    if (search.includes('retroarch')) return { bg: 'from-slate-800 to-black', accent: 'border-gvault-ornate', icon: 'RA' };

    return { bg: 'from-slate-800 to-black', accent: 'border-gvault-ornate', icon: <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" className="text-gvault-ornate/30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="M6 12h4"></path><path d="M8 10v4"></path><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line></svg> };
  };

  return (
    <div className="p-8 max-w-[1600px] mx-auto w-full">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-black text-white font-display uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
            Emuladores
          </h2>
          <p className="text-slate-400 text-xs font-bold tracking-widest uppercase mt-2">
            Gestiona y configura tus emuladores independientemente de los juegos.
          </p>
        </div>
        <button 
          onClick={() => { setEditingProfile(null); setShowConfig(true); }}
          className="bg-gvault-button hover:bg-gvault-button/80 text-white px-6 py-3 font-black uppercase tracking-widest transition-colors flex items-center gap-2 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-[0_0_15px_var(--color-gvault-accent)]"
        >
          <span className="text-[18px]">+</span> Añadir Emulador
        </button>
      </div>

      {emulators.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[50vh] text-slate-500 font-mono border-2 border-dashed border-gvault-ornate/20">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" className="mb-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="M6 12h4"></path><path d="M8 10v4"></path><line x1="15" y1="13" x2="15.01" y2="13"></line><line x1="18" y1="11" x2="18.01" y2="11"></line></svg>
          <p className="font-black uppercase tracking-widest text-sm">No tienes emuladores configurados.</p>
          <p className="text-[10px] mt-2 max-w-md text-center leading-relaxed">
            Añade tus propios emuladores locales para usarlos cuando descargues juegos retro desde la bóveda de la nube.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {emulators.map(emu => {
            const style = getEmulatorStyle(emu.name, emu.id);
            const logoToUse = emu.logo_url || (style as any).img;
            
            return (
              <div 
                key={emu.id}
                className={`bg-gradient-to-br ${emu.custom_bg || style.bg} border-[2px] ${style.accent}/30 hover:${style.accent} flex flex-col justify-between gap-4 p-6 relative group overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.5)] transition-all hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(255,255,255,0.1)] min-h-[340px] h-full [clip-path:polygon(3%_0,100%_0,97%_100%,0%_100%)]`}
              >
                <div className="absolute inset-0 flex items-center justify-center opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none overflow-hidden scale-150">
                  {logoToUse ? (
                    <img src={logoToUse} referrerPolicy="no-referrer" alt="Logo BG" className="w-64 h-64 object-contain filter blur-sm" onError={e => e.currentTarget.style.display = 'none'} />
                  ) : typeof style.icon === 'string' ? (
                    <span className="font-display font-black text-9xl tracking-tighter mix-blend-overlay">{style.icon}</span>
                  ) : (
                    style.icon
                  )}
                </div>

                <div className="relative z-10 flex-1 flex flex-col items-center justify-start text-center pt-2">
                  {logoToUse ? (
                    <img src={logoToUse} referrerPolicy="no-referrer" alt="Logo" className="w-40 h-20 object-contain mb-4 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]" onError={e => e.currentTarget.style.display = 'none'} />
                  ) : typeof style.icon === 'string' ? (
                    <div className="w-20 h-20 flex items-center justify-center mb-4 text-5xl font-display font-black text-white/50 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">{style.icon}</div>
                  ) : (
                    <div className="w-20 h-20 flex items-center justify-center mb-4 opacity-50">{style.icon}</div>
                  )}
                  <h3 className="text-lg md:text-xl font-display font-black text-white uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.5)] mb-3 leading-tight line-clamp-2">
                    {emu.name}
                  </h3>
                  <div className="flex flex-wrap justify-center items-center gap-2 mb-2">
                    <span className="bg-black/50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-gvault-ornate rounded-sm">
                      {emu.platform || 'General'}
                    </span>
                    <span className="text-[9px] font-mono uppercase text-slate-400">
                      ID: {emu.id}
                    </span>
                  </div>
                </div>

                <div className="relative z-20 flex gap-2">
                  <button 
                    onClick={() => launchEmulator(emu.id, emu.platform)}
                    className="flex-[3] bg-gvault-button hover:bg-gvault-button/80 text-white text-[10px] font-black uppercase tracking-widest py-3 px-2 transition-colors flex items-center justify-center gap-1 whitespace-nowrap [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] shadow-lg"
                  >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> 
                      <span>Configurar</span>
                    </button>
                  <button 
                    onClick={() => { setEditingProfile(emu); setShowConfig(true); }}
                    className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 transition-colors flex items-center justify-center shrink-0"
                    title="Editar"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                  </button>
                  <button 
                    onClick={(e) => handleDelete(emu.id, e)}
                    className="flex-1 bg-red-500/20 hover:bg-red-500/50 text-red-200 transition-colors flex items-center justify-center [clip-path:polygon(0_0,95%_0,100%_100%,5%_100%)]"
                    title="Eliminar Emulador"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showConfig && (
        <EmulatorConfigModal 
          initialProfile={editingProfile} 
          onClose={() => setShowConfig(false)} 
          onSave={() => { setShowConfig(false); fetchEmulators(); }} 
          sgdbApiKey={sgdbApiKey}
        />
      )}
    </div>
  );
};
