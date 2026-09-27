import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { AtelierLogo } from './AtelierLogo';

interface SetupScreenProps {
  onSetupComplete: (sgdbKey: string) => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({ onSetupComplete }) => {
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [sgdbKey, setSgdbKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!clientId.trim() || !clientSecret.trim()) {
      setError('Faltan credenciales de Google');
      return;
    }
    
    setIsSaving(true);
    setError(null);
    try {
      await invoke('save_api_credentials', {
        clientId: clientId.trim(),
        clientSecret: clientSecret.trim()
      });
      onSetupComplete(sgdbKey.trim());
    } catch (e) {
      setError(String(e));
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-neutral-100 p-12 overflow-y-auto font-sans flex flex-col items-center justify-center">
      <div className="max-w-4xl w-full mx-auto flex flex-col items-center">
        
        {/* Header Logo & Title */}
        <div className="text-center mb-12 mt-8 flex flex-col items-center">
          <div className="w-28 h-28 mx-auto mb-8 rounded-3xl shadow-[0_0_40px_var(--color-gvault-accent)] bg-black flex items-center justify-center border border-gvault-accent/50 relative overflow-hidden [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
             <AtelierLogo className="w-24 h-24 absolute z-10 drop-shadow-2xl" />
          </div>
          <h1 className="text-5xl font-display font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-gvault-ornate tracking-widest uppercase">
            Bienvenido a ATELIER
          </h1>
          <p className="text-neutral-400 text-xl">Configuración Inicial: Tus Propias Llaves</p>
        </div>

        {/* Main Content Box */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-3xl p-12 shadow-2xl mb-12 w-full">
          
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-white mb-6 tracking-tight">¿Por qué necesito hacer esto?</h2>
            <p className="text-slate-300 text-lg leading-relaxed">
              Para garantizar tu máxima privacidad y asegurar que la aplicación siempre funcione al máximo de velocidad (sin bloqueos por uso masivo), Atelier se conecta directamente a <strong className="font-bold text-white">tu propia cuenta de Google Drive</strong> usando una vía privada. Para esto, necesitas crear tus propias credenciales en Google Cloud (es gratis y toma 2 minutos).
            </p>
          </div>

          {/* Tutorial Step by Step */}
          <div className="bg-black border border-gvault-accent/30 rounded-2xl p-10 mb-10 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
            <h3 className="text-xl font-bold text-gvault-accent mb-8">Tutorial Paso a Paso</h3>
            <ol className="space-y-6 text-neutral-300 text-base leading-relaxed">
              <li>
                1. Ve a la <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-gvault-ornate hover:underline font-semibold">Consola de Google Cloud</a> (activa la Verificación en 2 pasos si te lo pide). Presiona <strong className="text-white font-semibold">Ctrl + O</strong>, haz clic en "<strong className="text-white font-semibold">Proyecto nuevo</strong>", ponle un nombre y dale a <strong className="text-white font-semibold">Crear</strong>. Luego, vuelve a presionar <strong className="text-white font-semibold">Ctrl + O</strong> y selecciona tu nuevo proyecto.
              </li>
              <li>
                2. Busca "<strong className="text-white font-semibold">Google Drive API</strong>" arriba, entra al primer resultado y dale a "<strong className="text-white font-semibold">Habilitar</strong>".
              </li>
              <li>
                3. Ve a "API y Servicios" &gt; "Pantalla de consentimiento de OAuth". Haz clic en <strong className="text-white font-semibold">Comenzar</strong>. Elige tu correo y un nombre para la app. Luego, elige <strong className="text-white font-semibold">Usuarios externos</strong> y dale <strong className="text-white font-semibold">Siguiente</strong> hasta <strong className="text-white font-semibold">Finalizar</strong>.
              </li>
              <li>
                4. Ve a la sección <strong className="text-white font-semibold">Público</strong>, baja a "Usuarios de prueba", clic en <strong className="text-white font-semibold">Add users</strong> y añade <strong className="text-white font-semibold">tu correo de Google</strong> (luego dale a Guardar).
              </li>
              <li>
                5. Ve a "Clientes" y dale a <strong className="text-white font-semibold">Crear cliente de OAuth</strong> (tipo: App de escritorio). Copia tu <strong className="text-white font-semibold">ID de cliente</strong> y <strong className="text-white font-semibold">Secreto del cliente</strong> y pégalos aquí abajo.
              </li>
              <li>
                6. Guarda los cambios abajo, inicia sesión con Google <strong className="text-white font-semibold">usando el mismo correo</strong> del paso 4, ¡y listo!
              </li>
            </ol>
          </div>

          {/* SteamGridDB Section */}
          <div className="bg-black border border-gvault-accent/30 rounded-2xl p-10 mb-12 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
            <h3 className="text-xl font-bold text-gvault-accent mb-6">Integración con SteamGridDB (Opcional)</h3>
            <p className="text-neutral-300 mb-8 text-base leading-relaxed">
              Atelier puede descargar automáticamente portadas, banners y logos para tus juegos. Para habilitarlo, crea una clave de API gratuita en <a href="https://steamgriddb.com/profile/preferences/api" target="_blank" rel="noreferrer" className="text-gvault-ornate hover:underline">steamgriddb.com/profile/preferences/api</a> e ingrésala abajo.
            </p>
            <div>
              <label className="block text-[11px] font-bold text-neutral-400 mb-3 uppercase tracking-widest">SteamGridDB API Key (Bearer Token)</label>
              <input
                type="text"
                placeholder="Ej: f4a8d... (Opcional)"
                value={sgdbKey}
                onChange={e => setSgdbKey(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-neutral-700 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-gvault-accent font-mono text-base transition-colors shadow-inner"
              />
            </div>
          </div>

          {/* Inputs Section */}
          <div className="space-y-8 mb-12">
            <div>
              <label className="block text-[11px] font-bold text-neutral-400 mb-3 uppercase tracking-widest">Google Client ID</label>
              <input
                type="text"
                placeholder="Ej: 1938230...apps.googleusercontent.com"
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-neutral-700 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-gvault-accent font-mono text-base transition-colors shadow-inner"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-neutral-400 mb-3 uppercase tracking-widest">Google Client Secret</label>
              <input
                type="text"
                placeholder="Ej: G0CSPX-xxxxxx_yyyyyy_zzzzzz"
                value={clientSecret}
                onChange={e => setClientSecret(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-neutral-700 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-gvault-accent font-mono text-base transition-colors shadow-inner"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 text-red-400 text-base mb-8 text-center">
              {error}
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={isSaving || !clientId.trim() || !clientSecret.trim()}
            className="w-full bg-[#831818] hover:bg-[#6a1313] disabled:opacity-50 text-white font-bold py-5 px-8 rounded-xl shadow-lg transition-all text-xl tracking-wide"
          >
            {isSaving ? "Guardando..." : "Guardar y Continuar"}
          </button>
          
          <p className="text-center text-[11px] text-neutral-500 mt-8 px-4">
            Estas claves solo se guardarán localmente en tu computadora. Nunca se enviarán a ningún otro servidor.
          </p>
        </div>
      </div>
    </div>
  );
};
