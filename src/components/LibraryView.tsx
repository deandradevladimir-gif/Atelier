import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Game, GameState } from '../types';
import Grid from './Grid';
import RecentGamesCarousel from './RecentGamesCarousel';

const genreMap: Record<string, string> = {
  "ACCIÓN": "genre_action",
  "ANIME": "genre_anime",
  "AVENTURA": "genre_adventure",
  "DEPORTES": "genre_sports",
  "HORROR": "genre_horror",
  "INDIE": "genre_indie",
  "LUCHA": "genre_fighting",
  "PLATAFORMAS": "genre_platformer",
  "RPG": "genre_rpg",
  "SIMULACIÓN": "genre_simulation",
  "TERROR": "genre_terror",
  "ESTRATEGIA": "genre_strategy",
  "CARRERAS": "genre_racing",
  "MULTIJUGADOR": "genre_multiplayer",
  "SHOOTER": "genre_shooter",
  "PUZZLE": "genre_puzzle",
  "CASUAL": "genre_casual",
  "MÚSICA": "genre_music"
};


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
    customText: null, customClass: null,
    displayName: "Game Boy Advance"
  };
  if (p.includes('switch') || p.includes('nintendo')) return {
    iconComponent: <SwitchIcon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain brightness-0 invert" />,
    color: 'rgba(229,26,34,0.4)', invert: true, customText: null, customClass: null,
    displayName: "Nintendo Switch"
  };
  if (p.includes('ps2') || p.includes('pcsx2')) return {
    iconComponent: <PS2Icon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(0,100,255,0.4)', invert: false, 
    customText: null, customClass: null,
    displayName: "PlayStation 2"
  };
  if (p.includes('ps1') || p === 'playstation') return {
    iconComponent: <PS1Icon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(255,200,0,0.4)', invert: false, customText: null, customClass: null,
    displayName: "PlayStation 1"
  };
  if (p.includes('windows') || p === 'pc' || (p.includes('pc') && !p.includes('pcsx2'))) return {
    iconComponent: <WindowsIcon className="h-full w-full opacity-90 group-hover:opacity-100 transition-opacity duration-500 [&>svg]:h-full [&>svg]:w-full [&>svg]:object-contain" />,
    color: 'rgba(0,150,255,0.4)', invert: false, customText: null, customClass: null,
    displayName: "PC Windows"
  };
  return { 
    iconComponent: null, 
    color: 'rgba(212,175,55,0.4)', 
    invert: false, 
    customText: platform.substring(0, 3).toUpperCase(), 
    customClass: "text-gvault-ornate",
    displayName: platform.toUpperCase()
  };
};



const LibraryView: React.FC<LibraryViewProps> = ({ games, friends, onGameAction, onSelectGame, categoryTitle }) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  
  const [showFilters, setShowFilters] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) setShowFilters(false);
    };
    if (showFilters) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showFilters]);
  
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [sortOrder] = useState(t("sort_newest"));

  // Apply global filters (Search, State, Genre) first
  let globalFilteredGames = games.filter(g => {
    if (searchQuery && !g.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    
    if (selectedStates.length > 0) {
      const isInstalled = [GameState.LOCAL, GameState.MOUNTED, GameState.RUNNING].includes(g.currentState);
      const isCloud = g.currentState === GameState.CLOUD;
      const isOwned = !g.friend_library_id;
      const isFriend = !!g.friend_library_id;
      
      const matchInstalled = selectedStates.includes(t("filter_installed")) && isInstalled;
      const matchCloud = selectedStates.includes(t("filter_cloud")) && isCloud;
      const matchOwned = selectedStates.includes(t("filter_owned")) && isOwned;
      const matchFriend = selectedStates.includes(t("filter_friends")) && isFriend;
      const matchPlayed = selectedStates.includes(t("filter_played")) && !!g.metadata?.last_played;
      const matchUnplayed = selectedStates.includes(t("filter_unplayed")) && !g.metadata?.last_played;
      
      if (!matchInstalled && !matchCloud && !matchOwned && !matchFriend && !matchPlayed && !matchUnplayed) return false;
    }
    
    if (selectedGenres.length > 0) {
      if (!g.metadata?.genres?.some((genre: string) => selectedGenres.includes(genre))) return false;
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
              placeholder={t("search_placeholder")} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-full bg-[#050505] text-[#58647a] placeholder-[#58647a] px-8 focus:outline-none font-display font-medium uppercase tracking-[0.15em] text-[12px] [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)]"
            />
          </div>
        </div>
        
        {/* Filters */}
        <div className="flex gap-2 h-full relative" ref={filterRef}>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`h-full px-6 flex items-center gap-2 bg-[#050505] hover:bg-[#111] text-gvault-ornate transition-colors border border-gvault-ornate/20 shadow-md [clip-path:polygon(0_0,calc(100%-12px)_0,100%_100%,12px_100%)] ${showFilters ? 'bg-[#111] border-gvault-ornate/50' : ''}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span className="text-[12px] font-black uppercase tracking-widest">{t("filters_btn")}</span>
          </button>

          {showFilters && (
            <div className="absolute top-[calc(100%+8px)] right-0 w-[700px] bg-[#050505] shadow-[0_10px_40px_rgba(0,0,0,0.8)] border border-gvault-ornate/30 z-50 p-8 flex gap-10 [clip-path:polygon(0_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%)]">
              {/* Col 1 */}
              <div className="flex-1 flex flex-col gap-6">
                <h2 className="text-xl font-bold text-white mb-2 font-display uppercase tracking-widest">{t("filters_title")}</h2>
                
                <div>
                  <h3 className="text-gvault-ornate text-[11px] font-black tracking-widest uppercase mb-3">{t("filter_state")}</h3>
                  <div className="flex flex-col gap-2">
                    {[t('filter_installed'), t('filter_played'), t('filter_unplayed'), t('filter_cloud'), t('filter_owned'), t('filter_friends')].map(opt => (
                      <label key={opt} className="flex items-center gap-3 cursor-pointer group">
                        <div className={`w-4 h-4 rounded-sm flex items-center justify-center transition-colors border ${selectedStates.includes(opt) ? 'bg-gvault-accent border-gvault-accent' : 'bg-[#111] border-white/10 group-hover:border-gvault-ornate/50 group-hover:bg-[#1a1a1a]'}`}>
                          {selectedStates.includes(opt) && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        </div>
                        <span className={`text-[12px] font-bold tracking-wide uppercase ${selectedStates.includes(opt) ? 'text-white' : 'text-slate-400 group-hover:text-gvault-ornate'}`}>{genreMap[opt.toUpperCase()] ? t(genreMap[opt.toUpperCase()], {defaultValue: opt}) : opt}</span>
                        <input type="checkbox" className="hidden" checked={selectedStates.includes(opt)} onChange={() => {
                          setSelectedStates(prev => prev.includes(opt) ? prev.filter(p => p !== opt) : [...prev, opt]);
                        }} />
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Col 2 */}
              <div className="flex-1 flex flex-col gap-6 mt-[42px]">
                <div>
                  <h3 className="text-gvault-ornate text-[11px] font-black tracking-widest uppercase mb-3">{t("filter_genre")}</h3>
                  <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto custom-scrollbar pr-2">
                    {allGenres.map(opt => (
                      <label key={opt} className="flex items-center gap-3 cursor-pointer group">
                        <div className={`w-4 h-4 rounded-sm flex items-center justify-center transition-colors border ${selectedGenres.includes(opt) ? 'bg-gvault-accent border-gvault-accent' : 'bg-[#111] border-white/10 group-hover:border-gvault-ornate/50 group-hover:bg-[#1a1a1a]'}`}>
                          {selectedGenres.includes(opt) && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                        </div>
                        <span className={`text-[12px] font-bold tracking-wide uppercase ${selectedGenres.includes(opt) ? 'text-white' : 'text-slate-400 group-hover:text-gvault-ornate'}`}>{genreMap[opt.toUpperCase()] ? t(genreMap[opt.toUpperCase()], {defaultValue: opt}) : opt}</span>
                        <input type="checkbox" className="hidden" checked={selectedGenres.includes(opt)} onChange={() => {
                          setSelectedGenres(prev => prev.includes(opt) ? prev.filter(p => p !== opt) : [...prev, opt]);
                        }} />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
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
                <span>←</span> {t("nav_back")}
              </button>
            )}
            <h2 className="text-3xl font-bold text-white font-display uppercase tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
              {selectedPlatform ? (getPlatformDetails(selectedPlatform).displayName || selectedPlatform) : categoryTitle}
            </h2>
          </div>
          <Grid games={displayGames} friends={friends} onGameAction={onGameAction} onSelectGame={onSelectGame} />
        </div>
      ) : (
        <div className="flex-1 animate-in fade-in duration-500">
          {globalFilteredGames.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 mt-20">
              <svg className="w-20 h-20 mb-4 opacity-50 text-gvault-ornate" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <h3 className="text-xl font-bold text-white tracking-widest uppercase mb-2">{t("no_games_title")}</h3>
              <p className="max-w-md opacity-70">
                {searchQuery || selectedStates.length > 0 || selectedGenres.length > 0
                  ? t("no_games_search")
                  : t("no_games_empty")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 pb-12">
              {platforms.map(p => {
              const count = globalFilteredGames.filter(g => (g.platform || 'PC WINDOWS') === p).length;
              if (count === 0 && (searchQuery || selectedStates.length > 0 || selectedGenres.length > 0)) return null;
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
                          {details.displayName || p}
                        </h3>
                        <div className="text-gvault-ornate text-[10px] font-black uppercase tracking-[0.15em]">
                          {globalFilteredGames.filter(g => (g.platform || 'PC WINDOWS') === p).length} {t("games_count")}
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LibraryView;
