import { Link } from 'react-router-dom';
import Crest from '../components/Crest';
import { PageTitle } from '../components/SectionHead';
import { Empty } from '../components/State';
import { useLeague } from '../lib/LeagueContext';

export default function Teams() {
  const { data } = useLeague();
  const teams = data.teams.filter((t) => t.active !== false);
  return (
    <>
      <PageTitle title="Teams">{teams.length} clubs in {data.settings.season_label}</PageTitle>
      <div className="wrap section">
        {!teams.length && <Empty>No teams registered yet.</Empty>}
        <ul className="team-grid">
          {teams.map((t) => (
            <li key={t.id}>
              <Link to={`/teams/${t.id}`} className="team-card">
                <Crest team={t} size={112} />
                <h2>{t.name}</h2>
                <p>{t.manager_name ? `Manager: ${t.manager_name}` : 'Manager to be announced'}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
