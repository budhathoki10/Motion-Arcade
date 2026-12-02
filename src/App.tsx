import { Component, lazy, Suspense, useEffect, useState } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import { Menu, X, Settings as SettingsIcon, UserRound, Trophy, ArrowUpRight } from 'lucide-react';
import { Logo } from './components/Common';
import { Toast } from './components/Toast';
import { useProgress, restoreProgress } from './store/progress';
import { Metadata } from './seo/PageMetadata';
import { Breadcrumbs } from './components/Breadcrumbs';
const Home = lazy(() => import('./pages/Home')),
  Library = lazy(() => import('./pages/Library')),
  Play = lazy(() => import('./pages/Play')),
  Settings = lazy(() => import('./pages/Settings'));
const Leaderboard = lazy(() =>
    import('./pages/Progress').then((m) => ({ default: m.Leaderboard })),
  ),
  Challenges = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Challenges }))),
  Achievements = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Achievements }))),
  Profile = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Profile })));
const How = lazy(() => import('./pages/Info').then((m) => ({ default: m.HowItWorks }))),
  About = lazy(() => import('./pages/Info').then((m) => ({ default: m.About }))),
  Privacy = lazy(() => import('./pages/Info').then((m) => ({ default: m.Privacy }))),
  NotFound = lazy(() => import('./pages/Info').then((m) => ({ default: m.NotFound })));
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error', error, info.componentStack);
  }
  render() {
    return this.state.error ? (
      <main className="empty">
        <h1>The arcade hit a snag.</h1>
        <p>Your saved progress is still in this browser. Reload to try again.</p>
        <button className="button" onClick={() => location.reload()}>
          Reload arcade
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function RestoreLocalState() {
  // Restore only after the route's Suspense boundary has hydrated. Updating the
  // external store from the parent can interrupt a still-hydrating lazy route.
  useEffect(() => {
    restoreProgress();
  }, []);
  return null;
}
export function Layout() {
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  const { data, notice, storageError } = useProgress();
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (!menu) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(false);
        document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus();
      }
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [menu]);
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', data.settings.contrast);
    document.documentElement.classList.toggle('reduce-motion', data.settings.reducedMotion);
  }, [data.settings.contrast, data.settings.reducedMotion]);
  return (
    <>
      <Metadata />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="nav-container">
          <Logo />
          <nav
            id="primary-navigation"
            className={menu ? 'primary-nav open' : 'primary-nav'}
            aria-label="Main navigation"
          >
            {[
              ['/', 'Home'],
              ['/games', 'Games'],
              ['/challenges', 'Challenges'],
              ['/leaderboard', 'Leaderboard'],
              ['/how-it-works', 'How it works'],
            ].map(([path, name]) => (
              <NavLink end={path === '/'} key={path} to={path}>
                {name}
              </NavLink>
            ))}
          </nav>
          <div className="nav-actions">
            <Link
              className="icon-button desktop-action"
              to="/achievements"
              aria-label="Achievements"
            >
              <Trophy size={19} />
            </Link>
            <Link className="icon-button" to="/settings" aria-label="Settings">
              <SettingsIcon size={19} />
            </Link>
            <Link className="icon-button" to="/profile" aria-label="Player profile">
              <UserRound size={19} />
            </Link>
            <Link className="button nav-play" to="/games">
              Play Now <ArrowUpRight size={16} />
            </Link>
            <button
              className="icon-button mobile-menu"
              aria-label={menu ? 'Close menu' : 'Open menu'}
              aria-expanded={menu}
              aria-controls="primary-navigation"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="main-container">
        <Breadcrumbs />
        <Suspense
          fallback={
            <div className="route-loading" role="status">
              <div className="skeleton-content" aria-hidden="true">
                <span />
                <span />
                <div>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
              <span className="sr-only">Loading the arcade…</span>
            </div>
          }
        >
          <RestoreLocalState />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/games" element={<Library />} />
            <Route path="/play/:gameId" element={<Play />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/challenges" element={<Challenges />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/how-it-works" element={<How />} />
            <Route path="/about" element={<About />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {storageError && (
        <div className="storage-warning" role="alert">
          Browser storage is unavailable. Progress works for this visit but may not survive a
          reload.
        </div>
      )}
      <Toast message={notice} />
      <footer className="site-footer">
        <div>
          <Logo />
          <p>A little movement. A different kind of play.</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link to="/about">About</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/achievements">Achievements</Link>
          <Link to="/profile">Your profile</Link>
        </nav>
        <span>
          BUILT FOR YOUR BROWSER.
          <br />
          POWERED BY YOUR MOVES.
        </span>
      </footer>
    </>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
