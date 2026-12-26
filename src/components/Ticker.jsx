import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { formatDay, formatTime } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import Crest from './Crest';

/** Scrollable strip of the latest scores and next kick-offs. */
export default function Ticker() {
  const { recent, upcoming, teamById, resultByFixture } = useLeague();
  const track = useRef(null);
  const matches = [...recent.slice(0, 8).reverse(), ...upcoming.slice(0, 8)];
  if (!matches.length) return null;
  const scroll = (direction) => track.current.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <div className="ticker">
      <button type="button" onClick={() => scroll(-1)} aria-label="Earlier matches">‹</button>
      <ul
        ref={(node) => {
          // Start at the boundary between results and upcoming matches.
          if (node && !track.current) node.scrollLeft = Math.max(0, (Math.min(recent.length, 8) - 2) * 190);
          track.current = node;
        }}
      >
        {matches.map((f) => {
          const result = resultByFixture.get(f.id);
          return (
            <li key={f.id}>
              <Link to={`/match/${f.id}`}>
                <span className="ticker-when">
                  {f.status === 'live' ? <b className="live">Live</b> : f.status === 'postponed' ? 'Postponed' : `${formatDay(f.kickoff)}${result ? '' : `, ${formatTime(f.kickoff)}`}`}
                </span>
                {[[f.home_team_id, result?.home_score], [f.away_team_id, result?.away_score]].map(([teamId, goals]) => (
                  <span className="ticker-team" key={teamId}>
                    <Crest team={teamById.get(teamId)} size={18} />
                    {teamById.get(teamId)?.short_name}
                    <b>{goals ?? ''}</b>
                  </span>
                ))}
              </Link>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => scroll(1)} aria-label="Later matches">›</button>
    </div>
  );
}
