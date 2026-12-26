import { Link } from 'react-router-dom';
import { FixtureList } from '../components/FixtureRow';
import { useLeague } from '../lib/LeagueContext';
import { AdminHead } from './ui';

export default function Overview() {
  const { data, seasonFixtures, recent } = useLeague();
  const awaiting = seasonFixtures.filter((f) => f.status === 'scheduled' && new Date(f.kickoff) < new Date());
  return (
    <>
      <AdminHead title="Overview" />
      <dl className="facts">
        <div><dt>Teams</dt><dd>{data.teams.length}</dd></div>
        <div><dt>Players</dt><dd>{data.players.length}</dd></div>
        <div><dt>Matches this season</dt><dd>{seasonFixtures.length}</dd></div>
        <div><dt>Played</dt><dd>{recent.length}</dd></div>
        <div><dt>Draft articles</dt><dd>{data.news.filter((n) => !n.published).length}</dd></div>
      </dl>
      <h2>Waiting for a result</h2>
      {awaiting.length ? (
        <>
          <p><Link to="/admin/fixtures">Enter results</Link></p>
          <FixtureList fixtures={awaiting} />
        </>
      ) : <p>Every match that has kicked off has a result.</p>}
    </>
  );
}
