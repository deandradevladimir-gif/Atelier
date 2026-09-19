import React from 'react';
import Card from './Card';
import { Game } from '../types';

interface GridProps {
  games: Game[];
  friends: any[];
  onGameAction: (action: string, game: Game) => void;
  onSelectGame: (game: Game) => void;
}

const Grid: React.FC<GridProps> = ({ games, friends, onGameAction, onSelectGame }) => {
  if (games.length === 0) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <p>No hay juegos disponibles en esta sección.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4 lg:gap-6">
      {games.map(game => (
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
  );
};

export default Grid;
