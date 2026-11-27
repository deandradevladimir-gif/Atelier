import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { AtelierLogo } from './AtelierLogo';
import { FloatingLanguageSelector } from './FloatingLanguageSelector';

interface UserProfile { name: string; email: string; picture: string; }
interface LoginScreenProps {
  onLoginSuccess: (profile: UserProfile) => void;
  onOfflineLogin?: () => void;
  onResetConfig?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, onResetConfig }) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<'google' | 'nextcloud'>('google');

  // Nextcloud Form State
  const [ncUrl, setNcUrl] = useState('');
  const [ncUser, setNcUser] = useState('');
  const [ncPass, setNcPass] = useState('');

  const handleLogin = async () => {
    setIsLoading(true); setError(null);
    try {
      if (activeTab === 'google') {
        await invoke('save_api_credentials', { clientId: "ignore", clientSecret: "ignore" }); // Triggers 'cloud_provider' = google
        await invoke('authenticate_cloud');
        const profile = await invoke<UserProfile | null>('fetch_user_profile');
        if (profile) {
          onLoginSuccess(profile);
        } else {
          setError(t("login_err_no_profile"));
        }
      } else {
        if (!ncUrl || !ncUser || !ncPass) {
          throw new Error("All fields are required");
        }
        let cleanUrl = ncUrl.trim();
        cleanUrl = cleanUrl.replace(/\/remote\.php\/(web)?dav.*$/, '');
        if (cleanUrl.endsWith('/')) {
            cleanUrl = cleanUrl.slice(0, -1);
        }
        const finalUrl = `${cleanUrl}/remote.php/webdav/`;
        
        await invoke('save_nextcloud_credentials', { url: finalUrl, user: ncUser.trim(), pass: ncPass });
        await invoke('authenticate_cloud');

        // Nextcloud doesn't use standard google drive profile format, but we fetch it to see if it exists.
        const profile = await invoke<UserProfile | null>('fetch_user_profile');
        if (profile) {
          onLoginSuccess(profile);
        } else {
          // If first time Nextcloud, create dummy profile
          const newProfile = { name: ncUser, email: ncUser, picture: "" };
          await invoke('save_user_profile', { profile: newProfile });
          onLoginSuccess(newProfile);
        }
      }
    } catch (e) {
      const errorMsg = String(e).trim() || t("login_err_connect");
      setError(errorMsg);
    }
    finally { setIsLoading(false); }
  };

  const handleCreateProfileGoogle = async () => {
    setIsLoading(true); setError(null);
    try {
      await invoke('save_api_credentials', { clientId: "ignore", clientSecret: "ignore" });
      await invoke('authenticate_cloud');
      const googleProfile = await invoke<UserProfile>('start_google_login');
      await invoke('save_user_profile', { profile: googleProfile });
      onLoginSuccess(googleProfile);
    } catch (e) {
      const errorMsg = String(e).trim() || t("login_err_create");
      setError(errorMsg);
    }
    finally { setIsLoading(false); }
  };

  const handleReset = async () => {
    try {
      await invoke('delete_google_credentials', { libraryDirs: [] });
      localStorage.removeItem("gvault_profile");
      localStorage.setItem("gvault_force_setup", "true");
      if (onResetConfig) onResetConfig();
    } catch (e) {
      alert(t("login_err_reset") + " " + e);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-neutral-800 p-10 rounded-2xl max-w-[420px] w-full shadow-2xl flex flex-col items-center">

        {/* Logo */}
        <div className="w-48 h-48 mx-auto mb-2 flex items-center justify-center relative">
          <AtelierLogo className="w-full h-full drop-shadow-2xl" />
        </div>

        {/* Subtitle */}
        <p className="text-neutral-400 mb-6 text-[13px] text-center">
          {t('login_subtitle')}
        </p>

        {/* Cloud Provider Tabs */}
        <div className="flex w-full bg-[#111] border border-neutral-800 rounded-lg mb-6 p-1 relative">
          {/* Active Indicator */}
          <div
            className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[#1a1a1a] border border-neutral-700 rounded transition-transform duration-300 ease-out"
            style={{ transform: activeTab === 'google' ? 'translateX(0)' : 'translateX(100%)' }}
          />
          <button
            onClick={() => setActiveTab('google')}
            className={`flex-1 py-2 text-xs font-semibold z-10 transition-colors ${activeTab === 'google' ? 'text-white' : 'text-neutral-500'}`}
          >
            {t('login_tab_google')}
          </button>
          <button
            onClick={() => setActiveTab('nextcloud')}
            className={`flex-1 py-2 text-xs font-semibold z-10 transition-colors ${activeTab === 'nextcloud' ? 'text-white' : 'text-neutral-500'}`}
          >
            {t('login_tab_nextcloud')}
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg mb-6 text-xs w-full text-center">
            {error}
          </div>
        )}

        {activeTab === 'google' && (
          <>
            <button
              onClick={handleLogin} disabled={isLoading}
              className="w-full bg-[#111] border border-neutral-700 hover:border-gvault-accent hover:bg-[#1a1a1a] text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-3 disabled:opacity-50 text-sm mb-6 shadow-md"
            >
              {isLoading ? t('login_btn_connecting') : t('login_btn_continue')}
            </button>

            {/* Divider */}
            <div className="flex items-center w-full mb-6">
              <div className="flex-1 h-px bg-neutral-800"></div>
              <span className="px-4 text-[10px] text-neutral-500 uppercase tracking-widest">{t('login_or_new')}</span>
              <div className="flex-1 h-px bg-neutral-800"></div>
            </div>

            <button
              onClick={handleCreateProfileGoogle} disabled={isLoading}
              className="w-full bg-white hover:bg-neutral-200 text-black font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-3 disabled:opacity-50 text-sm shadow-md"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              {t('login_btn_create')}
            </button>
          </>
        )}

        {activeTab === 'nextcloud' && (
          <div className="w-full space-y-3">
            <input
              type="text"
              placeholder={t('login_nc_url') + " (e.g. https://cloud.example.com)"}
              value={ncUrl} onChange={e => setNcUrl(e.target.value)}
              className="w-full bg-[#111] text-sm text-neutral-300 px-4 py-3 rounded border border-neutral-800 focus:outline-none focus:border-gvault-accent transition-colors"
            />
            <input
              type="text"
              placeholder={t('login_nc_user')}
              value={ncUser} onChange={e => setNcUser(e.target.value)}
              className="w-full bg-[#111] text-sm text-neutral-300 px-4 py-3 rounded border border-neutral-800 focus:outline-none focus:border-gvault-accent transition-colors"
            />
            <input
              type="password"
              placeholder={t('login_nc_pass')}
              value={ncPass} onChange={e => setNcPass(e.target.value)}
              className="w-full bg-[#111] text-sm text-neutral-300 px-4 py-3 rounded border border-neutral-800 focus:outline-none focus:border-gvault-accent transition-colors"
            />
            <button
              onClick={handleLogin} disabled={isLoading}
              className="w-full mt-4 bg-gvault-accent/10 border border-gvault-accent hover:bg-gvault-accent hover:text-black text-gvault-accent font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 text-sm shadow-md"
            >
              {isLoading ? t('login_btn_connecting') : t('login_btn_nc')}
            </button>
            <div className="text-center pt-2">
              <a
                href="#"
                onClick={(e) => { e.preventDefault(); invoke('open_url', { url: 'https://nextcloud.com/sign-up/' }) }}
                className="text-[11px] text-neutral-500 hover:text-gvault-accent transition-colors underline"
              >
                {t('login_nc_no_account')}
              </a>
            </div>
          </div>
        )}

        {/* Reset credentials */}
        <button
          onClick={handleReset}
          className="mt-8 text-[11px] text-red-500/70 hover:text-red-400 transition-colors"
        >
          {t('login_btn_reset')}
        </button>
      </div>
      <FloatingLanguageSelector />
    </div>
  );
};
