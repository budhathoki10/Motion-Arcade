import { Link } from 'react-router-dom';
import { PageTitle } from '../components/Common';
import { games } from '../data/games';
import { faqs } from '../seo/metadata';
import { brand } from '../seo/config';
export function HowItWorks() {
  return (
    <>
      <PageTitle
        eyebrow="GET IN THE FRAME"
        title="A camera. A few landmarks. Your move."
        description="Kinecade uses Google's pretrained MediaPipe models to translate movement into game input, entirely in your browser."
      />
      <div className="prose">
        <h2>Webcam games, explained</h2>
        <p>
          Kinecade converts local camera detections into game controls. One MediaPipe model runs at
          a time. Camera frames stay on your device. Desktop camera controls are required for all
          games.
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
            Wait for a detection tick, relax into a neutral position, then calibrate. Start your
            game after the three-second countdown.
          </li>
        </ol>
        <h2>Why is Start game disabled?</h2>
        <p>
          Start game stays disabled until the required finger, hand, face, upper-body joints or
          supported object is detected steadily and calibration is complete. A camera permission
          alone does not verify tracking.
        </p>
        <h2>What if camera permission or model loading fails?</h2>
        <ol>
          <li>
            Use this site over HTTPS, or localhost during development. Camera access does not work
            on an ordinary insecure HTTP address.
          </li>
          <li>
            Open the browser's site permissions and allow Camera. Select the correct device in{' '}
            <Link to="/settings">camera settings</Link>.
          </li>
          <li>
            Close another application using the webcam, return to the game and choose Retry camera.
          </li>
          <li>
            If a model download fails, check your connection and available memory, then retry. The
            first model download requires a network connection; later caching is controlled by your
            browser.
          </li>
          <li>
            Use even lighting and keep the required landmarks in view. Calibrate again after moving
            your camera.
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
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Desktop release requirements"
        >
          <table>
            <caption>Requirements for this desktop release</caption>
            <thead>
              <tr>
                <th scope="col">Requirement</th>
                <th scope="col">Current support</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Browser</th>
                <td>
                  Recent desktop Chrome or Edge. Other browsers and mobile gameplay remain
                  unverified.
                </td>
              </tr>
              <tr>
                <th scope="row">Input</th>
                <td>A webcam with video permission. No microphone or gameplay pointer controls.</td>
              </tr>
              <tr>
                <th scope="row">Connection</th>
                <td>HTTPS or localhost, plus an initial download of the selected vision model.</td>
              </tr>
              <tr>
                <th scope="row">Price and account</th>
                <td>All ten games are free. No account or paid AI subscription.</td>
              </tr>
              <tr>
                <th scope="row">Saved progress</th>
                <td>This browser only. No cloud backup or cross-device sync.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Recent desktop Chrome and Edge are the primary targets. Camera access requires HTTPS or
          localhost. Safari, Firefox, and mobile browsers vary in WebAssembly and WebGL support;
          slower devices may struggle with vision inference. A GPU is optional; CPU initialization
          is attempted if GPU initialization fails.
        </p>
        <p>
          Technical reference:{' '}
          <a href="https://ai.google.dev/edge/mediapipe/solutions/guide">
            Google's MediaPipe Tasks documentation
          </a>
          . For this app's data handling, read{' '}
          <Link to="/privacy">Kinecade's camera privacy policy</Link>.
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
      <PageTitle eyebrow="ABOUT KINECADE" title="Play with a little more of yourself." />
      <div className="prose">
        <p>
          Kinecade is an independent browser arcade with ten original games controlled by hands,
          facial movement, body poses, and familiar household objects.
        </p>
        <h2>Built around local input</h2>
        <p>
          Shared PixiJS and Canvas rendering handle time, particles, collisions, and sound. A camera
          manager connects one local MediaPipe model at a time. React provides the arcade interface;
          versioned browser storage keeps your progress.
        </p>
        <h2>Free to play</h2>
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
        <p>
          Kinecade is an independent software project, not a medical, fitness-assessment or
          identity-verification service. Its current release focuses on desktop camera controls.
        </p>
        <p>
          <a href={brand.repository}>View Kinecade's source code on GitHub</a>
          {' · '}
          <a href={`${brand.repository}/issues`}>Report a reproducible issue</a>. Include the game
          name, browser version and steps to reproduce. Do not post webcam footage or personal data.
        </p>
        <p className="muted small">
          Product information reviewed <time dateTime={brand.reviewed}>{brand.reviewed}</time>.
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
        description="Camera processing runs locally. Optional visitor notifications run on the server."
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
          hosting origin. When configured, a server endpoint sends the first visit from each IP
          address to the site owner through Discord. An HMAC hash of the IP is retained in a Redis
          store to suppress repeat alerts; the raw IP is included in the Discord notification.
          Shared IPs count as one visitor, and changing IPs can produce another alert. Camera frames
          and landmarks are never included. There is no advertising or paid AI API. Your hosting
          provider may keep ordinary request logs such as IP addresses and asset URLs under its own
          policies. The development model download script fetches official assets from
          storage.googleapis.com. That script runs before hosting, not on players' camera frames.
        </p>
        <p>
          An optional build setting can enable local LCP, INP and CLS performance events. These
          events contain a metric value and a public route name, without player data, camera
          information, URL queries or identifiers. This implementation does not store or transmit
          those events. No third-party analytics service is connected.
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
          Use Delete all local data in Settings to remove Kinecade's storage entry. You can also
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
