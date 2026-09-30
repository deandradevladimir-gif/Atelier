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
    <div className="min-h-screen bg-[#050505] text-neutral-100 p-8 overflow-y-auto font-sans flex flex-col items-center justify-center">
      <div className="max-w-3xl w-full mx-auto flex flex-col items-center">
        
        {/* Header Logo & Title */}
        <div className="text-center mb-8 mt-4 flex flex-col items-center">
          <div className="w-28 h-28 mx-auto mb-4 flex items-center justify-center relative">
             <AtelierLogo className="w-full h-full drop-shadow-2xl" />
          </div>
          <h1 className="text-3xl font-display font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-gvault-ornate tracking-widest uppercase">
            {t('setup_title')}
          </h1>
          <p className="text-neutral-400 text-sm">{t('setup_subtitle')}</p>
        </div>

        {/* Main Content Box */}
        <div className="bg-[#0a0a0a] border border-neutral-800 rounded-2xl p-8 shadow-2xl mb-8 w-full">
          
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-4 tracking-tight">{t('setup_why')}</h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              {t('setup_why_desc1')}<strong className="font-bold text-white">{t('setup_why_desc2')}</strong>{t('setup_why_desc3')}
            </p>
          </div>

          {/* Tutorial Step by Step */}
          <div className="bg-black border border-gvault-accent/30 rounded-xl p-6 mb-6 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
            <h3 className="text-lg font-bold text-gvault-accent mb-4">{t('setup_tut_title')}</h3>
            <ol className="space-y-4 text-neutral-300 text-sm leading-relaxed">
              <li dangerouslySetInnerHTML={{ __html: t('setup_tut_1') }} />
              <li dangerouslySetInnerHTML={{ __html: t('setup_tut_2') }} />
              <li dangerouslySetInnerHTML={{ __html: t('setup_tut_3') }} />
              <li dangerouslySetInnerHTML={{ __html: t('setup_tut_4') }} />
              <li dangerouslySetInnerHTML={{ __html: t('setup_tut_5') }} />
              <li dangerouslySetInnerHTML={{ __html: t('setup_tut_6') }} />
            </ol>
          </div>

          {/* SteamGridDB Section */}
          <div className="bg-black border border-gvault-accent/30 rounded-xl p-6 mb-8 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
            <h3 className="text-lg font-bold text-gvault-accent mb-4">{t('setup_sgdb_title')}</h3>
            <p 
              className="text-neutral-300 mb-4 text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: t('setup_sgdb_desc') }}
            />
            <div>
              <label className="block text-[10px] font-bold text-neutral-400 mb-2 uppercase tracking-widest">SteamGridDB API Key (Bearer Token)</label>
              <input
                type="text"
                placeholder="Ex: f4a8d... (Opcional)"
                value={sgdbKey}
                onChange={e => setSgdbKey(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-neutral-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-sm transition-colors shadow-inner"
              />
            </div>
          </div>

          {/* Inputs Section */}
          <div className="space-y-4 mb-8">
            <div>
              <label className="block text-[10px] font-bold text-neutral-400 mb-2 uppercase tracking-widest">Google Client ID</label>
              <input
                type="text"
                placeholder="Ex: 1938230...apps.googleusercontent.com"
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-neutral-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-sm transition-colors shadow-inner"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-neutral-400 mb-2 uppercase tracking-widest">Google Client Secret</label>
              <input
                type="text"
                placeholder="Ex: G0CSPX-xxxxxx_yyyyyy_zzzzzz"
                value={clientSecret}
                onChange={e => setClientSecret(e.target.value)}
                className="w-full bg-[#0a0a0a] border border-neutral-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-sm transition-colors shadow-inner"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm mb-6 text-center">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3">
            <button
              onClick={handleSave}
              disabled={isSaving || !clientId.trim() || !clientSecret.trim()}
              className="w-full bg-[#831818] hover:bg-[#6a1313] disabled:opacity-50 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-all text-base tracking-wide"
            >
              {isSaving ? t('setup_btn_saving') : t('setup_btn_save')}
            </button>

            <button
              onClick={() => onSetupComplete(sgdbKey.trim())}
              disabled={isSaving}
              className="w-full bg-transparent border border-neutral-700 hover:border-gvault-accent hover:text-white text-neutral-400 font-bold py-2 px-6 rounded-lg transition-all text-xs tracking-wide"
            >
              {t('setup_btn_skip')}
            </button>
          </div>
          
          <p className="text-center text-[11px] text-neutral-500 mt-8 px-4">
            {t('setup_footer')}
          </p>
        </div>
      </div>
      <FloatingLanguageSelector />
    </div>
  );
};
