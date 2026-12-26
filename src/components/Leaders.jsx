import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLeague } from '../lib/LeagueContext';
import { Empty } from './State';

export default function Leaders() {
  const { data, playerStats, teamById } = useLeague();
  const [stat, setStat] = useState('goals');
  const top = data.players
    .map((p) => ({ ...p, value: playerStats.get(p.id)?.[stat] ?? 0 }))
    .filter((p) => p.value > 0)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, 5);
  const [first, ...rest] = top;

  return (
    <div className="leaders">
      <div className="tabs" role="group" aria-label="Leaderboard">
        {[['goals', 'Top scorers'], ['assists', 'Most assists']].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={stat === key} onClick={() => setStat(key)}>{label}</button>
        ))}
      </div>
      {!first ? <Empty>No {stat} recorded yet.</Empty> : (
        <>
          <Link to={`/players/${first.id}`} className="leader-first">
            <span className="leader-value">{first.value}</span>
            <span>
              <strong>{first.name}</strong>
              {teamById.get(first.team_id)?.name ?? 'Free agent'}
            </span>
          </Link>
          <ol start="2">
            {rest.map((p, i) => (
              <li key={p.id}>
                <span>{i + 2}</span>
                <Link to={`/players/${p.id}`}>{p.name}</Link>
                <small>{teamById.get(p.team_id)?.short_name}</small>
                <b>{p.value}</b>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
