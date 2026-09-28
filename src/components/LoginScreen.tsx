import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { AtelierLogo } from './AtelierLogo';

interface UserProfile { name: string; email: string; picture: string; }
interface LoginScreenProps { 
  onLoginSuccess: (profile: UserProfile) => void; 
  onOfflineLogin?: () => void; 
  onResetConfig?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, onResetConfig }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string|null>(null);

  const handleLogin = async () => {
    setIsLoading(true); setError(null);
    try {
      await invoke('authenticate_drive');
      const profile = await invoke<UserProfile | null>('fetch_user_profile');
      if (profile) {
        onLoginSuccess(profile);
      } else {
        const msg = "NO SE ENCONTRÓ NINGÚN PERFIL. Por favor usa el botón de abajo: 'Crear Perfil con Google'.";
        setError(msg);
      }
    } catch (e) { 
      const errorMsg = String(e).trim() || "Error desconocido al intentar conectar. ¿Cerraste el navegador antes de tiempo?";
      setError(errorMsg); 
    }
    finally { setIsLoading(false); }
  };

  const handleCreateProfile = async () => {
    setIsLoading(true); setError(null);
    try {
      await invoke('authenticate_drive');
      const googleProfile = await invoke<UserProfile>('start_google_login');
      await invoke('save_user_profile', { profile: googleProfile });
      onLoginSuccess(googleProfile);
    } catch (e) { 
      const errorMsg = String(e).trim() || "Error desconocido al intentar crear el perfil.";
      setError(errorMsg); 
    }
    finally { setIsLoading(false); }
  };

  const handleReset = async () => {
    try {
      await invoke('delete_google_credentials', { libraryDirs: [] });
      localStorage.removeItem("gvault_profile");
      if (onResetConfig) onResetConfig();
    } catch (e) {
      alert("Error al borrar credenciales: " + e);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-neutral-800 p-10 rounded-2xl max-w-[420px] w-full shadow-2xl flex flex-col items-center">
        
        {/* Logo */}
        <div className="w-24 h-24 mx-auto mb-4 rounded-3xl shadow-[0_0_30px_var(--color-gvault-accent)] bg-black flex items-center justify-center border border-gvault-accent/50 relative overflow-hidden [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
           <AtelierLogo className="w-20 h-20 absolute z-10 drop-shadow-2xl" />
        </div>

        {/* Title */}
        <h1 className="text-4xl font-display font-black text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-gvault-ornate mb-2 tracking-widest uppercase text-center">
          ATELIER
        </h1>
        
        {/* Subtitle */}
        <p className="text-neutral-400 mb-8 text-[13px] text-center">
          Tu bóveda personal de juegos en la nube
        </p>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-6 text-xs w-full text-center">
            {error}
          </div>
        )}
        
        <button 
          onClick={handleLogin} disabled={isLoading}
          className="w-full bg-[#111] border border-neutral-700 hover:border-gvault-accent hover:bg-[#1a1a1a] text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-3 disabled:opacity-50 text-sm mb-6 shadow-md"
        >
          {isLoading ? 'Conectando...' : 'Continuar con Google Drive'}
        </button>

        {/* Divider */}
        <div className="flex items-center w-full mb-6">
          <div className="flex-1 h-px bg-neutral-800"></div>
          <span className="px-4 text-[10px] text-neutral-500 uppercase tracking-widest">O si eres nuevo</span>
          <div className="flex-1 h-px bg-neutral-800"></div>
        </div>

        <button 
          onClick={handleCreateProfile} disabled={isLoading}
          className="w-full bg-white hover:bg-neutral-200 text-black font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-3 disabled:opacity-50 text-sm shadow-md"
        >
          {/* Google G icon */}
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Crear Perfil con Google
        </button>

        {/* Reset credentials */}
        <button 
          onClick={handleReset} 
          className="mt-8 text-[11px] text-red-500/70 hover:text-red-400 transition-colors"
        >
          Borrar credenciales
        </button>
      </div>
    </div>
  );
};
