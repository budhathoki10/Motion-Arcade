import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Check, Lock, ArrowUpRight } from 'lucide-react';
import { PageTitle, Empty } from '../components/Common';
import { games } from '../data/games';
import { achievements, useProgress, personalBest, daily, challengeStreak } from '../store/progress';
import { useToday } from '../hooks/useToday';
export function Leaderboard() {
  const data = useProgress((s) => s.data);
  const [filter, setFilter] = useState('all');
  const results = data.results.filter((r) => !r.demo && (filter === 'all' || r.game === filter));
  return (
    <>
      <PageTitle
        eyebrow="YOUR RECORDS"
        title="Personal leaderboard"
        description="Stored on this device. Every score here is yours."
      />
      <label className="inline-field">
        Filter by game{' '}
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All games</option>
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {!results.length &&
      !games.some(
        (g) =>
          (filter === 'all' || g.id === filter) &&
          personalBest([], g.id, undefined, data.totals) > 0,
      ) ? (
        <Empty>Your first finished game starts the story. Demonstration scores are excluded.</Empty>
      ) : (
        <>
          <div className="record-grid">
            {games
              .filter((g) => filter === 'all' || g.id === filter)
              .map((g) => (
                <div className="record" key={g.id}>
                  <span className="eyebrow" style={{ color: g.color }}>
                    {g.name}
                  </span>
                  <strong>{personalBest(results, g.id, undefined, data.totals)}</strong>
                  <div className="difficulty-records">
                    {(['easy', 'normal', 'hard'] as const).map((d) => (
                      <span key={d}>
                        {d} <b>{personalBest(results, g.id, d, data.totals)}</b>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
          </div>
          <h2>Recent runs</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Score</th>
                  <th>Difficulty</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {[...results]
                  .reverse()
                  .slice(0, 30)
                  .map((r) => (
                    <tr key={r.id}>
                      <td>{games.find((g) => g.id === r.game)?.name}</td>
                      <td>{r.score}</td>
                      <td>{r.difficulty}</td>
                      <td>{new Date(r.at).toLocaleString()}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
export function Challenges() {
  const data = useProgress((s) => s.data);
  const c = daily(useToday()),
    value = data.challenges[c.date] || 0;
  return (
    <>
      <PageTitle
        eyebrow="A NEW WAY TO PLAY"
        title="Today's challenge"
        description="One small quest, generated from your local calendar date. No penalty for missing a day."
      />
      <div className="quest-panel">
        <div>
          <span className="eyebrow text-cyan">
            {c.date} · {games.find((g) => g.id === c.game)?.name}
          </span>
          <h2>{c.text}</h2>
          <p>
            Progress updates when you finish a game. Camera controls count. Demonstrations do not.
          </p>
          <progress max={c.goal} value={value} />
          <p>
            {value} / {c.goal} {value >= c.goal ? '· Complete!' : ''}
          </p>
          <Link to={`/play/${c.game}`} className="button">
            {value >= c.goal ? 'Play again' : 'Start challenge'} <ArrowUpRight size={18} />
          </Link>
        </div>
        <Trophy size={88} />
      </div>
      <div className="section-heading">
        <h2>Challenge history</h2>
        <span>{challengeStreak(data.challenges)} day current streak</span>
      </div>
      {Object.keys(data.challenges).length ? (
        <ul className="history">
          {Object.entries(data.challenges)
            .sort(([a], [b]) => b.localeCompare(a))
            .slice(0, 30)
            .map(([date, n]) => (
              <li key={date}>
                <span>
                  {date} · {daily(date).text}
                </span>
                <span>{n >= daily(date).goal ? 'Completed' : `${n} / ${daily(date).goal}`}</span>
              </li>
            ))}
        </ul>
      ) : (
        <p className="muted">Your completed and in-progress quests will appear here.</p>
      )}
    </>
  );
}
export function Achievements() {
  const data = useProgress((s) => s.data);
  return (
    <>
      <PageTitle
        eyebrow={`${data.unlocked.length} / ${achievements.length} UNLOCKED`}
        title="Small moves. Real milestones."
        description="Achievements come from your play, never from fabricated activity."
      />
      <div className="achievement-grid">
        {achievements.map((a) => {
          const unlocked = data.unlocked.includes(a.id),
            n = Math.min(a.goal, data.totals[a.metric] || 0);
          return (
            <article className={`achievement ${unlocked ? 'unlocked' : ''}`} key={a.id}>
              <span className="achievement-icon">{unlocked ? <Check /> : <Lock size={19} />}</span>
              <div>
                <h2>{a.name}</h2>
                <p>{a.description}</p>
                <progress max={a.goal} value={n} />
                <small>
                  {n.toFixed(n % 1 ? 1 : 0)} / {a.goal} {unlocked ? '· Unlocked' : ''}
                </small>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
export function Profile() {
  const data = useProgress((s) => s.data),
    save = useProgress((s) => s.profile);
  const [name, setName] = useState(data.profile.name),
    [avatar, setAvatar] = useState(data.profile.avatar),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    setName(data.profile.name);
    setAvatar(data.profile.avatar);
  }, [data.profile.name, data.profile.avatar]);
  return (
    <>
      <PageTitle
        eyebrow="LOCAL PLAYER"
        title="Your corner of the arcade."
        description="No registration. No cloud profile. Just your progress, on this browser."
      />
      <div className="profile-layout">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            save(name, avatar);
            setSaved(true);
          }}
        >
          <h2>Player identity</h2>
          <label>
            Display name
            <input
              required
              maxLength={24}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <fieldset>
            <legend>Choose an avatar</legend>
            <div className="avatars">
              {['orbit', 'bolt', 'prism', 'wave'].map((a, i) => (
                <button
                  type="button"
                  key={a}
                  aria-label={`${a} avatar`}
                  aria-pressed={avatar === a}
                  onClick={() => setAvatar(a)}
                >
                  {['◎', 'ϟ', '◇', '≈'][i]}
                </button>
              ))}
            </div>
          </fieldset>
          <button className="button" type="submit">
            Save profile
          </button>
          {saved && (
            <p role="status" className="text-cyan">
              Profile saved on this device.
            </p>
          )}
        </form>
        <div>
          <div className="stats-grid">
            <div className="record">
              <span>Games finished</span>
              <strong>{data.totals.sessions || 0}</strong>
            </div>
            <div className="record">
              <span>Minutes played</span>
              <strong>{Math.floor((data.totals.seconds || 0) / 60)}</strong>
            </div>
            <div className="record">
              <span>Achievements</span>
              <strong>{data.unlocked.length}</strong>
            </div>
          </div>
          <h2>Your personal bests</h2>
          <ul className="history">
            {games.map((g) => (
              <li key={g.id}>
                <Link to={`/play/${g.id}`}>{g.name}</Link>
                <b>{personalBest(data.results, g.id, undefined, data.totals)}</b>
              </li>
            ))}
          </ul>
          <Link to="/challenges" className="text-link">
            View challenge history <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </>
  );
}
