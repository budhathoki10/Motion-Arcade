import { Link } from 'react-router-dom';
import { PageTitle } from '../components/Common';
import { games } from '../data/games';
import { faqs } from '../seo/metadata';
export function HowItWorks() {
  return (
    <>
      <PageTitle
        eyebrow="GET IN THE FRAME"
        title="A camera. A few landmarks. Your move."
        description="MotionArcade uses Google's pretrained MediaPipe models to translate movement into game input, entirely in your browser."
      />
      <div className="prose">
        <h2>Webcam games, explained</h2>
        <p>
          MotionArcade converts local camera detections into game controls. One MediaPipe model runs
          at a time. Camera frames stay on your device. Desktop camera controls are required for
          most games.
        </p>
        <div className="faq-list">
          {faqs.map((f) => (
            <details key={f.question}>
              <summary>{f.question}</summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
        <h2>Start your camera</h2>
        <ol>
          <li>Pick a game and difficulty. Games use camera controls on desktop.</li>
          <li>For movement controls, click Enable camera. Only video permission is requested.</li>
          <li>
            Allow the local model to load. Find good lighting and keep the required body parts in
            frame.
          </li>
          <li>
            Relax into a neutral position, then calibrate. Start your game after the three-second
            countdown.
          </li>
        </ol>
        <h2>Room to move</h2>
        <p>
          Use gentle movements. Sit down if that is more comfortable. Clear nearby obstacles before
          body games. Do not reach for objects outside your safe space. Blink normally between
          reaction cues. Pause or stop whenever you need a break.
        </p>
        <h2>Every game's controls</h2>
        {games.map((g) => (
          <section key={g.id}>
            <h3>
              <Link to={`/play/${g.id}`}>{g.name}</Link>
            </h3>
            <p>{g.instructions}</p>
          </section>
        ))}
        <h2>Browser support</h2>
        <p>
          Recent desktop Chrome and Edge are the primary targets. Camera access requires HTTPS or
          localhost. Safari, Firefox, and mobile browsers vary in WebAssembly and WebGL support;
          slower devices may struggle with vision inference. A GPU is optional; CPU initialization
          is attempted if GPU initialization fails.
        </p>
        <h2>Access and controls</h2>
        <p>
          Menus support keyboard navigation and visible focus. Game canvases are visual experiences.
          Camera controls require particular movements, and the platform is not fully accessible to
          every player. All games require a camera in this desktop release. ObjectHunt requires a
          camera and has no pretend detection mode.
        </p>
      </div>
    </>
  );
}
export function About() {
  return (
    <>
      <PageTitle eyebrow="ABOUT MOTIONARCADE" title="Play with a little more of yourself." />
      <div className="prose">
        <p>
          MotionArcade is an independent browser arcade with ten original games controlled by hands,
          facial movement, body poses, and familiar household objects.
        </p>
        <h2>Built around local input</h2>
        <p>
          A shared canvas engine handles time, particles, collisions, and sound. A camera manager
          connects one local MediaPipe model at a time. React provides the arcade interface;
          versioned browser storage keeps your progress.
        </p>
        <h2>Free to start</h2>
        <p>
          No account, subscriptions, AI credits, or downloaded app are required. Model assets
          download to the browser when you enable a camera game. Models and fonts are served from
          this site's origin.
        </p>
        <h2>A work you can inspect</h2>
        <p>
          This release includes camera controls, privacy controls, automated tests, and documented
          device-testing limitations. It makes no medical or posture-correction claims.
        </p>
        <Link className="button" to="/games">
          Explore the arcade
        </Link>
      </div>
    </>
  );
}
export function Privacy() {
  return (
    <>
      <PageTitle
        eyebrow="PRIVACY BY DESIGN"
        title="Your video stays with you."
        description="This policy describes the actual client-only MotionArcade implementation."
      />
      <div className="prose">
        <h2>Camera processing</h2>
        <p>
          Camera access starts only after you click Enable camera. Video frames are processed in
          browser memory by MediaPipe. Frames are not uploaded or recorded. There is no facial
          identification or biometric identity database. Only the latest landmarks are kept in
          memory to control gameplay and calibration.
        </p>
        <h2>What stays on this device</h2>
        <p>
          LocalStorage stores your display name, avatar, settings, up to 500 recent results,
          aggregate achievements, and daily challenge progress. Demonstration results are marked
          separately. Camera frames and landmark histories are not stored. Exported AirSketch
          artwork contains drawing strokes only.
        </p>
        <h2>Network activity</h2>
        <p>
          The app requests its JavaScript, fonts, WebAssembly, and pretrained models from the same
          hosting origin. It has no analytics, advertising, backend, or paid AI API. Your hosting
          provider may keep ordinary request logs such as IP addresses and asset URLs under its own
          policies. The development model download script fetches official assets from
          storage.googleapis.com. That script runs before hosting, not on players' camera frames.
        </p>
        <h2>Permission and cleanup</h2>
        <p>
          Only camera video permission is requested, never microphone access. Camera tracks stop
          when you leave a game or finish a run. Hidden tabs pause gameplay and suspend inference.
          Sharing exports score text only, using your browser's share sheet or clipboard after your
          action.
        </p>
        <h2>Delete your data</h2>
        <p>
          Use Delete all local data in Settings to remove MotionArcade's storage entry. You can also
          clear site data and revoke camera permission in your browser. Your browser may retain
          cached model assets until its cache is cleared.
        </p>
        <Link to="/settings" className="button secondary">
          Open data settings
        </Link>
        <h2>No cloud synchronization</h2>
        <p>
          Clearing browser data loses your progress. No server copy or cross-device profile exists.
        </p>
      </div>
    </>
  );
}
export function NotFound() {
  return (
    <div className="empty">
      <span className="eyebrow text-cyan">404 · OUT OF BOUNDS</span>
      <h1>This level doesn't exist.</h1>
      <p>There are ten good ones back in the arcade.</p>
      <Link to="/games" className="button">
        Back to games
      </Link>
    </div>
  );
}
