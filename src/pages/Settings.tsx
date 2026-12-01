import { useState } from 'react';
import { PageTitle, Confirm } from '../components/Common';
import { useProgress, defaults } from '../store/progress';
import type { Settings as Preferences } from '../store/progress';
export default function Settings() {
  const { data, setSettings, reset } = useProgress();
  const s = data.settings;
  const [confirm, setConfirm] = useState(false),
    [devices, setDevices] = useState<MediaDeviceInfo[]>([]),
    [error, setError] = useState('');
  const toggle = (key: keyof Preferences, label: string, help?: string) => (
    <label className="toggle-row" key={key}>
      <span>
        {label}
        {help && <small>{help}</small>}
      </span>
      <input
        type="checkbox"
        checked={Boolean(s[key])}
        onChange={(e) => setSettings({ [key]: e.target.checked })}
      />
    </label>
  );
  return (
    <>
      <PageTitle
        eyebrow="MAKE IT YOURS"
        title="Settings"
        description="Preferences apply across the arcade and stay on this device."
      />
      <div className="settings-grid">
        <section className="panel">
          <h2>Sound & display</h2>
          <label>
            Master volume <span>{Math.round(s.volume * 100)}%</span>
            <input
              type="range"
              min="0"
              max="1"
              step=".05"
              value={s.volume}
              onChange={(e) => setSettings({ volume: Number(e.target.value) })}
            />
          </label>
          {toggle('sound', 'Sound effects')}
          {toggle(
            'reducedMotion',
            'Reduce motion',
            'Also respects your operating system preference.',
          )}
          {toggle('contrast', 'High contrast')}
          {toggle(
            'debug',
            'Show debugging information',
            'Live rendering FPS and tracking status during games.',
          )}
          <label>
            Graphics quality
            <select
              value={s.quality}
              onChange={(e) => setSettings({ quality: e.target.value as Preferences['quality'] })}
            >
              <option value="auto">Auto · adapts to measured frame rate</option>
              <option value="low">Low · 1× render, minimal effects</option>
              <option value="medium">Medium · 1.5× render, balanced effects</option>
              <option value="high">High · 2× render, enhanced effects</option>
            </select>
          </label>
        </section>
        <section className="panel">
          <h2>Camera & input</h2>
          <p>Games use camera tracking on desktop.</p>
          {toggle('preview', 'Show camera preview')}
          {toggle(
            'landmarks',
            'Show tracking overlay',
            'Draw current cursor and object detection boxes over the camera.',
          )}
          <label>
            Camera
            <select value={s.cameraId} onChange={(e) => setSettings({ cameraId: e.target.value })}>
              <option value="">Default front camera</option>
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Camera ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
          <button
            className="button secondary"
            onClick={async () => {
              try {
                if (!navigator.mediaDevices)
                  throw new Error('Camera listing needs HTTPS or localhost.');
                setDevices(
                  (await navigator.mediaDevices.enumerateDevices()).filter(
                    (d) => d.kind === 'videoinput',
                  ),
                );
                setError(
                  'Camera list refreshed. Labels appear after camera permission is granted in a game.',
                );
              } catch {
                setError('Cannot list cameras. Check browser support and site permissions.');
              }
            }}
          >
            Refresh camera list
          </button>
          <p role="status" className="muted">
            {error}
          </p>
          {(['handSensitivity', 'gestureSensitivity', 'headSensitivity'] as const).map((key, i) => (
            <label key={key}>
              {['Hand sensitivity', 'Gesture sensitivity', 'Head sensitivity'][i]} ·{' '}
              {s[key].toFixed(1)}
              <input
                type="range"
                min=".5"
                max="2"
                step=".1"
                value={s[key]}
                onChange={(e) => setSettings({ [key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </section>
      </div>
      <section className="panel data-panel">
        <div>
          <h2>Local data</h2>
          <p>
            Delete your profile, runs, achievements, challenges, and preferences from this browser.
          </p>
        </div>
        <div className="button-row">
          <button className="button secondary" onClick={() => setSettings({ ...defaults })}>
            Reset preferences
          </button>
          <button className="button danger" onClick={() => setConfirm(true)}>
            Delete all local data
          </button>
        </div>
      </section>
      <Confirm
        open={confirm}
        title="Delete your local arcade data?"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          reset();
          setConfirm(false);
        }}
      >
        This clears all MotionArcade progress from this browser. It cannot be undone.
      </Confirm>
    </>
  );
}
