import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';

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
      setError(t('setup.error_missing'));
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
    <div className="min-h-screen bg-gvault-dark text-slate-100 p-8 overflow-y-auto">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10 mt-8">
          <div className="w-24 h-24 mx-auto mb-4 rounded-2xl shadow-[0_0_15px_rgba(56,189,248,0.5)] bg-slate-800 flex items-center justify-center border border-slate-700">
             <span className="font-black text-4xl text-gvault-accent">L</span>
          </div>
          <h1 className="text-4xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-gvault-accent to-blue-500 tracking-tight">
            {t('setup.welcome')}
          </h1>
          <p className="text-slate-400 text-lg">{t('setup.subtitle')}</p>
        </div>

        <div className="bg-gvault-card border border-slate-700 rounded-2xl p-8 shadow-2xl mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">{t('setup.why')}</h2>
          <p className="text-slate-300 mb-6 leading-relaxed">{t('setup.why_desc')}</p>

          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-8">
            <h3 className="text-xl font-semibold text-gvault-accent mb-4">{t('setup.tutorial')}</h3>
            <ol className="list-decimal list-inside space-y-4 text-slate-300">
              <li>{t('setup.step1')}</li>
              <li>{t('setup.step2')}</li>
              <li>{t('setup.step3')}</li>
              <li>{t('setup.step4')}</li>
              <li>{t('setup.step5')}</li>
              <li>{t('setup.step6')}</li>
            </ol>
          </div>

          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-8">
            <h3 className="text-xl font-semibold text-gvault-accent mb-4">{t('setup.steamgrid')}</h3>
            <p className="text-slate-300 mb-4 text-sm leading-relaxed">
              {t('setup.steamgrid_desc')}
            </p>
            <div>
              <label className="block text-sm font-bold text-slate-400 mb-2">{t('setup.sgdb_key_label')}</label>
              <input
                type="text"
                placeholder={t('setup.sgdb_key_ph')}
                value={sgdbKey}
                onChange={e => setSgdbKey(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-sm"
              />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-400 mb-2">{t('setup.client_id')}</label>
              <input
                type="text"
                placeholder={t('setup.client_id_ph')}
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-400 mb-2">{t('setup.client_secret')}</label>
              <input
                type="text"
                placeholder={t('setup.client_secret_ph')}
                value={clientSecret}
                onChange={e => setClientSecret(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-gvault-accent font-mono text-sm"
              />
            </div>

            {error && (
              <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleSave}
              disabled={isSaving || !clientId.trim() || !clientSecret.trim()}
              className="w-full bg-gvault-accent hover:bg-gvault-accent/90 disabled:opacity-50 text-white font-bold py-4 px-6 rounded-lg shadow-lg shadow-gvault-accent/20 transition-all text-lg"
            >
              {isSaving ? t('setup.saving') : t('setup.save_continue')}
            </button>
            <p className="text-center text-xs text-slate-500 mt-4">
              {t('setup.local_only')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
