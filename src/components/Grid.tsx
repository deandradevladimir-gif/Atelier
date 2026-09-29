import { useTranslation } from "react-i18next";
import React, { useState, useEffect } from 'react';
import Card from './Card';
import { Game } from '../types';

interface GridProps {
  games: Game[];
  friends: any[];
  onGameAction: (action: string, game: Game) => void;
  onSelectGame: (game: Game) => void;
}

const ITEMS_PER_PAGE = 12;

const Grid: React.FC<GridProps> = ({ games, friends, onGameAction, onSelectGame }) => {
  const { t } = useTranslation();
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page when games list changes
  useEffect(() => {
    setCurrentPage(1);
  }, [games]);

  if (games.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <p>No hay juegos disponibles en esta sección.</p>
      </div>
    );
  }

  const totalPages = Math.ceil(games.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentGames = games.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-center gap-6 my-8">
        <button 
          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          className="px-6 py-2 bg-black border border-gvault-ornate/50 text-gvault-ornate font-black uppercase tracking-widest text-[11px] hover:bg-gvault-ornate hover:text-black transition-colors disabled:opacity-30 disabled:hover:bg-black disabled:hover:text-gvault-ornate [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
        >{t("nav_prev")}</button>
        <div className="text-gvault-ornate font-bold text-sm">
          {t("nav_page")} {currentPage} {t("nav_of")} {totalPages}
        </div>
        <button 
          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          className="px-6 py-2 bg-black border border-gvault-ornate/50 text-gvault-ornate font-black uppercase tracking-widest text-[11px] hover:bg-gvault-ornate hover:text-black transition-colors disabled:opacity-30 disabled:hover:bg-black disabled:hover:text-gvault-ornate [clip-path:polygon(10%_0,100%_0,90%_100%,0%_100%)]"
        >{t("nav_next")}</button>
      </div>
    );
  };

  return (
    <div className="w-full">
      {renderPagination()}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
        {currentGames.map(game => (
          <Card
            key={game.id}
            game={game}
            ownerName={friends.find(f => f.library_id === game.friend_library_id)?.name}
            ownerPhoto={friends.find(f => f.library_id === game.friend_library_id)?.picture}
            onAction={onGameAction}
            onSelect={() => onSelectGame(game)}
          />
        ))}
      </div>
      {renderPagination()}
    </div>
  );
};

export default Grid;
