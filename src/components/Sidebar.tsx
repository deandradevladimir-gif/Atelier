import React from 'react';
import { useTranslation } from 'react-i18next';
import { Game, GameState } from '../types';

interface SidebarProps {
  games: Game[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onSidebarAction: (action: string) => void;
  onSelectGame: (game: Game) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ games, selectedCategory, onSelectCategory, activeTab, setActiveTab, onSidebarAction, onSelectGame }) => {
  const { t } = useTranslation();
  return (
    <div className="w-[300px] bg-gvault-header border-r-[2px] border-gvault-ornate/40 flex flex-col h-full overflow-hidden relative z-20">
      
      <div className="px-6 pt-[80px] pb-6 flex flex-col gap-3 shrink-0">
        <button 
          onClick={() => { setActiveTab("library"); onSelectCategory("all"); }} 
          className={`w-full text-left px-5 py-3 text-[12px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-3 rounded-md
          ${activeTab === "library" ? "bg-gvault-accent text-gvault-text-on-accent shadow-lg" : "bg-[#0a0a0a] border border-white/5 hover:border-white/10 text-slate-300"}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>
          {t('library')}
        </button>

        <button 
          onClick={() => { setActiveTab("emulators"); onSelectCategory("all"); }} 
          className={`w-full text-left px-5 py-3 text-[12px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-3 rounded-md
          ${activeTab === "emulators" ? "bg-gvault-accent text-white shadow-[0_0_15px_var(--color-gvault-accent)]" : "bg-[#0a0a0a] border border-white/5 hover:border-white/10 text-slate-300"}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="2" ry="2"/><path d="M12 2v20"/><path d="M17 12h-5"/><path d="M12 12H7"/></svg>
          {t('emulators')}
        </button>

        <div className="h-2" />

        <button 
          onClick={() => onSidebarAction('pair_android')}
          className="w-full text-left px-5 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-3 bg-transparent border-[1.5px] border-white/10 hover:border-white/20 text-slate-400 hover:text-white rounded-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
          {t('sb_link_android', {defaultValue: 'VINCULAR ANDROID'})}
        </button>
        <div className="flex items-center gap-2 w-full">
          <button 
            onClick={() => onSidebarAction('turn_off_hdmi')}
            className="flex-1 justify-center px-1 py-2 text-[8px] font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 bg-transparent border-[1.5px] border-white/10 hover:border-white/20 text-slate-400 hover:text-white rounded-md"
            title={t('sb_power_hdmi', {defaultValue: 'Apagar HDMI'})}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            {t('sb_power_hdmi_upper', {defaultValue: 'APAGAR HDMI'})}
          </button>
          <button 
            onClick={() => onSidebarAction('turn_on_hdmi')}
            className="flex-1 justify-center px-1 py-2 text-[8px] font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 bg-transparent border-[1.5px] border-white/10 hover:border-white/20 text-gvault-accent hover:text-green-400 rounded-md"
            title={t('sb_rest_hdmi_title', {defaultValue: 'Restaurar HDMI'})}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>
            {t('sb_rest_hdmi', {defaultValue: 'REST. HDMI'})}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6">
        {/* Steam-like compact filters */}
        <div className="flex flex-col gap-3 mb-4 mt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 font-black text-[12px] tracking-widest text-white">
              {activeTab === "emulators" ? t('sb_emulators', {defaultValue: "EMULADORES"}) : t('sb_games', {defaultValue: "JUEGOS"})}
            </div>
            
            <div className="flex items-center gap-1 bg-[#111] rounded-md border border-white/10 p-1 shadow-inner">
              {/* Friends (Cloud) */}
              <button 
                onClick={() => onSelectCategory(selectedCategory === "friends" ? "all" : "friends")}
                className={`p-1.5 rounded transition-all duration-300 ${selectedCategory === "friends" ? "bg-gvault-accent text-white shadow-[0_0_8px_var(--color-gvault-accent)]" : "text-slate-500 hover:text-white hover:bg-white/10"}`}
                title={t("filter_friends", {defaultValue: "De Amigos"})}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </button>
              
              {/* Recent (Clock) */}
              <button 
                onClick={() => onSelectCategory(selectedCategory === "recent" ? "all" : "recent")}
                className={`p-1.5 rounded transition-all duration-300 ${selectedCategory === "recent" ? "bg-gvault-accent text-white shadow-[0_0_8px_var(--color-gvault-accent)]" : "text-slate-500 hover:text-white hover:bg-white/10"}`}
                title={t("filter_recent", {defaultValue: "Jugados Recientemente"})}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </button>
              
              {/* Installed (Play) */}
              <button 
                onClick={() => onSelectCategory(selectedCategory === "installed" ? "all" : "installed")}
                className={`p-1.5 rounded transition-all duration-300 ${selectedCategory === "installed" ? "bg-gvault-accent text-white shadow-[0_0_8px_var(--color-gvault-accent)]" : "text-slate-500 hover:text-white hover:bg-white/10"}`}
                title={t("app_installed_menu", {defaultValue: "Installed"})}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </button>
            </div>
          </div>
          
          <div className="h-px w-full bg-gradient-to-r from-gvault-ornate/50 to-transparent"></div>
        </div>

        <div>
          <div className="space-y-1 mt-2">
            {games
              .filter(game => {
                if (selectedCategory === "installed") return [GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(game.currentState);
                if (selectedCategory === "recent") return !!game.metadata?.last_played;
                if (selectedCategory === "unplayed") return !game.metadata?.last_played;
                if (selectedCategory === "owned") return !game.friend_library_id;
                if (selectedCategory === "friends") return !!game.friend_library_id;
                if (selectedCategory.startsWith("genre_")) return game.metadata?.genres?.includes(selectedCategory.replace("genre_", ""));
                return true;
              })
              .map(game => {
              const isActive = false;
              return (
                <div 
                  key={game.id} 
                  onClick={() => onSelectGame(game)}
                  className={`flex items-center gap-3 py-2 cursor-pointer transition-colors border-l-[3px] pl-3 ${isActive ? "border-gvault-accent bg-white/5" : "border-transparent hover:border-slate-700 hover:bg-white/5"} rounded-r-md`}
                >
                  {game.assets?.logo || game.assets?.cover ? (
                    <img src={game.assets?.cover || game.assets?.logo} alt="" className="w-8 h-8 rounded-md object-cover border border-[#1f2228] shadow-md" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <div className="w-8 h-8 bg-black rounded-md border border-[#1f2228] flex items-center justify-center">
                      <span className="text-[10px] font-bold text-slate-500">{game.title.charAt(0)}</span>
                    </div>
                  )}
                  <span className={`text-[12px] font-black tracking-wide truncate ${isActive ? "text-white drop-shadow-md" : "text-slate-400"}`}>
                    {game.title}
                  </span>
                  {game.currentState === GameState.LOCAL && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-gvault-accent shadow-[0_0_5px_#e51a22] mr-3" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
