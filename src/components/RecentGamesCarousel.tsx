import React from 'react';
import { useTranslation } from 'react-i18next';
import { Game } from '../types';

interface RecentGamesCarouselProps {
  games: Game[];
  onAction: (action: string, game: Game) => void;
  onSelectGame: (game: Game) => void;
}

const RecentGamesCarousel: React.FC<RecentGamesCarouselProps> = ({ games, onSelectGame }) => {
  const { t } = useTranslation();
  const recentGames = [...games]
    .filter(g => g.metadata.last_played || g.metadata.date_added)
    .sort((a, b) => {
      const aDate = a.metadata.last_played || a.metadata.date_added || "";
      const bDate = b.metadata.last_played || b.metadata.date_added || "";
      return bDate.localeCompare(aDate);
    })
    .slice(0, 5);

  if (recentGames.length === 0) return null;

  return (
    <div className="mb-10 relative w-full">
      <h2 className="text-[12px] font-display font-black text-gvault-ornate tracking-[0.2em] uppercase mb-4 drop-shadow-md flex items-center">
        {t('recent_title')}
      </h2>
      
      <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory custom-scrollbar pr-10">
        {recentGames.map((game) => (
          <div
            key={game.id}
            className="snap-start flex-shrink-0 w-[420px] h-[230px] relative group cursor-pointer"
            onClick={() => onSelectGame(game)}
          >
            {/* Border Wrapper to support clip-path with border */}
            <div className="absolute inset-0 [clip-path:polygon(0_0,100%_0,93%_100%,0_100%)] bg-gvault-ornate/40 group-hover:bg-gvault-ornate transition-colors duration-500 p-[1px]">
              {/* Inner Content */}
              <div className="w-full h-full bg-[#0a0a0a] [clip-path:polygon(0_0,100%_0,93%_100%,0_100%)] relative overflow-hidden">
                {/* Background Image */}
                {game.assets?.hero || game.assets?.cover ? (
                  <img 
                    src={game.assets.hero || game.assets.cover} 
                    alt={game.title} 
                    className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-black" />
                )}
                
                {/* Scanlines and Gradient */}
                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.3)_2px,rgba(0,0,0,0.3)_4px)] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent pointer-events-none" />
                
                {/* Logo */}
                {game.assets?.logo && (
                  <img 
                    src={game.assets.logo} 
                    alt="Logo" 
                    className="absolute top-8 left-8 max-w-[220px] max-h-[85px] object-contain drop-shadow-[0_0_15px_rgba(0,0,0,0.8)] group-hover:scale-105 transition-transform duration-500 origin-left pointer-events-none"
                    referrerPolicy="no-referrer"
                  />
                )}

                {/* Game Stats & Button */}
                <div className="absolute bottom-6 left-8 flex flex-col items-start gap-4 z-10">
                  <div className="flex gap-2">
                    <div className="bg-black/90 border border-gvault-ornate/50 px-2.5 py-1 text-[9px] font-black text-gvault-ornate uppercase tracking-[0.1em] shadow-md">
                      {t('recent_played')}{game.metadata?.last_played ? new Date(game.metadata.last_played).toLocaleDateString() : t('recent_never')}
                    </div>
                    {game.metadata?.playtime_seconds ? (
                      <div className="bg-black/90 border border-gvault-ornate/50 px-2.5 py-1 text-[9px] font-black text-gvault-ornate uppercase tracking-[0.1em] shadow-md">
                        {t('recent_time')}{Math.round(game.metadata.playtime_seconds / 3600)}H
                      </div>
                    ) : null}
                  </div>
                  
                  <button 
                    className="bg-gvault-button hover:bg-white text-white hover:text-black px-10 py-2.5 text-[11px] font-black uppercase tracking-[0.15em] shadow-[0_5px_10px_rgba(229,26,34,0.3)] transition-all [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectGame(game);
                    }}
                  >
                    {t('recent_details')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentGamesCarousel;
