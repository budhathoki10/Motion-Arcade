import type { GameDefinition } from '../types';

export function GameArt({ game }: { game: GameDefinition }) {
  return (
    <img
      className="game-art"
      src={`/game-assets/thumbnails/${game.id}.webp`}
      alt=""
      width="800"
      height="450"
      loading="lazy"
      decoding="async"
    />
  );
}
