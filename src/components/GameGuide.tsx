import { Link } from 'react-router-dom';
import type { GameDefinition } from '../types';
import { findGame } from '../data/games';
import { gameGuides } from '../seo/content';
export function GameGuide({ game }: { game: GameDefinition }) {
  const guide = gameGuides[game.id];
  const related = findGame(guide.related)!;
  return (
    <section className="prose game-guide" aria-labelledby="game-guide-title">
      <h2 id="game-guide-title">How to play {game.name}</h2>
      <p>{guide.summary}</p>
      <ol>
        <li>
          Enable your webcam and allow video permission. Wait for the tracking check to show a tick.
        </li>
        <li>
          Calibrate from a relaxed neutral position, choose Start game and wait for the countdown.
        </li>
        <li>{guide.goal}</li>
      </ol>
      <h3>Tracking tips</h3>
      <p>{guide.tips}</p>
      <p>
        Use a recent desktop Chrome or Edge browser. All games are free and require a webcam. Camera
        frames stay on your device; progress stays in this browser.
      </p>
      <p>
        <Link to="/how-it-works">Camera setup and tracking help</Link>
        {' · '}
        <Link to="/privacy">How local camera privacy works</Link>
        {' · '}
        <Link to={`/play/${related.id}`}>Try {related.name}</Link>
      </p>
    </section>
  );
}
