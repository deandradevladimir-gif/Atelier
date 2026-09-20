import React, { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';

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
    <div className="min-h-screen bg-[#050505] text-slate-100 p-12 overflow-y-auto font-sans flex flex-col items-center justify-center">
      <div className="max-w-4xl w-full mx-auto flex flex-col items-center">
        
        {/* Header Logo & Title */}
        <div className="text-center mb-12 mt-8 flex flex-col items-center">
          <div className="w-28 h-28 mx-auto mb-8 rounded-3xl shadow-[0_0_40px_rgba(56,189,248,0.2)] bg-black flex items-center justify-center border border-slate-700/50 relative overflow-hidden">
             {/* Simulating the logo visually */}
             <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-transparent z-0"></div>
             <img src="/ludus-logo.png" alt="LUDUS" className="w-full h-full object-cover scale-110 z-10 drop-shadow-2xl" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          </div>
          <h1 className="text-5xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400 tracking-tight">
            Bienvenido a LUDUS
          </h1>
          <p className="text-slate-400 text-xl">Configuración Inicial: Tus Propias Llaves</p>
        </div>

        {/* Main Content Box */}
        <div className="bg-[#0a0a0a] border border-slate-800 rounded-3xl p-12 shadow-2xl mb-12 w-full">
          
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-white mb-6 tracking-tight">¿Por qué necesito hacer esto?</h2>
            <p className="text-slate-300 text-lg leading-relaxed">
              Para garantizar tu máxima privacidad y asegurar que la aplicación siempre funcione al máximo de velocidad (sin bloqueos por uso masivo), Ludus se conecta directamente a <strong className="font-bold text-white">tu propia cuenta de Google Drive</strong> usando una vía privada. Para esto, necesitas crear tus propias credenciales en Google Cloud (es gratis y toma 2 minutos).
            </p>
          </div>

          {/* Tutorial Step by Step */}
          <div className="bg-slate-900/50 border border-slate-700/50 rounded-2xl p-10 mb-10">
            <h3 className="text-xl font-bold text-red-500 mb-8">Tutorial Paso a Paso</h3>
            <ol className="space-y-6 text-slate-300 text-base leading-relaxed">
              <li>
                1. Ve a la <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline font-semibold">Consola de Google Cloud</a> (activa la Verificación en 2 pasos si te lo pide). Presiona <strong className="text-white font-semibold">Ctrl + O</strong>, haz clic en "<strong className="text-white font-semibold">Proyecto nuevo</strong>", ponle un nombre y dale a <strong className="text-white font-semibold">Crear</strong>. Luego, vuelve a presionar <strong className="text-white font-semibold">Ctrl + O</strong> y selecciona tu nuevo proyecto.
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
          <div className="bg-slate-900/50 border border-slate-700/50 rounded-2xl p-10 mb-12">
            <h3 className="text-xl font-bold text-red-500 mb-6">Integración con SteamGridDB (Opcional)</h3>
            <p className="text-slate-300 mb-8 text-base leading-relaxed">
              Ludus puede descargar automáticamente portadas, banners y logos para tus juegos. Para habilitarlo, crea una clave de API gratuita en <a href="https://steamgriddb.com/profile/preferences/api" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">steamgriddb.com/profile/preferences/api</a> e ingrésala abajo.
            </p>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-3">SteamGridDB API Key (Bearer Token)</label>
              <input
                type="text"
                placeholder="Ej: f4a8d... (Opcional)"
                value={sgdbKey}
                onChange={e => setSgdbKey(e.target.value)}
                className="w-full bg-[#1e293b] border border-slate-700/80 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-slate-500 font-mono text-base transition-colors shadow-inner"
              />
            </div>
          </div>

          {/* Inputs Section */}
          <div className="space-y-8 mb-12">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-3">Google Client ID</label>
              <input
                type="text"
                placeholder="Ej: 1938230...apps.googleusercontent.com"
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-slate-800 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-slate-600 font-mono text-base transition-colors shadow-inner"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-3">Google Client Secret</label>
              <input
                type="text"
                placeholder="Ej: G0CSPX-xxxxxx_yyyyyy_zzzzzz"
                value={clientSecret}
                onChange={e => setClientSecret(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-slate-800 rounded-xl px-6 py-4 text-white focus:outline-none focus:border-slate-600 font-mono text-base transition-colors shadow-inner"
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
          
          <p className="text-center text-[11px] text-slate-500 mt-8 px-4">
            Estas claves solo se guardarán localmente en tu computadora. Nunca se enviarán a ningún otro servidor.
          </p>
        </div>
      </div>
    </div>
  );
};
