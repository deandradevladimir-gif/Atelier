import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { AtelierLogo } from './AtelierLogo';
import { FloatingLanguageSelector } from './FloatingLanguageSelector';

interface SetupScreenProps {
  onSetupComplete: (sgdbKey: string) => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({ onSetupComplete }) => {
  const { t } = useTranslation();
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [sgdbKey, setSgdbKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!clientId.trim() || !clientSecret.trim()) {
      setError(t('setup_err_creds'));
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
          <div className="w-48 h-48 mx-auto mb-8 flex items-center justify-center relative">
             <AtelierLogo className="w-full h-full drop-shadow-2xl" />
          </div>
          <h1 className="text-5xl font-display font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-gvault-ornate tracking-widest uppercase">
            {t('setup_title')}
          </h1>
          <p className="text-neutral-400 text-xl">{t('setup_subtitle')}</p>
        </div>

        {/* Main Content Box */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-3xl p-12 shadow-2xl mb-12 w-full">
          
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-white mb-6 tracking-tight">{t('setup_why')}</h2>
            <p className="text-slate-300 text-lg leading-relaxed">
              {t('setup_why_desc1')}<strong className="font-bold text-white">{t('setup_why_desc2')}</strong>{t('setup_why_desc3')}
            </p>
          </div>

          {/* Tutorial Step by Step */}
          <div className="bg-black border border-gvault-accent/30 rounded-2xl p-10 mb-10 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
            <h3 className="text-xl font-bold text-gvault-accent mb-8">{t('setup_tut_title')}</h3>
            <ol className="space-y-6 text-neutral-300 text-base leading-relaxed">
              <li>1. {t('setup_tut_1')}</li>
              <li>2. {t('setup_tut_2')}</li>
              <li>3. {t('setup_tut_3')}</li>
              <li>4. {t('setup_tut_4')}</li>
              <li>5. {t('setup_tut_5')}</li>
              <li>6. {t('setup_tut_6')}</li>
            </ol>
          </div>

          {/* SteamGridDB Section */}
          <div className="bg-black border border-gvault-accent/30 rounded-2xl p-10 mb-12 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
            <h3 className="text-xl font-bold text-gvault-accent mb-6">{t('setup_sgdb_title')}</h3>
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
            {isSaving ? t('setup_btn_saving') : t('setup_btn_save')}
          </button>
          
          <p className="text-center text-[11px] text-neutral-500 mt-8 px-4">
            {t('setup_footer')}
          </p>
        </div>
      </div>
      <FloatingLanguageSelector />
    </div>
  );
};
