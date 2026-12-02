import { useState } from 'react';
import { Search } from 'lucide-react';
import { PageTitle, GameCard } from '../components/Common';
import { games } from '../data/games';
export default function Library() {
  const [filter, setFilter] = useState('All'),
    [query, setQuery] = useState('');
  const shown = games.filter(
    (g) =>
      (filter === 'All' || g.category === filter) &&
      `${g.name} ${g.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        eyebrow="THE ARCADE"
        title="Make your next move."
        description="Ten ways to play. Find the one that moves you."
      />
      <div className="library-tools">
        <div className="tabs" aria-label="Game categories">
          {['All', 'Hands', 'Face', 'Body', 'Objects'].map((c) => (
            <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search games"
            placeholder="Find a game"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="games-grid">
        {shown.map((g) => (
          <GameCard key={g.id} game={g} index={games.indexOf(g)} headingLevel={2} />
        ))}
      </div>
      {!shown.length && <p className="empty">No games match. Try another search.</p>}
    </>
  );
}
