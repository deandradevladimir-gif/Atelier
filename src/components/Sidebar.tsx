import React from 'react';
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
  const installedCount = games.filter(g => [GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(g.currentState)).length;
  
  const renderCategory = (id: string, label: string, count?: number) => {
    const isActive = selectedCategory === id && activeTab === "library";
    if (id === "all") {
      // The main "TODOS LOS JUEGOS" category uses the red parallelogram when active
      return (
        <button 
          onClick={() => { setActiveTab("library"); onSelectCategory(id); }}
          className={`w-[105%] -ml-6 pl-10 pr-6 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all duration-300 flex justify-between items-center mb-4 mt-2
            ${isActive ? "text-gvault-text-on-accent bg-gvault-accent border-l-[4px] border-gvault-ornate shadow-lg [clip-path:polygon(0_0,100%_0,95%_100%,0_100%)]" : "text-slate-400 hover:text-white hover:bg-slate-900"}
          `}
        >
          <span>{label}</span>
          {count !== undefined && (
            <span className={`text-[10px] px-2 py-0.5 rounded-full ${isActive ? "border border-gvault-text-on-accent bg-black/20 text-gvault-text-on-accent shadow-inner" : "border border-slate-700 text-slate-500"}`}>
              {count}
            </span>
          )}
        </button>
      );
    }
    
    // Normal categories
    return (
      <button 
        onClick={() => { setActiveTab("library"); onSelectCategory(id); }}
        className={`w-full text-left px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest transition-all duration-300 flex justify-between items-center
          ${isActive ? "text-white" : "text-slate-400 hover:text-white"}
        `}
      >
        <span>{label}</span>
        {count !== undefined && (
          <span className="text-[10px] px-2 py-0.5 rounded-full border border-slate-700 bg-transparent text-slate-500">
            {count}
          </span>
        )}
      </button>
    );
  };

  const genres = Array.from(new Set(games.flatMap(g => g.metadata?.genres || []))).sort();

  return (
    <div className="w-[300px] bg-black border-r-[2px] border-gvault-ornate/40 flex flex-col h-full overflow-hidden relative z-20">
      
      <div className="px-6 py-8 flex flex-col gap-3 shrink-0">
        <button 
          onClick={() => { setActiveTab("library"); onSelectCategory("all"); }} 
          className={`w-full text-left px-5 py-3 text-[12px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-3 rounded-md
          ${activeTab === "library" ? "bg-gvault-accent text-gvault-text-on-accent shadow-lg" : "bg-[#0a0a0a] border border-white/5 hover:border-white/10 text-slate-300"}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>
          MI BIBLIOTECA
        </button>
        <button 
          onClick={() => { setActiveTab("emulators"); }} 
          className={`w-full text-left px-5 py-3 text-[12px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-3 rounded-md
          ${activeTab === "emulators" ? "bg-gvault-accent text-gvault-text-on-accent shadow-lg" : "bg-[#0a0a0a] border border-white/5 hover:border-white/10 text-slate-300"}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
          EMULADORES
        </button>

        <div className="h-4" />

        <button 
          onClick={() => onSidebarAction('pair_android')}
          className="w-full text-left px-5 py-2.5 text-[10px] font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-3 bg-transparent border-[1.5px] border-white/10 hover:border-white/20 text-slate-400 hover:text-white rounded-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>
          VINCULAR ANDROID
        </button>
        <div className="flex items-center gap-2 w-full">
          <button 
            onClick={() => onSidebarAction('turn_off_hdmi')}
            className="flex-1 justify-center px-1 py-2 text-[8px] font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 bg-transparent border-[1.5px] border-white/10 hover:border-white/20 text-slate-400 hover:text-white rounded-md"
            title="Apagar HDMI"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
            APAGAR HDMI
          </button>
          <button 
            onClick={() => onSidebarAction('turn_on_hdmi')}
            className="flex-1 justify-center px-1 py-2 text-[8px] font-black uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 bg-transparent border-[1.5px] border-white/10 hover:border-white/20 text-gvault-accent hover:text-green-400 rounded-md"
            title="Restaurar HDMI"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>
            REST. HDMI
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-6">
        <h3 className="font-display text-[12px] font-bold text-gvault-ornate tracking-[0.1em] mb-4 drop-shadow-md">TU BIBLIOTECA</h3>
        <div className="space-y-1 mb-8">
          {renderCategory("all", "TODOS LOS JUEGOS", games.length)}
          {renderCategory("installed", "INSTALADOS", installedCount)}
          {renderCategory("recent", "JUGADOS RECIENTEMENTE", games.filter(g => g.metadata?.last_played).length)}
          {renderCategory("unplayed", "NUNCA JUGADOS", games.filter(g => !g.metadata?.last_played).length)}
        </div>
        
        {genres.length > 0 && (
          <div className="mb-8">
            <h3 className="font-display text-[12px] font-bold text-gvault-ornate tracking-[0.1em] mb-4 drop-shadow-md">POR GÉNERO</h3>
            <div className="space-y-1 max-h-[250px] overflow-y-auto overflow-x-hidden pr-2 scrollbar-thin scrollbar-thumb-gvault-ornate scrollbar-track-black">
              {genres.map(g => renderCategory(`genre_${g}`, g, games.filter(game => game.metadata?.genres?.includes(g)).length))}
            </div>
          </div>
        )}

        <div>
          <h3 className="font-display text-[12px] font-bold text-gvault-ornate tracking-[0.1em] mb-4 drop-shadow-md">BIBLIOTECA</h3>
          <div className="space-y-1">
            {games.map(game => {
              const isActive = selectedCategory === "game_" + game.id;
              return (
                <div 
                  key={game.id} 
                  onClick={() => onSelectGame(game)}
                  className={`flex items-center gap-3 py-2 cursor-pointer transition-colors border-l-[3px] pl-3 ${isActive ? "border-gvault-accent" : "border-transparent hover:border-slate-700"}`}
                >
                  {game.assets?.logo || game.assets?.cover ? (
                    <img src={game.assets?.cover || game.assets?.logo} alt="" className="w-8 h-8 rounded-md object-cover border border-[#1f2228] shadow-md" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <div className="w-8 h-8 bg-black rounded-md border border-[#1f2228] flex items-center justify-center">
                      <span className="text-[10px] font-bold text-slate-500">{game.title.charAt(0)}</span>
                    </div>
                  )}
                  <span className={`text-[12px] font-black tracking-wide truncate ${isActive ? "text-white drop-shadow-md" : "text-slate-300"}`}>
                    {game.title}
                  </span>
                  {game.currentState === GameState.LOCAL && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-gvault-accent shadow-[0_0_5px_#e51a22]" />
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
