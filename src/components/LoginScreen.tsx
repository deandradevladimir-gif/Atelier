import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface UserProfile { name: string; email: string; picture: string; }
interface LoginScreenProps { onLoginSuccess: (profile: UserProfile) => void; onOfflineLogin?: () => void; }

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);

  const handleLogin = async () => {
    setIsLoading(true); setError(null);
    try {
      await invoke('authenticate_drive');
      const profile = await invoke<UserProfile | null>('fetch_user_profile');
      if (profile) onLoginSuccess(profile);
      else setError("No se pudo obtener el perfil.");
    } catch (e) { setError(String(e)); }
    finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gvault-dark flex items-center justify-center p-4">
      <div className="bg-gvault-card border border-gvault-ornate/20 p-8 rounded-2xl max-w-md w-full shadow-2xl text-center [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">
        <div className="w-24 h-24 mx-auto mb-6 bg-black rounded-2xl flex items-center justify-center border border-gvault-accent/50 shadow-[0_0_20px_var(--color-gvault-accent)]">
          <span className="text-5xl font-display font-black text-gvault-accent">L</span>
        </div>
        <h1 className="text-3xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-gvault-ornate mb-2 tracking-widest uppercase">Bienvenido a Atelier</h1>
        <p className="text-slate-400 mb-8">Inicia sesión con Google Drive para continuar</p>
        
        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-6 text-[11px]">{error}</div>}
        
        <button 
          onClick={handleLogin} disabled={isLoading}
          className="w-full bg-white hover:bg-slate-100 text-slate-900 font-bold py-3 px-6 rounded-lg transition-transform hover:scale-105 flex items-center justify-center gap-3 disabled:opacity-50"
        >
          {isLoading ? 'Conectando...' : 'Continuar con Google Drive'}
        </button>

        <button onClick={async () => {
          try { await invoke('delete_google_credentials'); alert("Credenciales borradas."); } catch(e) { alert(e); }
        }} className="mt-6 text-[10px] text-red-500/70 hover:text-red-400 transition-colors">
          Borrar credenciales locales
        </button>
      </div>
    </div>
  );
};
