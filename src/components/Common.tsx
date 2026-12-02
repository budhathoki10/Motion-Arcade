import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Gamepad2 } from 'lucide-react';
import { GameArt } from './Art';
import { useProgress, personalBest } from '../store/progress';
import type { GameDefinition } from '../types';
export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="MotionArcade home">
      <span className="logo-mark">
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
          <path d="M4 25V9l12 12L28 9v16" fill="none" stroke="currentColor" strokeWidth="4" />
          <circle cx="16" cy="6" r="3" fill="currentColor" />
        </svg>
      </span>
      <span>
        motion<span className="text-accent">arcade</span>
        <small>THE CAMERA-CONTROLLED ARCADE</small>
      </span>
    </Link>
  );
}
export function GameCard({ game, index = 0 }: { game: GameDefinition; index?: number }) {
  const data = useProgress((s) => s.data);
  const best = personalBest(data.results, game.id, undefined, data.totals);
  return (
    <article className="game-card">
      <Link to={`/play/${game.id}`} aria-label={`Play ${game.name}`}>
        <div className="game-cover">
          <span className="game-number">{String(index + 1).padStart(2, '0')}</span>
          <GameArt game={game} />
          <span className="play-circle">
            <ArrowUpRight size={20} />
          </span>
        </div>
        <div className="game-copy">
          <span className="eyebrow">{game.category} tracking</span>
          <h3>{game.name}</h3>
          <p>{game.description}</p>
          <div className="card-bottom">
            <span>Camera required</span>
            <span>{best ? `BEST ${best}` : 'PLAY FREE'}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
export function PageTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="page-title">
      <span className="eyebrow text-cyan">{eyebrow}</span>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  );
}
export function Confirm({
  open,
  title,
  children,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onCancel={onCancel}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
    >
      <h2 id="confirm-title">{title}</h2>
      <p>{children}</p>
      <div className="button-row">
        <button autoFocus onClick={onCancel} className="button secondary">
          Keep data
        </button>
        <button className="button danger" onClick={onConfirm}>
          Delete data
        </button>
      </div>
    </dialog>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="empty">
      <Gamepad2 size={36} />
      <h2>No scores yet.</h2>
      <p>{children}</p>
      <Link className="button" to="/games">
        Find your first game <ArrowUpRight size={18} />
      </Link>
    </div>
  );
}
