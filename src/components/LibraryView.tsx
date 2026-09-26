import React, { useState } from 'react';
import { Game, GameState } from '../types';
import Grid from './Grid';
import RecentGamesCarousel from './RecentGamesCarousel';

interface LibraryViewProps {
  games: Game[];
  friends: any[];
  onGameAction: (action: string, game: Game) => void;
  onSelectGame: (game: Game) => void;
  categoryTitle: string;
}

import { WindowsIcon, SwitchIcon, PS1Icon, GBAIcon, PS2Icon } from './PlatformIcons';

const getPlatformDetails = (platform: string) => {
  const p = platform.toLowerCase();
  if (p.includes('advance') || p.includes('gba')) return {
    iconComponent: <GBAIcon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(128,0,255,0.4)', invert: false,
    customText: null, customClass: null
  };
  if (p.includes('switch') || p.includes('nintendo')) return {
    iconComponent: <SwitchIcon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain brightness-0 invert" />,
    color: 'rgba(229,26,34,0.4)', invert: true, customText: null, customClass: null
  };
  if (p.includes('windows') || p.includes('pc')) return {
    iconComponent: <WindowsIcon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(0,150,255,0.4)', invert: false, customText: null, customClass: null
  };
  if (p.includes('ps1') || p === 'playstation') return {
    iconComponent: <PS1Icon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(255,200,0,0.4)', invert: false, customText: null, customClass: null
  };
  if (p.includes('ps2')) return {
    iconComponent: <PS2Icon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(0,100,255,0.4)', invert: false, 
    customText: null, customClass: null
  };
  return { iconComponent: null, color: 'rgba(212,175,55,0.4)', invert: false, customText: platform.substring(0, 3), customClass: "text-gvault-ornate" };
};

const LibraryView: React.FC<LibraryViewProps> = ({ games, friends, onGameAction, onSelectGame, categoryTitle }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  
  const [filterState, setFilterState] = useState("TODOS LOS ESTADOS");
  const [filterGenre, setFilterGenre] = useState("TODOS LOS GÉNEROS");
  const [sortOrder, setSortOrder] = useState("ORDENAR POR NOVEDAD");

  // Apply global filters (Search, State, Genre) first
  let globalFilteredGames = games.filter(g => {
    if (searchQuery && !g.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    
    if (filterState === "INSTALADOS") {
      if (![GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(g.currentState)) return false;
    } else if (filterState === "EN LA NUBE") {
      if (g.currentState !== GameState.CLOUD) return false;
    }
    
    if (filterGenre !== "TODOS LOS GÉNEROS") {
      if (!g.metadata?.genres?.includes(filterGenre)) return false;
    }
    
    return true;
  });

  // Derive platforms from the globally filtered games
  const platforms = Array.from(new Set(globalFilteredGames.map(g => g.platform || 'PC WINDOWS'))).sort();
  const allGenres = Array.from(new Set(games.flatMap(g => g.metadata?.genres || []))).sort();

  // Apply platform filter for the Grid
  let displayGames = selectedPlatform 
    ? globalFilteredGames.filter(g => (g.platform || 'PC WINDOWS') === selectedPlatform)
    : globalFilteredGames;

  // Apply sorting
  displayGames.sort((a, b) => {
    if (sortOrder === "ALFABÉTICO") {
      return a.title.localeCompare(b.title);
    } else if (sortOrder === "MÁS JUGADO") {
      return (b.metadata?.playtime_seconds || 0) - (a.metadata?.playtime_seconds || 0);
    } else {
      // ORDENAR POR NOVEDAD
      const dateA = a.metadata?.date_added || "";
      const dateB = b.metadata?.date_added || "";
      return dateB.localeCompare(dateA);
    }
  });

  return (
    <div className="p-10 max-w-[1800px] mx-auto w-full flex flex-col h-full overflow-y-auto custom-scrollbar">
      
      {/* Novedades y Recientes (Only show if we are not deep into a platform and searching) */}
      {!selectedPlatform && !searchQuery && (
        <RecentGamesCarousel games={games} onAction={onGameAction} onSelectGame={onSelectGame} />
      )}

      {/* Separator */}
      {!selectedPlatform && !searchQuery && (
        <div className="w-full h-px bg-slate-800 my-8 shadow-[0_0_10px_rgba(212,175,55,0.2)] relative">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-1 bg-gvault-ornate shadow-[0_0_15px_#d4af37]" />
        </div>
      )}

      {/* Toolbar: Search and Filters */}
      <div className="flex gap-2 mb-10 w-full items-stretch h-12">
        {/* Search Bar */}
        <div className="flex-1 relative h-full">
          {/* Border Wrapper for \ slant */}
          <div className="absolute inset-0 [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)] bg-gvault-ornate/40 p-[1px]">
            <input 
              type="text" 
              placeholder="BUSCAR JUEGO..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-full bg-[#050505] text-[#58647a] placeholder-[#58647a] px-8 focus:outline-none font-display font-medium uppercase tracking-[0.15em] text-[12px] [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)]"
            />
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex gap-2 h-full">
          {/* Dropdown 1 */}
          <div className="relative min-w-[200px] h-full">
            <div className="absolute inset-0 [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)] bg-gvault-ornate/40 p-[1px]">
              <select 
                value={filterState}
                onChange={(e) => setFilterState(e.target.value)}
                className="w-full h-full bg-gradient-to-b from-[#2a2a2a] to-[#1a1a1a] text-gvault-ornate font-black uppercase tracking-[0.1em] text-[10px] pl-8 pr-10 focus:outline-none appearance-none cursor-pointer [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)]"
              >
                <option value="TODOS LOS ESTADOS">TODOS LOS ESTADOS</option>
                <option value="INSTALADOS">INSTALADOS</option>
                <option value="EN LA NUBE">EN LA NUBE</option>
              </select>
              <div className="absolute inset-y-0 right-6 flex items-center pointer-events-none">
                <svg width="8" height="6" viewBox="0 0 10 6" fill="#d4af37"><path d="M0 0l5 6 5-6z"/></svg>
              </div>
            </div>
          </div>
          
          {/* Dropdown 2 */}
          <div className="relative min-w-[200px] h-full">
            <div className="absolute inset-0 [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)] bg-gvault-ornate/40 p-[1px]">
              <select 
                value={filterGenre}
                onChange={(e) => setFilterGenre(e.target.value)}
                className="w-full h-full bg-gradient-to-b from-[#2a2a2a] to-[#1a1a1a] text-gvault-ornate font-black uppercase tracking-[0.1em] text-[10px] pl-8 pr-10 focus:outline-none appearance-none cursor-pointer [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)]"
              >
                <option value="TODOS LOS GÉNEROS">TODOS LOS GÉNEROS</option>
                {allGenres.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <div className="absolute inset-y-0 right-6 flex items-center pointer-events-none">
                <svg width="8" height="6" viewBox="0 0 10 6" fill="#d4af37"><path d="M0 0l5 6 5-6z"/></svg>
              </div>
            </div>
          </div>

          {/* Dropdown 3 */}
          <div className="relative min-w-[220px] h-full">
            <div className="absolute inset-0 [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)] bg-gvault-ornate/40 p-[1px]">
              <select 
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full h-full bg-gradient-to-b from-[#2a2a2a] to-[#1a1a1a] text-gvault-ornate font-black uppercase tracking-[0.1em] text-[10px] pl-8 pr-10 focus:outline-none appearance-none cursor-pointer [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)]"
              >
                <option value="ORDENAR POR NOVEDAD">ORDENAR POR NOVEDAD</option>
                <option value="ALFABÉTICO">ALFABÉTICO</option>
                <option value="MÁS JUGADO">MÁS JUGADO</option>
              </select>
              <div className="absolute inset-y-0 right-6 flex items-center pointer-events-none">
                <svg width="8" height="6" viewBox="0 0 10 6" fill="#d4af37"><path d="M0 0l5 6 5-6z"/></svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Area */}
      {selectedPlatform || searchQuery ? (
        <div className="flex-1 animate-in fade-in duration-500">
          <div className="flex items-center gap-4 mb-8">
            {selectedPlatform && (
              <button 
                onClick={() => setSelectedPlatform(null)} 
                className="text-gvault-ornate hover:text-black flex items-center gap-2 bg-black hover:bg-gvault-ornate px-6 py-3 border border-gvault-ornate/50 uppercase text-[10px] font-black tracking-widest transition-colors [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)] shadow-md"
              >
                <span>←</span> VOLVER
              </button>
            )}
            <h2 className="text-3xl font-bold text-white font-display uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
              {selectedPlatform || categoryTitle}
            </h2>
          </div>
          <Grid games={displayGames} friends={friends} onGameAction={onGameAction} onSelectGame={onSelectGame} />
        </div>
      ) : (
        <div className="flex-1 animate-in fade-in duration-500">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 pb-12">
            {platforms.map(p => {
              const count = globalFilteredGames.filter(g => (g.platform || 'PC WINDOWS') === p).length;
              if (count === 0 && (searchQuery || filterState !== "TODOS LOS ESTADOS" || filterGenre !== "TODOS LOS GÉNEROS")) return null;
              const details = getPlatformDetails(p);
              return (
                <div 
                  key={p} 
                  onClick={() => setSelectedPlatform(p)} 
                  className="relative group cursor-pointer aspect-[3/4] w-full max-w-[240px] mx-auto hover:-translate-y-2 transition-transform duration-500"
                >
                  {/* Border Wrapper */}
                  <div className="absolute inset-0 [clip-path:polygon(10px_0,100%_0,calc(100%-10px)_100%,0_100%)] bg-gvault-ornate/30 group-hover:bg-gvault-ornate transition-colors duration-500 p-[1px] shadow-2xl">
                    
                    {/* Inner Content */}
                    <div className="w-full h-full bg-[#070707] [clip-path:polygon(10px_0,100%_0,calc(100%-10px)_100%,0_100%)] flex flex-col justify-between items-center py-12 relative overflow-hidden">
                      
                      {/* Background gradient / glow */}
                      <div 
                        className="absolute top-10 left-1/2 -translate-x-1/2 w-40 h-40 blur-[40px] opacity-40 group-hover:opacity-80 transition-opacity duration-700 pointer-events-none"
                        style={{ backgroundColor: details.color }}
                      />

                      {/* Logo */}
                      <div className="h-16 flex items-center justify-center z-10 w-full px-8 relative">
                        {details.iconComponent ? (
                          details.iconComponent
                        ) : (
                          <span className={details.customClass || "fallback-text text-4xl text-gvault-ornate font-black text-center"}>
                            {details.customText || p.substring(0, 3)}
                          </span>
                        )}
                      </div>

                      {/* Text Bottom */}
                      <div className="flex flex-col items-center gap-3 z-10 mt-auto px-4">
                        <h3 className="text-[17px] font-display font-bold uppercase text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] text-center tracking-[0.1em] leading-tight">
                          {p}
                        </h3>
                        <div className="text-gvault-ornate text-[10px] font-black uppercase tracking-[0.15em]">
                          {globalFilteredGames.filter(g => (g.platform || 'PC WINDOWS') === p).length} JUEGOS
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryView;
