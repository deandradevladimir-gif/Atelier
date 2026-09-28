import React, { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

export interface EmulatorProfile {
  id: string;
  name: string;
  platform: string;
  executable_path: string;
  cli_arguments: string;
  requires_wine: boolean;
  logo_url?: string;
  custom_bg?: string;
}

interface Props {
  initialProfile: EmulatorProfile | null;
  onClose: () => void;
  onSave: () => void;
  sgdbApiKey: string;
}

export const EmulatorConfigModal: React.FC<Props> = ({ initialProfile, onClose, onSave, sgdbApiKey }) => {
  const [profile, setProfile] = useState<EmulatorProfile>({
    id: '',
    name: '',
    platform: 'Nintendo Switch',
    executable_path: '',
    cli_arguments: '-fullscreen "%ROM%"',
    requires_wine: false,
    logo_url: '',
    custom_bg: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
    }
  }, [initialProfile]);

  const selectExecutable = async () => {
    const file = await open({ directory: false, multiple: false, title: 'Ejecutable del Emulador' });
    if (file && typeof file === 'string') {
      setProfile(p => ({ ...p, executable_path: file }));
    }
  };

  const searchSGDB = async () => {
    if (!profile.name) {
      alert("Por favor ingresa primero el nombre del emulador.");
      return;
    }
    if (!sgdbApiKey) {
      alert("Necesitas configurar tu API Key de SteamGridDB en la configuración primero.");
      return;
    }
    try {
      const res = await invoke<string>('search_steamgriddb', { title: profile.name, apiKey: sgdbApiKey });
      const data = JSON.parse(res);
      if (data.success && data.logo) {
        setProfile(p => ({ ...p, logo_url: data.logo }));
      } else {
        alert("No se encontró un logo para este emulador en SteamGridDB.");
      }
    } catch (e) {
      alert("Error al buscar en SGDB: " + e);
    }
  };

  const handleSave = async () => {
    if (!profile.id || !profile.name || !profile.executable_path) {
      alert("ID, Nombre y Ejecutable son obligatorios.");
      return;
    }
    
    // Auto-format ID
    const safeId = profile.id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const finalProfile = { ...profile, id: safeId };

    setIsSaving(true);
    try {
      await invoke('save_emulator_profile', { profile: finalProfile });
      onSave();
    } catch (e) {
      alert("Error al guardar: " + e);
    } finally {
      setIsSaving(false);
    }
  };

  const field = (label: string, value: string, onChange: (v: string) => void, placeholder: string = "") => (
    <div className="mb-4">
      <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">{label}</label>
      <input 
        type="text" 
        value={value} 
        onChange={e => onChange(e.target.value)} 
        placeholder={placeholder}
        className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate p-8 w-full max-w-xl shadow-[0_10px_40px_rgba(0,0,0,0.8)] relative">
        <h2 className="text-2xl font-display font-black uppercase tracking-widest text-white drop-shadow-md mb-6">
          {initialProfile ? 'Editar Emulador' : 'Añadir Emulador Local'}
        </h2>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            {field('Nombre Público (Ej: PCSX2 HD)', profile.name, v => {
              if (!initialProfile) {
                const autoId = v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                setProfile(p => ({ ...p, name: v, id: autoId }));
              } else {
                setProfile(p => ({ ...p, name: v }));
              }
            })}
          </div>

          <div className="col-span-1">
            {field('ID Interno (Ej: pcsx2)', profile.id, v => setProfile(p => ({ ...p, id: v })))}
            <p className="text-[9px] text-slate-500 font-mono -mt-3 mb-4">Debe ser único. Usado para vincular descargas.</p>
          </div>

          <div className="col-span-1">
            <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Plataforma Base</label>
            <select 
              value={profile.platform} 
              onChange={e => setProfile(p => ({ ...p, platform: e.target.value }))}
              style={{ colorScheme: 'dark' }}
              className="w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate cursor-pointer mb-4"
            >
              {['PS2', 'PS3', 'Nintendo Switch', 'Wii', 'Wii U', 'PS1', 'GBA', 'NDS', 'Otro'].map(p => (
                <option key={p} value={p} className="bg-black text-slate-200">{p}</option>
              ))}
            </select>
          </div>

          <div className="col-span-2">
            <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">Color de Fondo (Opcional)</label>
            <div className="flex flex-wrap gap-3 mb-4">
              <button
                onClick={() => setProfile(p => ({ ...p, custom_bg: '' }))}
                className={`w-10 h-10 rounded-sm border-2 flex items-center justify-center transition-all bg-black/60 ${!profile.custom_bg ? 'border-gvault-accent scale-110' : 'border-gvault-ornate/30 hover:border-gvault-ornate/60'}`}
                title="Automático"
              >
                <span className="text-gvault-ornate text-[9px] font-black tracking-tighter">AUTO</span>
              </button>
              
              {[
                { val: "from-red-900 to-black", title: "Rojo Sangre" },
                { val: "from-rose-900 to-black", title: "Rosa Carmesí" },
                { val: "from-orange-900 to-black", title: "Naranja Ámbar" },
                { val: "from-amber-900 to-black", title: "Ámbar Oscuro" },
                { val: "from-yellow-900 to-black", title: "Dorado G-Vault" },
                { val: "from-lime-900 to-black", title: "Lima Neón" },
                { val: "from-green-900 to-black", title: "Verde Bosque" },
                { val: "from-emerald-900 to-black", title: "Verde Esmeralda" },
                { val: "from-teal-900 to-black", title: "Verde Azulado (Teal)" },
                { val: "from-cyan-900 to-black", title: "Cian Profundo" },
                { val: "from-sky-900 to-black", title: "Cielo Nocturno" },
                { val: "from-blue-900 to-black", title: "Azul Océano" },
                { val: "from-indigo-900 to-black", title: "Índigo Místico" },
                { val: "from-violet-900 to-black", title: "Violeta Profundo" },
                { val: "from-purple-900 to-black", title: "Morado Neón" },
                { val: "from-fuchsia-900 to-black", title: "Fucsia Intenso" },
                { val: "from-pink-900 to-black", title: "Rosa Chicle" },
                { val: "from-slate-700 to-black", title: "Gris Metálico" },
                { val: "from-zinc-800 to-black", title: "Zinc Oscuro" },
                { val: "from-fuchsia-900 via-purple-900 to-black", title: "Cyberpunk" },
                { val: "from-amber-600 via-orange-900 to-black", title: "Atardecer" },
                { val: "from-cyan-600 via-blue-900 to-black", title: "Aurora Borealis" }
              ].map(color => (
                <button
                  key={color.val}
                  title={color.title}
                  onClick={() => setProfile(p => ({ ...p, custom_bg: color.val }))}
                  className={`w-10 h-10 rounded-sm border-2 bg-gradient-to-br transition-all ${color.val} ${profile.custom_bg === color.val ? 'border-gvault-accent scale-110 shadow-[0_0_10px_rgba(255,255,255,0.3)]' : 'border-white/10 hover:border-white/40'}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">
            Ruta del Ejecutable Local *
          </label>
          <div className="flex gap-2">
            <div className="flex-1 font-mono text-[11px] text-slate-400 bg-black/60 border border-gvault-ornate/30 px-3 py-3 truncate">
              {profile.executable_path || 'Seleccionar...'}
            </div>
            <button onClick={selectExecutable} className="px-4 py-3 bg-gvault-dark border border-gvault-ornate/50 text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors">
              Buscar
            </button>
          </div>
        </div>

        {field('Argumentos de Lanzamiento', profile.cli_arguments, v => setProfile(p => ({ ...p, cli_arguments: v })), '-fullscreen "%ROM%"')}
        <p className="text-[9px] text-slate-500 font-mono -mt-3 mb-6">Usa %ROM% donde deba ir la ruta del juego. (Dejar vacío para auto)</p>

        <div className="mb-4">
          <label className="block text-[10px] font-black text-gvault-ornate uppercase tracking-widest mb-2">
            URL del Logo Personalizado (Opcional)
          </label>
          <div className="flex gap-2">
            <input 
              type="text" 
              value={profile.logo_url || ''} 
              onChange={e => setProfile(p => ({ ...p, logo_url: e.target.value }))} 
              placeholder="https://..."
              className="flex-1 w-full bg-black/60 border border-gvault-ornate/30 text-slate-200 px-4 py-3 font-mono text-[11px] focus:outline-none focus:border-gvault-ornate"
            />
            <button onClick={searchSGDB} className="px-4 py-3 bg-blue-900/40 border border-blue-500/50 text-blue-400 hover:bg-blue-600 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-2">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              SGDB
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-black/60 border border-gvault-ornate/30 mb-8">
          <input 
            type="checkbox" 
            id="reqwine" 
            checked={profile.requires_wine} 
            onChange={e => setProfile(p => ({ ...p, requires_wine: e.target.checked }))} 
            className="w-4 h-4 accent-gvault-accent" 
          />
          <label htmlFor="reqwine" className="text-[10px] font-bold text-slate-300 uppercase tracking-widest cursor-pointer">
            Ejecutar a través de Wine (Si es un emulador .exe)
          </label>
        </div>

        <div className="flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 bg-transparent text-gvault-ornate hover:text-white text-[11px] font-black uppercase tracking-widest transition-colors">
            Cancelar
          </button>
          <button onClick={handleSave} disabled={isSaving} className="flex-1 py-4 bg-gvault-button hover:bg-gvault-button/80 text-white font-black uppercase tracking-widest text-[11px] transition-colors shadow-[0_0_15px_var(--color-gvault-accent)] disabled:opacity-50">
            {isSaving ? 'Guardando...' : 'Guardar Emulador'}
          </button>
        </div>
      </div>
    </div>
  );
};
