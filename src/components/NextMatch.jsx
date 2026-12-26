import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDay, formatTime } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import Crest from './Crest';

const WORDS = { W: 'win', D: 'draw', L: 'loss' };

function Countdown({ to }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = Math.max(0, Math.floor((new Date(to) - now) / 1000));
  const parts = [
    ['days', Math.floor(left / 86400)],
    ['hours', Math.floor(left / 3600) % 24],
    ['minutes', Math.floor(left / 60) % 60],
    ['seconds', left % 60],
  ];
  return (
    <dl className="countdown" aria-label="Time until kick-off">
      {parts.map(([unit, value]) => (
        <div key={unit}>
          <dt>{unit}</dt>
          <dd>{String(value).padStart(2, '0')}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function NextMatch() {
  const { upcoming, teamById, standings } = useLeague();
  const fixture = upcoming.find((f) => f.status === 'scheduled' && new Date(f.kickoff) > new Date());
  if (!fixture) return null;
  const sides = [fixture.home_team_id, fixture.away_team_id].map((id) => ({
    team: teamById.get(id),
    row: standings.find((r) => r.team.id === id),
  }));
  const [home, away] = sides.map(({ team, row }) => (
    <Link to={`/teams/${team?.id}`} className="duel-team" key={team?.id}>
      <span className="duel-crest"><Crest team={team} size={132} /></span>
      <strong>{team?.name}</strong>
      {row?.played > 0 && <span>Position {row.position}, {row.points} points</span>}
      {row?.form.length > 0 && (
        <span className="form" aria-label={`Recent form: ${row.form.map((o) => WORDS[o]).join(', ')}`}>
          {row.form.map((o, i) => <span key={i} className={`form-${o}`} aria-hidden="true">{o}</span>)}
        </span>
      )}
    </Link>
  ));

  return (
    <section className="next-match" aria-labelledby="next-match-title">
      <div className="wrap">
        <h2 id="next-match-title">Next match</h2>
        <p className="next-when">Matchday {fixture.matchday}, {formatDay(fixture.kickoff)} at {formatTime(fixture.kickoff)}, {fixture.venue}</p>
        <div className="duel">
          {home}
          <span className="duel-v">v</span>
          {away}
        </div>
        <Countdown to={fixture.kickoff} />
        <Link to={`/match/${fixture.id}`} className="button invert">Match details</Link>
      </div>
    </section>
  );
}
