import type { GameDefinition } from '../types';

export function GameArt({ game, priority = false }: { game: GameDefinition; priority?: boolean }) {
  return (
    <img
      className="game-art"
      src={`/game-assets/thumbnails/${game.id}.webp`}
      srcSet={`/game-assets/thumbnails/${game.id}-400.webp 400w, /game-assets/thumbnails/${game.id}.webp 800w`}
      sizes={
        priority
          ? '(max-width: 760px) 90vw, 45vw'
          : '(max-width: 760px) 38vw, (max-width: 1100px) 45vw, 30vw'
      }
      alt={priority ? `${game.name} gameplay, with fruit above a cinematic kitchen counter.` : ''}
      width="800"
      height="450"
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
  );
}
