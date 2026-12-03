import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Camera, ShieldCheck, Monitor, MoveUpRight } from 'lucide-react';
import { GameArt } from '../components/Art';
import { GameCard } from '../components/Common';
import { games } from '../data/games';
import { daily, useProgress } from '../store/progress';
import { useToday } from '../hooks/useToday';
export default function Home() {
  const data = useProgress((s) => s.data);
  const challenge = daily(useToday());
  const counts = games
    .map((g) => ({ g, count: data.results.filter((r) => r.game === g.id).length }))
    .sort((a, b) => b.count - a.count);
  const popular = counts.some((x) => x.count)
    ? counts.slice(0, 3).map((x) => x.g)
    : games.slice(0, 3);
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow hero-kicker">
            <span className="status-dot" />
            THE CAMERA-CONTROLLED ARCADE
          </span>
          <h1>
            Your body is <br />
            the <span>controller.</span>
          </h1>
          <p>
            Kinecade is a free desktop webcam arcade. Slice with your hands, fly with your face, or
            find your next high score using local camera tracking.
          </p>
          <div className="button-row">
            <Link to="/play/air-slice" className="button">
              Play Now <ArrowUpRight size={19} />
            </Link>
            <Link to="/games" className="button secondary">
              Explore Games <ArrowRight size={18} />
            </Link>
          </div>
          <div className="hero-footnote">
            <ShieldCheck size={16} /> Camera stays private. No account needed.
          </div>
        </div>
        <Link to="/play/air-slice" className="hero-feature">
          <div className="feature-topline">
            <span>IN THE SPOTLIGHT</span>
            <span>01 / 10</span>
          </div>
          <GameArt game={games[0]} priority />
          <div className="feature-caption">
            <div>
              <span className="eyebrow">HAND TRACKING / CAMERA REQUIRED</span>
              <h2>AirSlice</h2>
              <p>Follow your fingertip. Find your flow.</p>
            </div>
            <span className="feature-play">
              <ArrowUpRight size={25} />
            </span>
          </div>
        </Link>
      </section>
      <div className="fact-strip">
        <span>
          <b>10</b> original games
        </span>
        <span>
          <Camera size={17} /> One camera. Endless moves.
        </span>
        <span>
          <ShieldCheck size={17} /> Processed on your device
        </span>
        <span className="text-cyan">
          FREE TO PLAY <MoveUpRight size={15} />
        </span>
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow text-accent">READY WHEN YOU ARE</span>
            <h2>{data.results.length ? 'Your most played' : 'Arcade picks'}</h2>
          </div>
          <Link to="/games" className="text-link">
            All 10 games <ArrowRight size={17} />
          </Link>
        </div>
        <div className="games-grid three editorial-picks">
          {popular.map((g) => (
            <GameCard key={g.id} game={g} index={games.indexOf(g)} />
          ))}
        </div>
      </section>
      <section className="challenge-banner">
        <div className="challenge-badge">
          DAILY
          <br />
          <b>QUEST</b>
        </div>
        <div>
          <span className="eyebrow text-cyan">A LITTLE CHALLENGE FOR TODAY</span>
          <h2>{challenge.text}.</h2>
          <p>Your progress lives on this device. Come back whenever you feel like it.</p>
        </div>
        <Link to="/challenges" className="button secondary">
          View challenge <ArrowUpRight size={18} />
        </Link>
      </section>
      <section className="section how-section">
        <div>
          <span className="eyebrow text-accent">LESS SETUP. MORE PLAY.</span>
          <h2>Step into the arcade.</h2>
          <p>
            No controllers. No downloads.
            <br />
            Just you and your camera.
          </p>
          <Link to="/how-it-works" className="text-link">
            How it works <ArrowRight size={17} />
          </Link>
        </div>
        <ol className="steps">
          <li>
            <span>01</span>
            <div>
              <h3>Pick a game</h3>
              <p>Hands, face, body, or a hunt around your room.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Find your frame</h3>
              <p>Enable your camera, find your frame, and calibrate.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>Make your move</h3>
              <p>Local AI turns your movement into game controls.</p>
            </div>
          </li>
        </ol>
      </section>
      <section className="privacy-band">
        <ShieldCheck size={34} />
        <div>
          <h2>Your camera. Your space.</h2>
          <p>
            Video never leaves your device. No recording or facial identification. See the privacy
            details for optional visitor notifications.
          </p>
          <Link to="/privacy" className="text-link">
            Read the privacy details <ArrowRight size={16} />
          </Link>
        </div>
        <Monitor size={42} />
      </section>
      <p className="compatibility">
        Best on a recent Chrome or Edge desktop browser. Camera games require HTTPS, good lighting,
        and a capable device. All games use camera controls. Desktop gameplay only.
      </p>
    </>
  );
}
