import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize,
  ShieldCheck,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { findGame } from '../data/games';
import { GameArt } from '../components/Art';
import { GameGuide } from '../components/GameGuide';
import { NotFound } from './Info';
import { useProgress, personalBest } from '../store/progress';
import { GameLoop } from '../engine/loop';
import { ArcadeAudio } from '../engine/audio';
import { initialGraphicsQuality } from '../engine/PerformanceManager';
import { createGame } from '../games/registry';
import { neutralInput } from '../types';
import type { ArcadeGame, Difficulty, GameDefinition, GameSnapshot, Input } from '../types';
import type { VisionSession } from '../vision/session';
import { TrackingReadiness, trackingRequirement, trackingState } from '../vision/readiness';
type Phase =
  | 'idle'
  | 'loading'
  | 'calibrating'
  | 'ready'
  | 'countdown'
  | 'running'
  | 'paused'
  | 'over'
  | 'error';
const initialSnapshot: GameSnapshot = {
  score: 0,
  lives: 3,
  elapsed: 0,
  over: false,
  message: '',
  metrics: {},
};
export default function PlayPage() {
  const { gameId } = useParams();
  const definition = findGame(gameId);
  return definition ? <GameShell key={definition.id} definition={definition} /> : <NotFound />;
}
function GameShell({ definition: g }: { definition: GameDefinition }) {
  const { data, setSettings, finish, exported } = useProgress();
  const s = data.settings;
  const [phase, setPhase] = useState<Phase>('idle'),
    [inputMode] = useState<'camera' | 'fallback'>('camera'),
    [difficulty, setDifficulty] = useState<Difficulty>('normal'),
    [mode, setMode] = useState(
      g.id === 'gesture-battle' ? 'best3' : g.id === 'air-sketch' ? 'free' : 'standard',
    ),
    [seated, setSeated] = useState(false),
    [nod, setNod] = useState(false),
    [status, setStatus] = useState('Camera off'),
    [error, setError] = useState(''),
    [snapshot, setSnapshot] = useState({ ...initialSnapshot }),
    [count, setCount] = useState(3),
    [fps, setFps] = useState(0),
    [canvasVersion, setCanvasVersion] = useState(0),
    [tracking, setTracking] = useState(false),
    [verified, setVerified] = useState(false),
    [message, setMessage] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null),
    previewOverlay = useRef<HTMLCanvasElement>(null),
    shell = useRef<HTMLDivElement>(null),
    session = useRef<VisionSession | null>(null),
    engine = useRef<GameLoop | null>(null),
    game = useRef<ArcadeGame | null>(null),
    audio = useRef(new ArcadeAudio()),
    input = useRef<Input>(neutralInput()),
    phaseRef = useRef<Phase>('idle'),
    saved = useRef(false),
    generation = useRef(0),
    cameraGeneration = useRef(0),
    lastTracked = useRef(0),
    lastReceived = useRef(0),
    lastUI = useRef(0),
    lastOverlay = useRef(0),
    lastTrackingUI = useRef(0),
    countdown = useRef<ReturnType<typeof setInterval> | null>(null),
    pauseReason = useRef('');
  const readiness = useRef(new TrackingReadiness(g.model));
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = performance.now();
      setVerified(readiness.current.ready(now));
      if (now - lastReceived.current > 750) setTracking(false);
    }, 100);
    return () => window.clearInterval(timer);
  }, []);
  const transition = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const stopCamera = () => {
    readiness.current.reset();
    setVerified(false);
    cameraGeneration.current++;
    session.current?.stop();
    session.current = null;
    if (video.current) video.current.srcObject = null;
    setTracking(false);
    setStatus('Camera off');
  };
  const pause = (reason = 'Paused. Take your time.') => {
    if (phaseRef.current !== 'running') return;
    pauseReason.current = reason;
    input.current.action = false;
    input.current.direction = 0;
    input.current.down = false;
    game.current?.resetInput?.();
    if (engine.current) engine.current.paused = true;
    if (game.current)
      setSnapshot({ ...game.current.snapshot, metrics: { ...game.current.snapshot.metrics } });
    transition('paused');
  };
  const resume = () => {
    if (
      inputMode === 'camera' &&
      (!input.current.tracked || performance.now() - lastReceived.current > 1000)
    ) {
      setMessage('Bring the required landmarks back into frame before resuming.');
      return;
    }
    setMessage('');
    input.current.action = false;
    input.current.direction = 0;
    input.current.down = false;
    game.current?.resetInput?.();
    if (engine.current) engine.current.paused = false;
    lastTracked.current = performance.now();
    transition('running');
    canvas.current?.focus();
  };
  useEffect(() => {
    const instance = audio.current;
    const hidden = () => {
      if (document.hidden && phaseRef.current === 'running') {
        pauseReason.current = 'Tab hidden. Your run is paused.';
        if (engine.current) engine.current.paused = true;
        if (game.current)
          setSnapshot({ ...game.current.snapshot, metrics: { ...game.current.snapshot.metrics } });
        phaseRef.current = 'paused';
        setPhase('paused');
      }
    };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      generation.current++;
      cameraGeneration.current++;
      if (countdown.current) clearInterval(countdown.current);
      session.current?.stop();
      engine.current?.dispose();
      instance.close();
      document.removeEventListener('visibilitychange', hidden);
    };
  }, []);
  useEffect(() => {
    audio.current.enabled = s.sound;
    audio.current.volume = s.volume;
  }, [s.sound, s.volume]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes((event.target as HTMLElement)?.tagName)
      )
        return;
      if (event.key === 'Escape') {
        if (phaseRef.current === 'running') pause();
        return;
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
    };
  }, [inputMode]);
  const connect = async () => {
    stopCamera();
    setError('');
    transition('loading');
    const token = ++cameraGeneration.current;
    try {
      const { VisionSession } = await import('../vision/session');
      if (token !== cameraGeneration.current) return;
      const sensitivity =
        g.model === 'hand'
          ? s.handSensitivity
          : g.model === 'gesture'
            ? s.gestureSensitivity
            : s.headSensitivity;
      const v = new VisionSession(g, sensitivity, nod);
      session.current = v;
      await v.start(
        g,
        video.current!,
        s.cameraId,
        (next) => {
          if (token !== cameraGeneration.current) return;
          lastReceived.current = performance.now();
          readiness.current.update(next, lastReceived.current);
          if (next.tracked) lastTracked.current = lastReceived.current;
          if (g.id === 'air-slice') next.down = next.tracked;
          const previous = input.current;
          input.current = {
            ...next,
            action: phaseRef.current === 'running' && (previous.action || next.action),
            direction: phaseRef.current === 'running' ? next.direction || previous.direction : 0,
          };
          if (!next.tracked) {
            input.current.action = false;
            input.current.direction = 0;
            input.current.down = false;
            game.current?.resetInput?.();
          }
          if (performance.now() - lastTrackingUI.current > 180) {
            setTracking(next.tracked);
            lastTrackingUI.current = performance.now();
          }
          if (
            s.landmarks &&
            previewOverlay.current &&
            performance.now() - lastOverlay.current > 100
          ) {
            lastOverlay.current = performance.now();
            const width = video.current?.videoWidth || 640,
              height = video.current?.videoHeight || 480;
            if (
              previewOverlay.current.width !== width ||
              previewOverlay.current.height !== height
            ) {
              previewOverlay.current.width = width;
              previewOverlay.current.height = height;
            }
            const ctx = previewOverlay.current.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, width, height);
              ctx.strokeStyle = '#22d3ee';
              ctx.fillStyle = '#22d3ee';
              if (next.objects)
                next.objects.forEach((o) => {
                  if (o.box) {
                    const b = o.box;
                    ctx.strokeRect(
                      b.originX * width,
                      b.originY * height,
                      b.width * width,
                      b.height * height,
                    );
                    ctx.font = '14px sans-serif';
                    ctx.fillText(o.label, b.originX * width, b.originY * height + 16);
                  }
                });
              else {
                ctx.beginPath();
                for (const p of next.landmarks || [next.point]) {
                  ctx.moveTo(p.x * width + 3, p.y * height);
                  ctx.arc(p.x * width, p.y * height, 3, 0, Math.PI * 2);
                }
                ctx.fill();
              }
            }
          }
        },
        (label) => {
          if (token !== cameraGeneration.current) return;
          setStatus(label);
          if (label.startsWith('Camera active')) transition('calibrating');
        },
        (failure) => {
          if (token !== cameraGeneration.current) return;
          setError(failure);
          setStatus('Camera stopped');
          stopCamera();
          if (engine.current) engine.current.paused = true;
          transition('error');
        },
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Vision assets failed to load. Retry.');
      transition('error');
    }
  };
  const begin = async () => {
    if (!session.current || !readiness.current.ready(performance.now())) {
      setVerified(false);
      setMessage(`Show your ${trackingRequirement[g.model].toLowerCase()} before starting.`);
      return;
    }
    setError('');
    setMessage('');
    audio.current.unlock();
    engine.current?.dispose();
    saved.current = false;
    const token = ++generation.current;
    try {
      const instance = await createGame(g.id, {
        difficulty,
        mode,
        durationSeconds: s.sessionSeconds,
        lowMovement: seated,
        reducedMotion: s.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches,
        quality: initialGraphicsQuality(s.quality),
        sound: (kind) => audio.current.play(kind, g.id),
        random: Math.random,
        now: () => performance.now() / 1000,
        video: video.current ?? undefined,
      });
      if (token !== generation.current) {
        instance.dispose?.();
        return;
      }
      game.current = instance;
      input.current.action = false;
      input.current.down = false;
      input.current.point = { x: 0.5, y: 0.8 };
      lastTracked.current = performance.now();
      setSnapshot({ ...instance.snapshot });
      const loop = new GameLoop(
        canvas.current!,
        instance,
        () => {
          if (inputMode === 'camera') {
            const state = trackingState(
              input.current,
              performance.now(),
              lastReceived.current,
              lastTracked.current,
            );
            if (state !== 'ready') {
              if (state === 'lost') pause('Tracking lost. Find your frame, then resume.');
              return null;
            }
          }
          const current = { ...input.current };
          input.current.action = false;
          input.current.direction = 0;
          return current;
        },
        () => {
          const now = performance.now();
          if (
            inputMode === 'camera' &&
            phaseRef.current === 'running' &&
            trackingState(input.current, now, lastReceived.current, lastTracked.current) === 'lost'
          )
            pause('Tracking lost. Find your frame, then resume.');
          if (instance.snapshot.over && !saved.current) {
            saved.current = true;
            loop.paused = true;
            transition('over');
            finish({
              id: crypto.randomUUID(),
              game: g.id,
              score: instance.snapshot.score,
              difficulty,
              seconds: instance.snapshot.elapsed,
              metrics: { ...instance.snapshot.metrics },
              demo: false,
              at: new Date().toISOString(),
            });
            stopCamera();
            setSnapshot({ ...instance.snapshot, metrics: { ...instance.snapshot.metrics } });
          }
          if (now - lastUI.current > 100) {
            setSnapshot({ ...instance.snapshot, metrics: { ...instance.snapshot.metrics } });
            setFps(loop.fps);
            lastUI.current = now;
          }
        },
        s.quality,
      );
      engine.current = loop;
      await loop.start();
      if (token !== generation.current || loop.disposed) return;
      loop.paused = true;
      transition('countdown');
      setCount(3);
      let n = 3;
      audio.current.play('count');
      if (countdown.current) clearInterval(countdown.current);
      countdown.current = setInterval(() => {
        n--;
        setCount(n);
        audio.current.play('count');
        if (n === 0) {
          clearInterval(countdown.current!);
          countdown.current = null;
          if (document.hidden || !readiness.current.ready(performance.now())) {
            pauseReason.current = document.hidden
              ? 'Tab hidden. Resume when ready.'
              : 'Tracking lost during countdown. Find your frame before resuming.';
            transition('paused');
          } else {
            transition('running');
            lastTracked.current = performance.now();
            loop.paused = false;
            canvas.current?.focus();
          }
        }
      }, 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The game could not load. Retry.');
      transition('error');
    }
  };
  const restart = () => {
    setCanvasVersion((version) => version + 1);
    if (inputMode === 'camera') {
      engine.current?.dispose();
      game.current = null;
      transition('idle');
      void connect();
    } else void begin();
  };
  const command = (name: string, value?: string) => game.current?.command?.(name, value);
  const share = async () => {
    const text = `I scored ${snapshot.score} in ${g.name} on Kinecade!`;
    try {
      if (navigator.share) await navigator.share({ title: 'Kinecade score', text });
      else {
        await navigator.clipboard.writeText(text);
        setMessage('Score copied to clipboard.');
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError'))
        setMessage('Sharing unavailable. Your score is ' + snapshot.score + '.');
    }
  };
  const exportArt = () => {
    const drawing = game.current as ArcadeGame & {
      renderArtwork?: (ctx: CanvasRenderingContext2D) => void;
    };
    if (!drawing?.renderArtwork) return;
    const output = document.createElement('canvas');
    output.width = 960;
    output.height = 600;
    const ctx = output.getContext('2d');
    if (!ctx) return;
    drawing.renderArtwork(ctx);
    output.toBlob((blob) => {
      if (!blob) {
        setMessage('Export failed. Try again.');
        return;
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = 'kinecade-art.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      exported();
      setMessage('PNG artwork exported.');
    }, 'image/png');
  };
  const busy = ['running', 'paused', 'countdown', 'loading'].includes(phase);
  const over = phase === 'over';
  const isSetup = ['idle', 'ready', 'calibrating', 'error', 'loading'].includes(phase);
  const immersive = ['countdown', 'running', 'paused', 'over'].includes(phase);
  const showLivePreview = ['countdown', 'running'].includes(phase);
  return (
    <div
      ref={shell}
      className={`game-page phase-${phase}${immersive ? ' game-page-immersive' : ''}${g.id === 'air-sketch' ? ' game-page-sketch' : ''}`}
    >
      <Link to="/games" className="text-link back-link">
        <ArrowLeft size={17} /> Back to games
      </Link>
      <div className="game-heading">
        <div>
          <span className="eyebrow" style={{ color: g.color }}>
            {g.category} TRACKING
          </span>
          <h1>{g.name}</h1>
        </div>
        <div className="score-display">
          <span>
            SCORE <b data-testid="score">{snapshot.score}</b>
          </span>
          <span>
            PERSONAL BEST <b>{personalBest(data.results, g.id, difficulty, data.totals)}</b>
          </span>
        </div>
        <div className="game-actions">
          <button
            className="icon-button"
            aria-label={s.sound ? 'Mute sound' : 'Enable sound'}
            onClick={() => {
              audio.current.unlock();
              setSettings({ sound: !s.sound });
            }}
          >
            {s.sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button
            className="icon-button"
            aria-label="Full screen"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await shell.current?.requestFullscreen();
              } catch {
                setMessage('Full screen is unavailable. You can keep playing in this window.');
              }
            }}
          >
            <Maximize size={19} />
          </button>
        </div>
      </div>
      <div className="play-layout">
        <section className="play-main">
          <div
            className={`canvas-wrap ${isSetup || phase === 'paused' || over ? 'with-overlay' : ''}`}
          >
            <canvas
              key={canvasVersion}
              ref={canvas}
              tabIndex={0}
              aria-label={`${g.name} game canvas. ${g.instructions}`}
            />
            {isSetup && (
              <div className="game-overlay setup-overlay">
                <div className="setup-art">
                  <GameArt game={g} />
                </div>
                <h2>
                  {phase === 'loading'
                    ? 'Finding your frame…'
                    : phase === 'calibrating'
                      ? 'Find your neutral position.'
                      : `Ready for ${g.name}?`}
                </h2>
                {phase === 'loading' ? (
                  <p role="status">{status}</p>
                ) : (
                  <>
                    <p>
                      {phase === 'calibrating'
                        ? 'Keep your face or hands visible. Relax, then calibrate.'
                        : g.description}
                    </p>
                    <div
                      className={`tracking-verification ${verified ? 'verified' : ''}`}
                      role="status"
                      data-testid="tracking-verification"
                    >
                      {verified ? (
                        <CheckCircle2 size={21} aria-hidden="true" />
                      ) : (
                        <Circle size={21} aria-hidden="true" />
                      )}
                      <span>
                        {trackingRequirement[g.model]} {verified ? 'detected' : 'not detected'}
                        {!verified && session.current ? ' · Hold steady in view' : ''}
                      </span>
                    </div>
                    {error && (
                      <p role="alert" className="error-message">
                        {error}
                      </p>
                    )}
                    <div className="button-row">
                      {inputMode === 'camera' ? (
                        phase === 'calibrating' ? (
                          <button
                            className="button"
                            disabled={!verified}
                            onClick={() => {
                              if (!readiness.current.ready(performance.now())) return;
                              if (!session.current?.adapter.calibrate()) {
                                setMessage(
                                  'Relax your mouth and keep both eyes open, then recalibrate.',
                                );
                                return;
                              }
                              setStatus('Calibrated · ready');
                              transition('ready');
                            }}
                          >
                            Calibrate neutral position
                          </button>
                        ) : phase === 'ready' ? (
                          <button
                            className="button"
                            disabled={!verified}
                            onClick={() => void begin()}
                          >
                            Start game <Play size={18} />
                          </button>
                        ) : (
                          <button className="button" onClick={() => void connect()}>
                            <Camera size={18} />
                            {phase === 'error' ? 'Retry camera' : 'Enable camera'}
                          </button>
                        )
                      ) : (
                        <button className="button" onClick={() => void begin()}>
                          Start {g.id === 'pose-rush' ? 'demonstration' : 'game'} <Play size={18} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {phase === 'countdown' && (
              <div className="game-overlay countdown" role="status">
                <span>{count}</span>
                <p>Find your rhythm.</p>
              </div>
            )}
            {phase === 'paused' && (
              <div className="game-overlay">
                <Pause size={35} />
                <h2>Take a breath.</h2>
                <p>{pauseReason.current}</p>
                <button className="button" onClick={resume}>
                  Resume game <Play size={18} />
                </button>
                <button className="button secondary" onClick={restart}>
                  Restart game
                </button>
              </div>
            )}
            {over && (
              <div className="game-overlay result-overlay">
                <span className="eyebrow text-cyan">
                  {inputMode === 'fallback' && g.id === 'pose-rush'
                    ? 'DEMONSTRATION COMPLETE'
                    : 'RUN COMPLETE'}
                </span>
                <h2>That's your move.</h2>
                <strong className="final-score">{snapshot.score}</strong>
                <p>
                  {snapshot.score > 0 &&
                  snapshot.score >= personalBest(data.results, g.id, difficulty, data.totals)
                    ? 'A personal best to build on.'
                    : snapshot.message || 'Ready for another round?'}
                </p>
                <div className="result-metrics">
                  {Object.entries(snapshot.metrics).map(([k, v]) => (
                    <span key={k}>
                      {k}: {v}
                    </span>
                  ))}
                  <span>{Math.round(snapshot.elapsed)} seconds</span>
                </div>
                <div className="button-row">
                  <button className="button" onClick={restart}>
                    Play again <RotateCcw size={17} />
                  </button>
                  <button className="button secondary" onClick={() => void share()}>
                    Share score
                  </button>
                  <Link className="text-link" to="/games">
                    Return to arcade
                  </Link>
                </div>
              </div>
            )}
          </div>
          <div
            className="game-status"
            title={inputMode === 'camera' ? status : 'Alternative controls'}
          >
            <span className={inputMode === 'camera' && tracking ? 'text-cyan' : ''}>
              <span
                className={`status-dot ${inputMode === 'camera' && tracking ? '' : 'inactive'}`}
              />
              {inputMode === 'camera'
                ? tracking
                  ? 'Tracking active'
                  : status
                : g.id === 'pose-rush'
                  ? 'Demonstration · synthetic pose controls'
                  : 'Alternative controls · camera off'}
            </span>
            <span>
              {Math.max(0, Math.ceil(s.sessionSeconds - snapshot.elapsed))}s left ·{' '}
              {Math.floor(snapshot.elapsed)}s played
              {s.debug ? ` · ${fps} FPS` : ''}
            </span>
          </div>
          {phase === 'running' && (
            <div className="in-game-toolbar">
              <button className="button secondary" onClick={() => pause()}>
                Pause game <Pause size={16} />
              </button>
              <button
                className="button secondary"
                onClick={() => {
                  game.current?.end?.();
                }}
              >
                End run
              </button>
              {g.id === 'object-hunt' && (
                <button className="button secondary" onClick={() => command('skip')}>
                  Skip object
                </button>
              )}
            </div>
          )}
          {g.id === 'air-sketch' && game.current && (
            <div className="sketch-tools panel">
              <label>
                Brush color
                <input
                  type="color"
                  defaultValue="#22d3ee"
                  onChange={(e) => command('color', e.target.value)}
                />
              </label>
              <label>
                Brush size
                <input
                  aria-label="Brush size"
                  type="range"
                  min="2"
                  max="30"
                  defaultValue="6"
                  onChange={(e) => command('size', e.target.value)}
                />
              </label>
              <label>
                Brush style
                <select onChange={(e) => command('style', e.target.value)}>
                  <option value="solid">Solid</option>
                  <option value="neon">Neon</option>
                  <option value="fire">Fire</option>
                  <option value="ink">Ink</option>
                  <option value="rainbow">Rainbow</option>
                  <option value="eraser">Eraser</option>
                </select>
              </label>
              {['undo', 'redo', 'clear'].map((name) => (
                <button key={name} className="button secondary" onClick={() => command(name)}>
                  {name[0].toUpperCase() + name.slice(1)}
                </button>
              ))}
              <button className="button" onClick={exportArt}>
                Save PNG
              </button>
              {mode === 'challenge' && phase === 'running' && (
                <>
                  <label>
                    Shape
                    <select onChange={(e) => command('prompt', e.target.value)}>
                      {['star', 'house', 'heart', 'tree', 'spaceship'].map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </label>
                  <button className="button secondary" onClick={() => command('submit')}>
                    Score shape
                  </button>
                </>
              )}
            </div>
          )}
          <p className="game-message" role="status">
            {message || snapshot.message}
          </p>
          {g.id === 'gesture-battle' && phase === 'running' && inputMode === 'camera' && (
            <label className="muted small gesture-confidence">
              Gesture confidence {Math.round((snapshot.progress || 0) * 100)}%
              <progress max={1} value={snapshot.progress || 0} />
            </label>
          )}
        </section>
        <aside className="controls-panel">
          <section className="panel">
            <h2>Your controls</h2>
            <label>
              Input method
              <p className="camera-only-input">Camera · real tracking</p>
            </label>
            <p>{g.instructions}</p>
            {g.id === 'blink-battle' && data.totals.reactionBestMs !== undefined && (
              <p className="text-cyan">Personal reaction best: {data.totals.reactionBestMs} ms</p>
            )}
            <label>
              Difficulty
              <select
                value={difficulty}
                disabled={busy}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <label>
              Session duration (seconds)
              <input
                type="number"
                min="15"
                max="600"
                step="15"
                value={s.sessionSeconds}
                disabled={busy}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  if (Number.isFinite(value))
                    setSettings({ sessionSeconds: Math.round(Math.min(600, Math.max(15, value))) });
                }}
              />
              <span className="muted small">Choose 15 seconds to 10 minutes.</span>
            </label>
            {g.id === 'gesture-battle' && (
              <label>
                Match format
                <select disabled={busy} value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="best3">Best of three</option>
                  <option value="best5">Best of five</option>
                  <option value="endless">Endless challenge</option>
                </select>
              </label>
            )}
            {g.id === 'air-sketch' && (
              <label>
                Drawing mode
                <select disabled={busy} value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="free">Free drawing</option>
                  <option value="challenge">Timed geometric challenge</option>
                </select>
              </label>
            )}
            {['pose-rush', 'air-box'].includes(g.id) && (
              <label className="toggle-row">
                Seated / low movement
                <input
                  type="checkbox"
                  checked={seated}
                  disabled={busy}
                  onChange={(e) => setSeated(e.target.checked)}
                />
              </label>
            )}
            {g.id === 'face-fly' && inputMode === 'camera' && (
              <label className="toggle-row">
                Use head nod instead of mouth
                <input
                  type="checkbox"
                  disabled={busy || phase === 'ready' || phase === 'calibrating'}
                  checked={nod}
                  onChange={(e) => setNod(e.target.checked)}
                />
              </label>
            )}
            {inputMode === 'camera' && (
              <>
                <Link className="text-link" to="/settings">
                  Camera & sensitivity settings
                </Link>
                {phase === 'ready' && (
                  <button className="button secondary" onClick={() => transition('calibrating')}>
                    Recalibrate
                  </button>
                )}
              </>
            )}
          </section>
          <section
            className={`camera-panel${showLivePreview ? ' camera-live' : ''}${!s.preview ? ' preview-hidden' : ''}`}
            aria-label={showLivePreview ? 'Live view of you' : 'Camera preview'}
          >
            <video ref={video} autoPlay playsInline muted aria-label="Local camera preview" />
            <canvas
              ref={previewOverlay}
              width="640"
              height="480"
              hidden={!s.landmarks}
              aria-label="Tracking overlay"
            />
            {showLivePreview && (
              <span className="camera-live-badge" aria-hidden="true">
                You · live
              </span>
            )}
            {!session.current && (
              <span className="camera-placeholder">
                <Camera size={24} />
                Camera preview
              </span>
            )}
          </section>
          <p className="privacy-note">
            <ShieldCheck size={16} /> Processed locally. Never recorded or uploaded.
          </p>
          <p className="muted small">
            Esc pauses. Camera inference pauses in hidden tabs. If tracking is lost, gameplay waits
            for you.
          </p>
        </aside>
      </div>
      <GameGuide game={g} />
    </div>
  );
}
