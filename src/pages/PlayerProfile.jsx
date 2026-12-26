import { Link, useParams } from 'react-router-dom';
import Crest from '../components/Crest';
import TransferList from '../components/TransferList';
import { POSITIONS } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import { NO_STATS } from '../lib/standings';
import NotFound from './NotFound';

export default function PlayerProfile() {
  const { id } = useParams();
  const { data, playerById, teamById, playerStats } = useLeague();
  const player = playerById.get(id);
  if (!player) return <NotFound />;

  const team = teamById.get(player.team_id);
  const s = playerStats.get(id) ?? NO_STATS;
  const moves = data.transfers.filter((t) => t.player_id === id);

  return (
    <>
      <header className="page-title profile-head inverted">
        <div className="wrap">
          {player.photo_url ? (
            <img className="photo" src={player.photo_url} alt={player.name} />
          ) : (
            <span className="shirt" aria-hidden="true">{player.shirt_number ?? '-'}</span>
          )}
          <div>
            <h1>{player.name}</h1>
            <p>{POSITIONS[player.position]}{player.nationality ? `, ${player.nationality}` : ''}</p>
            {team ? (
              <Link to={`/teams/${team.id}`} className="team-link"><Crest team={team} size={28} />{team.name}</Link>
            ) : <p>Free agent</p>}
          </div>
        </div>
      </header>
      <div className="wrap section">
        <dl className="facts">
          <div><dt>Appearances</dt><dd>{s.appearances}</dd></div>
          <div><dt>Goals</dt><dd>{s.goals}</dd></div>
          <div><dt>Assists</dt><dd>{s.assists}</dd></div>
          <div><dt>Shirt number</dt><dd>{player.shirt_number ?? '-'}</dd></div>
        </dl>
        {moves.length > 0 && (
          <>
            <h2>Transfer history</h2>
            <TransferList transfers={moves} />
          </>
        )}
      </div>
    </>
  );
}
