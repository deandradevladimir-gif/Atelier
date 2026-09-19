import React from 'react';
import { Game, GameState } from '../types';

interface SidebarProps {
  games: Game[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ games, selectedCategory, onSelectCategory, activeTab, setActiveTab }) => {
  const installedCount = games.filter(g => [GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(g.currentState)).length;
  
  const renderCategory = (id: string, label: string, count?: number) => {
    const isActive = selectedCategory === id;
    return (
      <button 
        onClick={() => onSelectCategory(id)}
        className={`w-full text-left px-4 py-2 text-sm font-semibold uppercase tracking-wider transition-all duration-300 relative overflow-hidden group
          ${isActive ? "text-white bg-gvault-accent pl-6 shadow-lg shadow-gvault-accent/30 scale-[1.02] [clip-path:polygon(0_0,95%_0,100%_100%,0%_100%)]" : "text-slate-400 hover:text-white hover:pl-6 hover:bg-white/5"}
        `}
      >
        {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-gvault-ornate shadow-[0_0_10px_rgba(197,160,89,0.8)]" />}
        <span className="relative z-10 flex justify-between items-center pr-2">
          {label}
          {count !== undefined && (
            <span className={`text-xs px-2 py-0.5 rounded-full border ${isActive ? "border-white/30 bg-black/20" : "border-slate-700 bg-black/40 text-slate-500"}`}>
              {count}
            </span>
          )}
        </span>
      </button>
    );
  };

  const genres = Array.from(new Set(games.flatMap(g => g.metadata?.genres || []))).sort();

  return (
    <div className="w-72 bg-gvault-card border-r border-black/50 shadow-2xl flex flex-col h-full overflow-y-auto hidden md:flex relative z-20">
      <div className="h-1 w-full bg-gradient-to-r from-gvault-ornate via-gvault-accent to-transparent opacity-80" />
      
      <div className="p-4 flex flex-col gap-2">
        <button onClick={() => { setActiveTab("library"); onSelectCategory("all"); }} className={`w-full text-left px-4 py-2 text-sm font-semibold uppercase tracking-wider transition-all duration-300 rounded flex items-center gap-2 ${activeTab === "library" ? "bg-gvault-accent text-white shadow-[0_0_10px_rgba(229,26,34,0.5)]" : "bg-black/40 text-slate-400 hover:text-white hover:bg-white/10"}`}>
          Mi Biblioteca
        </button>
        <button onClick={() => { setActiveTab("emulators"); }} className={`w-full text-left px-4 py-2 text-sm font-semibold uppercase tracking-wider transition-all duration-300 rounded flex items-center gap-2 ${activeTab === "emulators" ? "bg-gvault-accent text-white shadow-[0_0_10px_rgba(229,26,34,0.5)]" : "bg-black/40 text-slate-400 hover:text-white hover:bg-white/10"}`}>
          Emuladores
        </button>
      </div>

      {activeTab === "library" && (
        <div className="p-6 pb-2 flex-1 overflow-y-auto custom-scrollbar">
          <h3 className="font-display text-xs font-bold text-gvault-ornate uppercase tracking-[0.2em] mb-4 drop-shadow-md">Tu Biblioteca</h3>
          <div className="space-y-2">
            {renderCategory("all", "Todos los juegos", games.length)}
            {renderCategory("installed", "Instalados", installedCount)}
            {renderCategory("recent", "Jugados Recientemente", games.filter(g => g.metadata?.last_played).length)}
            {renderCategory("unplayed", "Nunca Jugados", games.filter(g => !g.metadata?.last_played).length)}
          </div>
          
          {genres.length > 0 && (
            <>
              <h3 className="font-display text-xs font-bold text-gvault-ornate uppercase tracking-[0.2em] mt-8 mb-4 drop-shadow-md">Por Género</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-2">
                {genres.map(g => renderCategory(`genre_${g}`, g, games.filter(game => game.metadata?.genres?.includes(g)).length))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Sidebar;
