import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';

interface SettingsModalProps {
  profile: any;
  libraryDirs: string[];
  defaultDownloadDir: string | null;
  tempUploadDir: string | null;
  bandwidthLimit: number;
  autostart: boolean;
  sgdbApiKey: string | null;
  onClose: () => void;
  onUpdateDirs: (dirs: string[], defaultDir: string | null, tempDir: string | null, bandwidth: number, autoStart: boolean, apiKey: string) => void;
  onResetCredentials: () => void;
  onLogout: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  libraryDirs,
  defaultDownloadDir,
  tempUploadDir,
  bandwidthLimit,
  autostart,
  sgdbApiKey,
  onClose,
  onUpdateDirs,
  onResetCredentials,
  onLogout
}) => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<string>("general");
  
  const [dirs, setDirs] = useState<string[]>(libraryDirs);
  const [defaultDir, setDefaultDir] = useState<string | null>(defaultDownloadDir);
  const [tempDir, setTempDir] = useState<string | null>(tempUploadDir);
  const [bandwidth, setBandwidth] = useState<number>(bandwidthLimit);
  const [autoStart, setAutoStart] = useState<boolean>(autostart);
  const [apiKey, setApiKey] = useState<string>(sgdbApiKey || "");
  const [customPeer, setCustomPeer] = useState<string>(localStorage.getItem("easytier_custom_peer") || "");
  
  const [currentTheme, setCurrentTheme] = useState<string>(localStorage.getItem("gvault_theme") || "P33R");
  
  // Custom Theme state
  const defaultCustomTheme = {
    dark: "#050505",
    card: "#0a0a0a",
    header: "#000000",
    accent: "#e51a22",
    button: "#e51a22",
    ornate: "#d4af37",
    textOnAccent: "#ffffff",
    filter: "none"
  };
  const [customThemeColors, setCustomThemeColors] = useState(() => {
    try {
      const saved = localStorage.getItem("gvault_custom_theme_colors");
      return saved ? JSON.parse(saved) : defaultCustomTheme;
    } catch {
      return defaultCustomTheme;
    }
  });
  const [savedThemes, setSavedThemes] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem("gvault_saved_themes");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newThemeName, setNewThemeName] = useState("");
  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);
  const [confirmDeleteThemeId, setConfirmDeleteThemeId] = useState<string | null>(null);

  const handleSaveTheme = () => {
    if (!newThemeName.trim()) return;
    let updated = [...savedThemes];
    let themeId = editingThemeId || "USER_" + Date.now();
    
    if (editingThemeId) {
      updated = updated.map(t => t.id === editingThemeId ? { ...t, name: newThemeName.trim(), colors: { ...customThemeColors } } : t);
    } else {
      updated.push({
        id: themeId,
        name: newThemeName.trim(),
        colors: { ...customThemeColors }
      });
    }
    
    setSavedThemes(updated);
    localStorage.setItem("gvault_saved_themes", JSON.stringify(updated));
    setCurrentTheme(themeId);
    setNewThemeName("");
    setEditingThemeId(null);
  };

  const handleEditTheme = (t: any) => {
    setCustomThemeColors(t.colors);
    setNewThemeName(t.name);
    setEditingThemeId(t.id);
    setCurrentTheme("CUSTOM");
  };

  const handleCancelEdit = () => {
    setEditingThemeId(null);
    setNewThemeName("");
    setCurrentTheme(savedThemes.length > 0 ? savedThemes[0].id : "P33R");
  };


  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [resetConfirmText, setResetConfirmText] = useState<string>("");

  useEffect(() => {
    if (currentTheme === "P33R") {
      document.documentElement.removeAttribute("data-theme");
      document.documentElement.removeAttribute("style");
    } else if (currentTheme === "CUSTOM") {
      document.documentElement.setAttribute("data-theme", "CUSTOM");
      document.documentElement.style.setProperty("--theme-dark", customThemeColors.dark);
      document.documentElement.style.setProperty("--theme-card", customThemeColors.card);
      document.documentElement.style.setProperty("--theme-header", customThemeColors.header);
      document.documentElement.style.setProperty("--theme-accent", customThemeColors.accent);
      document.documentElement.style.setProperty("--theme-button", customThemeColors.button);
      document.documentElement.style.setProperty("--theme-ornate", customThemeColors.ornate);
      document.documentElement.style.setProperty("--theme-text-on-accent", customThemeColors.textOnAccent);
      document.documentElement.style.setProperty("--logo-filter", customThemeColors.filter);
    } else if (currentTheme !== "POGR" && currentTheme !== "P2077R") {
      const userTheme = savedThemes.find(t => t.id === currentTheme);
      if (userTheme) {
        document.documentElement.setAttribute("data-theme", "CUSTOM");
        document.documentElement.style.setProperty("--theme-dark", userTheme.colors.dark);
        document.documentElement.style.setProperty("--theme-card", userTheme.colors.card);
        document.documentElement.style.setProperty("--theme-header", userTheme.colors.header || userTheme.colors.dark);
        document.documentElement.style.setProperty("--theme-accent", userTheme.colors.accent);
        document.documentElement.style.setProperty("--theme-button", userTheme.colors.button || userTheme.colors.accent);
        document.documentElement.style.setProperty("--theme-ornate", userTheme.colors.ornate);
        document.documentElement.style.setProperty("--theme-text-on-accent", userTheme.colors.textOnAccent);
        document.documentElement.style.setProperty("--logo-filter", userTheme.colors.filter);
      }
    } else {
      document.documentElement.removeAttribute("style");
      document.documentElement.setAttribute("data-theme", currentTheme);
    }
    localStorage.setItem("gvault_theme", currentTheme);
    localStorage.setItem("gvault_custom_theme_colors", JSON.stringify(customThemeColors));
  }, [currentTheme, customThemeColors, savedThemes]);

  const handleSelectTempDir = async () => {
    try {
      const res = await open({ directory: true, multiple: false, title: "Seleccionar directorio temporal" });
      if (res && typeof res === "string") setTempDir(res);
    } catch (err) { console.error(err); }
  };

  const handleAddDir = async () => {
    try {
      const res = await open({ directory: true, multiple: false, title: "Añadir carpeta de biblioteca" });
      if (res && typeof res === "string" && !dirs.includes(res)) {
        const newDirs = [...dirs, res];
        setDirs(newDirs);
        if (!defaultDir) setDefaultDir(res);
      }
    } catch (err) { console.error(err); }
  };

  const handleRemoveDir = (dir: string) => {
    const newDirs = dirs.filter(d => d !== dir);
    setDirs(newDirs);
    if (defaultDir === dir) setDefaultDir(newDirs.length > 0 ? newDirs[0] : null);
  };

  const handleSave = async () => {
    localStorage.setItem("easytier_custom_peer", customPeer);
    try {
      await invoke("toggle_autostart", { enable: autoStart });
    } catch (e) { console.error("Error setting autostart:", e); }
    onUpdateDirs(dirs, defaultDir, tempDir, bandwidth, autoStart, apiKey);
    onClose();
  };

  const tabs = [
    { id: "general", label: t('settings_tab_general') },
    { id: "temas", label: t('settings_tab_themes') },
    { id: "almacenamiento", label: t('settings_tab_storage') },
    { id: "red", label: t('settings_tab_network') },
    { id: "integraciones", label: t('settings_tab_integrations') },
    { id: "avanzado", label: t('settings_tab_advanced') }
  ];

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[200] p-4 backdrop-blur-sm">
      <div className="bg-black border-[2px] border-gvault-ornate p-8 shadow-[0_10px_50px_rgba(0,0,0,0.9)] max-w-5xl w-full text-slate-100 flex flex-col h-[85vh] [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] relative">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSJ0cmFuc3BhcmVudCIvPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMDIpIi8+Cjwvc3ZnPg==')] opacity-30 pointer-events-none" />
        
        {/* Header */}
        <div className="flex justify-between items-center mb-8 border-b-[2px] border-gvault-ornate/50 pb-4 relative z-10 shrink-0">
          <h2 className="text-3xl font-display font-black uppercase tracking-widest text-white drop-shadow-[0_2px_5px_rgba(197,160,89,0.5)]">
            {t('settings_title')}
          </h2>
          <button onClick={onClose} className="w-10 h-10 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white flex items-center justify-center transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] border border-gvault-ornate/50">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden relative z-10 gap-8 min-h-0">
          {/* Left Sidebar Tabs */}
          <div className="w-[250px] shrink-0 flex flex-col gap-2 overflow-y-auto custom-scrollbar border-r-[1px] border-gvault-ornate/20 pr-4">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full text-left px-5 py-4 font-black uppercase tracking-widest text-[11px] transition-all [clip-path:polygon(4%_0,100%_0,96%_100%,0%_100%)] border ${activeTab === tab.id ? "bg-gvault-accent text-white border-transparent shadow-[0_0_15px_var(--color-gvault-accent)] translate-x-2" : "bg-black text-slate-400 border-gvault-ornate/30 hover:bg-gvault-dark hover:text-gvault-ornate hover:border-gvault-ornate"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Content Area */}
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-4 pb-4">
            
            {/* TAB: GENERAL */}
            {activeTab === "general" && (
              <div className="flex flex-col gap-8 animate-fade-in">
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t('settings_profile_active')}</h3>
                  <div className="flex items-center gap-6 bg-black/60 p-6 border-[1px] border-gvault-ornate/30 shadow-lg [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]">
                    <img src={profile.picture} alt="Avatar" className="w-16 h-16 border-[2px] border-gvault-ornate [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] object-cover" />
                    <div className="flex-1">
                      <p className="font-display font-black text-2xl uppercase tracking-wider text-white">{profile.name}</p>
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">{profile.email}</p>
                    </div>
                    <button onClick={onLogout} className="px-6 py-3 bg-gvault-dark hover:bg-gvault-accent text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">
                      {t('settings_logout')}
                    </button>
                  </div>
                </section>
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t('settings_system')}</h3>
                  <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-display font-black uppercase text-white tracking-widest">{t('settings_autostart_title')}</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t('settings_autostart_desc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={autoStart} onChange={(e) => setAutoStart(e.target.checked)} />
                      <div className="w-11 h-6 bg-black border-[2px] border-gvault-ornate/50 peer-focus:outline-none peer peer-checked:after:translate-x-[1.1rem] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-gvault-ornate after:border-transparent after:border after:h-[14px] after:w-[14px] after:transition-all peer-checked:bg-gvault-button [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] after:[clip-path:polygon(20%_0,100%_0,80%_100%,0%_100%)]" />
                    </label>
                  </div>
                  
                  <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between">
                    <div>
                      <h4 className="font-display font-black uppercase text-white tracking-widest">{t('settings_language')}</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t('settings_language_desc')}</p>
                    </div>
                    <div className="relative">
                      <select
                        value={i18n.language}
                        onChange={(e) => {
                          const newLang = e.target.value;
                          i18n.changeLanguage(newLang);
                          localStorage.setItem('gvault_language', newLang);
                        }}
                        style={{ colorScheme: 'dark' }}
                        className="bg-[#050505] appearance-none text-white text-[11px] font-bold tracking-widest uppercase p-3 pr-10 border-[1px] border-gvault-ornate/50 w-56 focus:outline-none focus:border-gvault-accent transition-colors cursor-pointer shadow-inner"
                      >
                        <option value="es" className="bg-[#0a0a0a] text-white">Español</option>
                        <option value="en" className="bg-[#0a0a0a] text-white">English (Inglés)</option>
                        <option value="pt" className="bg-[#0a0a0a] text-white">Português (Portugués)</option>
                        <option value="zh" className="bg-[#0a0a0a] text-white">中文 (Chino)</option>
                        <option value="ja" className="bg-[#0a0a0a] text-white">日本語 (Japonés)</option>
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gvault-ornate">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB: TEMAS */}
            {activeTab === "temas" && (
              <div className="flex flex-col gap-8 animate-fade-in">
                <section>
                  {/* TAB: TEMAS */}
<h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t("settings_themes_saved")}</h3>
                  <div className="grid grid-cols-4 gap-4">
                    <button
                      onClick={() => setCurrentTheme("P33R")}
                      className={`p-4 border flex flex-col items-center gap-3 transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${currentTheme === "P33R" ? "bg-black border-[#e51a22] shadow-[0_0_15px_var(--color-gvault-accent)]" : "bg-black/50 border-gvault-ornate/30 hover:border-gvault-ornate"}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#e51a22] shadow-[0_0_15px_#e51a22]" />
                      <span className="font-black uppercase tracking-widest text-[10px] text-white">P33R</span>
                    </button>
                    <button
                      onClick={() => setCurrentTheme("POGR")}
                      className={`p-4 border flex flex-col items-center gap-3 transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${currentTheme === "POGR" ? "bg-black border-[#0ea5e9] shadow-[0_0_20px_rgba(14,165,233,0.3)]" : "bg-black/50 border-gvault-ornate/30 hover:border-gvault-ornate"}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#0ea5e9] shadow-[0_0_15px_#0ea5e9]" />
                      <span className="font-black uppercase tracking-widest text-[10px] text-white">POGR</span>
                    </button>
                    <button
                      onClick={() => setCurrentTheme("P2077R")}
                      className={`p-4 border flex flex-col items-center gap-3 transition-all [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${currentTheme === "P2077R" ? "bg-black border-[#fce300] shadow-[0_0_20px_rgba(252,227,0,0.3)]" : "bg-black/50 border-gvault-ornate/30 hover:border-gvault-ornate"}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#fce300] shadow-[0_0_15px_#fce300]" />
                      <span className="font-black uppercase tracking-widest text-[10px] text-white">P2077R</span>
                    </button>
                    
                    {savedThemes.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setCurrentTheme(t.id)}
                        className={`p-4 border flex flex-col items-center gap-3 transition-all relative group [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] ${currentTheme === t.id ? "bg-black border-gvault-accent shadow-[0_0_20px_var(--color-gvault-accent)]" : "bg-black/50 border-gvault-ornate/30 hover:border-gvault-ornate"}`}
                        style={{ borderColor: currentTheme === t.id ? t.colors.accent : undefined }}
                      >
                        <div className="w-10 h-10 rounded-full" style={{ backgroundColor: t.colors.accent, boxShadow: `0 0 15px ${t.colors.accent}` }} />
                        <span className="font-black uppercase tracking-widest text-[10px] text-white truncate w-full text-center">{t.name}</span>
                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex gap-1">
                          <div 
                            className="p-1 bg-gvault-button hover:bg-white text-white hover:text-black rounded cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditTheme(t);
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                          </div>
                          <div 
                            className="p-1 bg-red-500 hover:bg-red-600 text-white rounded cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteThemeId(t.id);
                            }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          </div>
                        </div>

                        {confirmDeleteThemeId === t.id && (
                          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-2 z-20">
                            <span className="text-[9px] font-bold text-white mb-2 text-center leading-tight">{t("settings_theme_delete", { name: t.name })}</span>
                            <div className="flex gap-2">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteThemeId(null);
                                }}
                                className="px-3 py-1 bg-gvault-dark border border-gvault-ornate/50 text-white text-[9px] rounded font-bold"
                              >{t("settings_theme_no")}</button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const upd = savedThemes.filter(x => x.id !== t.id);
                                  setSavedThemes(upd);
                                  localStorage.setItem("gvault_saved_themes", JSON.stringify(upd));
                                  if (currentTheme === t.id) setCurrentTheme("P33R");
                                  if (editingThemeId === t.id) handleCancelEdit();
                                  setConfirmDeleteThemeId(null);
                                }}
                                className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white text-[9px] rounded font-bold"
                              >{t("settings_theme_yes")}</button>
                            </div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </section>
                
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4 flex items-center justify-between">
                    {t("theme_editor_title", {defaultValue: "Theme Editor"})}
                    <button 
                      onClick={() => setCurrentTheme("CUSTOM")}
                      className={`px-4 py-2 text-[10px] border [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-all ${currentTheme === "CUSTOM" ? "bg-gvault-accent text-white border-transparent shadow-[0_0_10px_var(--color-gvault-accent)]" : "bg-gvault-dark border-gvault-ornate text-gvault-ornate hover:bg-black hover:text-white"}`}
                    >
                      {currentTheme === "CUSTOM" ? t("theme_test_active") : t("theme_test_colors")}
                    </button>
                  </h3>
                  
                  <div className={`bg-black/60 border-[1px] border-gvault-ornate/30 p-6 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md transition-opacity ${currentTheme !== "CUSTOM" && "opacity-50"}`}>
                    <div className="grid grid-cols-2 gap-6">
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_primary", {defaultValue: "Primary Color (Accent)"})}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.accent}</span>
                          <input type="color" value={customThemeColors.accent} onChange={(e) => setCustomThemeColors({...customThemeColors, accent: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_secondary", {defaultValue: "Secondary Color (Borders)"})}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.ornate}</span>
                          <input type="color" value={customThemeColors.ornate} onChange={(e) => setCustomThemeColors({...customThemeColors, ornate: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_bg_dark", {defaultValue: "Main Background (Dark)"})}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.dark}</span>
                          <input type="color" value={customThemeColors.dark} onChange={(e) => setCustomThemeColors({...customThemeColors, dark: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_bg_cards", {defaultValue: "Card Background"})}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.card}</span>
                          <input type="color" value={customThemeColors.card} onChange={(e) => setCustomThemeColors({...customThemeColors, card: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_btn_primary", {defaultValue: "Primary Button"})}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.button || customThemeColors.accent}</span>
                          <input type="color" value={customThemeColors.button || customThemeColors.accent} onChange={(e) => setCustomThemeColors({...customThemeColors, button: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_bg_top", {defaultValue: "Top Bar Background"})}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.header || customThemeColors.dark}</span>
                          <input type="color" value={customThemeColors.header || customThemeColors.dark} onChange={(e) => setCustomThemeColors({...customThemeColors, header: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_text_on_button")}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">{customThemeColors.textOnAccent}</span>
                          <input type="color" value={customThemeColors.textOnAccent} onChange={(e) => setCustomThemeColors({...customThemeColors, textOnAccent: e.target.value})} disabled={currentTheme !== "CUSTOM"} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0" />
                        </div>
                      </label>
                      <label className="flex items-center justify-between bg-black p-3 border border-gvault-ornate/20">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{t("theme_logo_filter", {defaultValue: "Logo Filter (CSS)"})}</span>
                        <select 
                          value={customThemeColors.filter} 
                          onChange={(e) => setCustomThemeColors({...customThemeColors, filter: e.target.value})} 
                          disabled={currentTheme !== "CUSTOM"} 
                          className="bg-gvault-dark text-white text-[10px] font-mono p-2 border border-gvault-ornate/30 w-32 focus:outline-none focus:border-gvault-accent"
                        >
                          <option value="none">{t("theme_filter_red")}</option>
                          <option value="hue-rotate(210deg) saturate(1.2)">{t("theme_filter_blue")}</option>
                          <option value="hue-rotate(60deg) saturate(2)">{t("theme_filter_yellow")}</option>
                          <option value="hue-rotate(110deg) saturate(1.5)">{t("theme_filter_green")}</option>
                          <option value="hue-rotate(260deg) saturate(1.5)">{t("theme_filter_purple")}</option>
                          <option value="grayscale(100%) brightness(1.5)">{t("theme_filter_silver")}</option>
                          <option value="invert(1) hue-rotate(180deg)">{t("theme_filter_cyan")}</option>
                        </select>
                      </label>
                    </div>
                    
                    <div className="mt-6 pt-6 border-t border-gvault-ornate/30 flex items-center gap-4">
                       <input 
                         type="text" 
                         placeholder={t("theme_name_placeholder", {defaultValue: "Theme name..."})} 
                         value={newThemeName}
                         onChange={(e) => setNewThemeName(e.target.value)}
                         disabled={currentTheme !== "CUSTOM"}
                         className="flex-1 bg-black border-[2px] border-gvault-ornate/50 px-4 py-2 text-white focus:outline-none focus:border-gvault-accent font-black tracking-widest uppercase text-[10px] [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] disabled:opacity-50"
                       />
                       {editingThemeId && (
                         <button
                           onClick={handleCancelEdit}
                           className="px-4 py-2 bg-gvault-dark hover:bg-black text-gvault-ornate font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] text-[10px] border border-gvault-ornate/50"
                         >{t("btn_cancel")}</button>
                       )}
                       <button
                         onClick={handleSaveTheme}
                         disabled={currentTheme !== "CUSTOM" || !newThemeName.trim()}
                         className="px-6 py-2 bg-gvault-button hover:bg-white text-white hover:text-black font-black uppercase tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] disabled:opacity-50 disabled:bg-slate-800 disabled:text-slate-500 text-[10px]"
                       >
                         {editingThemeId ? t("theme_update") : t("theme_save_new", {defaultValue: "Save New"})}
                       </button>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB: ALMACENAMIENTO */}
            {activeTab === "almacenamiento" && (
              <div className="flex flex-col gap-8 animate-fade-in">
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t("settings_storage_disks")}</h3>
                  <div className="flex flex-col gap-4">
                    {dirs.length === 0 ? (
                      <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest italic bg-black/40 p-4 border border-slate-800">
                        {t("settings_storage_none")}
                      </p>
                    ) : (
                      dirs.map((dir) => (
                        <div key={dir} className={`flex items-center justify-between p-4 border-[1px] ${defaultDir === dir ? "bg-gvault-accent/10 border-gvault-accent" : "bg-black/60 border-gvault-ornate/30"} [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md`}>
                          <div className="flex items-center gap-4 overflow-hidden">
                            <svg className={`shrink-0 ${defaultDir === dir ? "text-gvault-accent" : "text-gvault-ornate"}`} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <ellipse cx="12" cy="5" rx="9" ry="3" />
                              <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
                              <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                            </svg>
                            <span className="truncate font-mono text-[11px] tracking-wider text-slate-300" title={dir}>{dir}</span>
                            {defaultDir === dir && (
                              <span className="shrink-0 bg-gvault-accent text-[9px] uppercase font-black px-2 py-1 text-white ml-2 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] tracking-widest">
                                {t("settings_storage_default")}
                              </span>
                            )}
                          </div>
                          <div className="flex gap-3 shrink-0">
                            {defaultDir !== dir && (
                              <button onClick={() => setDefaultDir(dir)} className="text-[10px] font-black uppercase tracking-widest text-gvault-ornate hover:text-white px-3 py-1.5 bg-gvault-dark hover:bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors">{t("settings_storage_make_default")}</button>
                            )}
                            <button onClick={() => handleRemoveDir(dir)} className="text-red-500 hover:text-white p-2 hover:bg-gvault-accent border border-transparent hover:border-red-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                    <button onClick={handleAddDir} className="mt-2 flex items-center justify-center gap-3 w-full py-4 bg-gvault-card hover:bg-gvault-dark border border-gvault-ornate/50 hover:border-gvault-accent text-gvault-ornate hover:text-white transition-colors font-black text-[10px] uppercase tracking-widest [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>{t("settings_storage_add")}</button>
                  </div>
                </section>
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t("settings_temp_dir")}</h3>
                  <p className="text-slate-500 font-bold text-[10px] uppercase tracking-widest mb-4">
                    {t("settings_temp_dir_desc")}
                  </p>
                  <div className="flex items-center justify-between p-4 bg-black/60 border-[1px] border-gvault-ornate/30 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
                    <div className="flex items-center gap-4 overflow-hidden">
                      <svg className="shrink-0 text-gvault-ornate" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>
                      <span className="truncate font-mono text-[11px] text-slate-300">{tempDir || t("settings_temp_use_default")}</span>
                    </div>
                    <div className="flex gap-3 shrink-0">
                      <button onClick={handleSelectTempDir} className="text-[10px] font-black uppercase tracking-widest text-gvault-ornate hover:text-white px-4 py-2 bg-gvault-dark hover:bg-black border border-gvault-ornate/50 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors">{t("settings_btn_change")}</button>
                      {tempDir && (
                        <button onClick={() => setTempDir(null)} className="text-red-500 hover:text-white p-2 hover:bg-gvault-accent border border-transparent hover:border-red-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] transition-colors" title={t("settings_btn_restore")}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB: RED */}
            {activeTab === "red" && (
              <div className="flex flex-col gap-8 animate-fade-in">
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t("settings_bandwidth")}</h3>
                  <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <h4 className="font-display font-black uppercase text-white tracking-widest">{t("settings_bandwidth_limit")}</h4>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t("settings_bandwidth_desc")}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <input type="number" min="0" max="1000" value={bandwidth} onChange={(e) => setBandwidth(parseInt(e.target.value) || 0)} className="bg-black border-[2px] border-gvault-ornate/50 px-3 py-2 text-white text-right w-24 focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]" />
                        <span className="text-gvault-ornate text-[10px] font-black tracking-widest uppercase">MB/s</span>
                      </div>
                    </label>
                  </div>
                </section>
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t("settings_p2p")}</h3>
                  <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md">
                    <label className="flex flex-col gap-3">
                      <div>
                        <h4 className="font-display font-black uppercase text-white tracking-widest">
                          {t("settings_p2p_server")} <span className="text-gvault-ornate text-[9px]">{t("settings_optional")}</span>
                        </h4>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                          {t("settings_p2p_desc")}
                        </p>
                      </div>
                      <input type="text" placeholder={t("settings_p2p_placeholder")} value={customPeer} onChange={(e) => setCustomPeer(e.target.value)} className="bg-black border-[2px] border-gvault-ornate/50 px-4 py-3 text-white w-full focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)]" />
                    </label>
                  </div>
                </section>
              </div>
            )}

            {/* TAB: INTEGRACIONES */}
            {activeTab === "integraciones" && (
              <div className="flex flex-col gap-8 animate-fade-in">
                <section>
                  <h3 className="text-[12px] font-black text-gvault-ornate uppercase tracking-widest mb-4">{t("settings_integrations")}</h3>
                  <div className="bg-black/60 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md flex items-center justify-between">
                    <div>
                      <h4 className="font-display font-black uppercase text-white tracking-widest">{t("settings_sgdb_key")}</h4>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t("settings_sgdb_desc")}</p>
                    </div>
                    <input type="password" placeholder={t("settings_sgdb_placeholder")} value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="bg-black border-[2px] border-gvault-ornate/50 px-3 py-2 text-white w-48 focus:outline-none focus:border-gvault-accent font-mono tracking-wider [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]" />
                  </div>
                </section>
              </div>
            )}

            {/* TAB: AVANZADO */}
            {activeTab === "avanzado" && (
              <div className="flex flex-col gap-8 animate-fade-in">
                <section>
                  <h3 className="text-[12px] font-black text-gvault-accent uppercase tracking-widest mb-4">{t("settings_danger")}</h3>
                  <div className="bg-black/80 border-[1px] border-gvault-accent/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-gvault-accent/50" />
                    <div className="flex items-center justify-between pl-4">
                      <div>
                        <h4 className="font-display font-black uppercase text-white tracking-widest">{t("settings_reset_google")}</h4>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t("settings_reset_google_desc")}</p>
                      </div>
                      {!showResetConfirm && (
                        <button onClick={() => setShowResetConfirm(true)} className="px-6 py-3 bg-gvault-card hover:bg-gvault-accent text-gvault-accent hover:text-white text-[10px] font-black uppercase tracking-widest border border-gvault-accent/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">{t("settings_btn_delete")}</button>
                      )}
                    </div>
                    {showResetConfirm && (
                      <div className="mt-5 pt-5 border-t border-gvault-accent/20 pl-4">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gvault-accent mb-3">
                          <span dangerouslySetInnerHTML={{ __html: t("settings_reset_confirm_msg") }} />
                        </p>
                        <div className="flex gap-3">
                          <input type="text" value={resetConfirmText} onChange={(e) => setResetConfirmText(e.target.value)} placeholder="BORRAR" className="flex-1 bg-black border-[2px] border-gvault-accent/50 px-4 py-2 text-white focus:outline-none focus:border-gvault-accent font-mono tracking-widest [clip-path:polygon(2%_0,100%_0,98%_100%,0%_100%)]" />
                          <button onClick={onResetCredentials} disabled={resetConfirmText !== "BORRAR"} className="px-6 bg-gvault-button hover:bg-white disabled:bg-slate-800 text-black font-black uppercase tracking-widest transition-colors disabled:text-slate-500 [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">Confirmar</button>
                          <button onClick={() => { setShowResetConfirm(false); setResetConfirmText(""); }} className="px-6 bg-gvault-dark hover:bg-black text-gvault-ornate font-black uppercase tracking-widest border border-gvault-ornate/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">{t("settings_cancel", {defaultValue: "Cancelar"})}</button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="bg-black/80 border-[1px] border-gvault-ornate/30 p-5 [clip-path:polygon(1%_0,100%_0,99%_100%,0%_100%)] shadow-md mt-4 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-gvault-ornate/50" />
                    <div className="flex items-center justify-between pl-4">
                      <div>
                        <h4 className="font-display font-black uppercase text-white tracking-widest">{t("settings_clear_cache")}</h4>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{t("settings_clear_cache_desc")}</p>
                      </div>
                      <button onClick={async () => { try { await invoke("clear_catalog_cache"); alert(t("settings_cache_cleared")); } catch (err) { alert(t("settings_error") + err); } }} className="px-6 py-3 bg-gvault-card hover:bg-gvault-dark text-gvault-ornate hover:text-white text-[10px] font-black uppercase tracking-widest border border-gvault-ornate/50 transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]">{t("settings_btn_clear_cache")}</button>
                    </div>
                  </div>
                </section>
              </div>
            )}

          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 mt-2 border-t-[2px] border-gvault-ornate/50 flex justify-end gap-4 relative z-10 shrink-0">
          <button onClick={onClose} className="px-8 py-3 font-black text-gvault-ornate hover:text-white uppercase tracking-widest hover:bg-black transition-colors [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)] border border-transparent hover:border-gvault-ornate/50">{t("btn_cancel")}</button>
          <button onClick={handleSave} className="px-10 py-3 bg-gvault-button hover:bg-white text-white hover:text-black font-black uppercase tracking-widest shadow-[0_0_15px_var(--color-gvault-accent)] transition-all transform hover:scale-105 [clip-path:polygon(5%_0,100%_0,95%_100%,0%_100%)]">{t("settings_btn_save")}</button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
