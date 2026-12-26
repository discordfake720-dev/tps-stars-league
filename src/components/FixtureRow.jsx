import { Link } from 'react-router-dom';
import { formatDay, formatTime, STATUSES } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import Crest from './Crest';

export default function FixtureRow({ fixture }) {
  const { teamById, resultByFixture } = useLeague();
  const home = teamById.get(fixture.home_team_id);
  const away = teamById.get(fixture.away_team_id);
  const result = resultByFixture.get(fixture.id);
  const showScore = result && (fixture.status === 'completed' || fixture.status === 'live');

  return (
    <li>
      <Link to={`/match/${fixture.id}`} className="fixture">
        <span className="fixture-date">{formatDay(fixture.kickoff)}</span>
        <span className="side home">
          <span>{home?.name}</span>
          <Crest team={home} />
        </span>
        {showScore ? (
          <span className="score">
            <span>{result.home_score}</span>
            <span>{result.away_score}</span>
          </span>
        ) : (
          <span className="kickoff">{formatTime(fixture.kickoff)}</span>
        )}
        <span className="side away">
          <Crest team={away} />
          <span>{away?.name}</span>
        </span>
        <span className={`status status-${fixture.status}`}>{STATUSES[fixture.status]}</span>
      </Link>
    </li>
  );
}

export function FixtureList({ fixtures }) {
  return <ul className="fixtures">{fixtures.map((f) => <FixtureRow key={f.id} fixture={f} />)}</ul>;
}
