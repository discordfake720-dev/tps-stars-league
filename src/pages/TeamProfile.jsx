import { useParams } from 'react-router-dom';
import Crest from '../components/Crest';
import { FixtureList } from '../components/FixtureRow';
import SquadTable from '../components/SquadTable';
import { Empty } from '../components/State';
import { useLeague } from '../lib/LeagueContext';
import NotFound from './NotFound';

const ORDER = ['GK', 'DF', 'MF', 'FW'];

export default function TeamProfile() {
  const { id } = useParams();
  const { data, teamById, standings, recent, upcoming } = useLeague();
  const team = teamById.get(id);
  if (!team) return <NotFound />;

  const row = standings.find((r) => r.team.id === id);
  const involves = (f) => f.home_team_id === id || f.away_team_id === id;
  const squad = data.players
    .filter((p) => p.team_id === id)
    .sort((a, b) => ORDER.indexOf(a.position) - ORDER.indexOf(b.position) || a.shirt_number - b.shirt_number);
  const matches = [...recent.filter(involves).slice(0, 3).reverse(), ...upcoming.filter(involves).slice(0, 3)];

  return (
    <>
      <header className="page-title profile-head inverted">
        <div className="wrap">
          <Crest team={team} size={160} />
          <div>
            <h1>{team.name}</h1>
            <p>{team.about}</p>
          </div>
        </div>
      </header>
      <div className="wrap section">
        <dl className="facts">
          <div><dt>Manager</dt><dd>{team.manager_name || 'To be announced'}</dd></div>
          <div><dt>Home ground</dt><dd>{team.stadium || 'To be announced'}</dd></div>
          {team.founded && <div><dt>Founded</dt><dd>{team.founded}</dd></div>}
          {row && <div><dt>League position</dt><dd>{row.position}</dd></div>}
          {row && <div><dt>Points</dt><dd>{row.points}</dd></div>}
        </dl>
        <h2>Squad</h2>
        {squad.length ? <SquadTable players={squad} /> : <Empty>No players registered for this team yet.</Empty>}
        <h2>Matches</h2>
        {matches.length ? <FixtureList fixtures={matches} /> : <Empty>No matches scheduled for this team.</Empty>}
      </div>
    </>
  );
}
