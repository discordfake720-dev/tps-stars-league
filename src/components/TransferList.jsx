import { Link } from 'react-router-dom';
import { formatDate, TRANSFER_TYPES } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import Crest from './Crest';

function Club({ team }) {
  if (!team) return <span className="club">Free agent</span>;
  return (
    <Link to={`/teams/${team.id}`} className="club team-link"><Crest team={team} size={28} />{team.name}</Link>
  );
}

export default function TransferList({ transfers }) {
  const { teamById, playerById } = useLeague();
  return (
    <ul className="transfers">
      {transfers.map((t) => (
        <li key={t.id}>
          <div>
            <Link to={`/players/${t.player_id}`} className="transfer-player">{playerById.get(t.player_id)?.name}</Link>
            <span className="meta">
              <span>{TRANSFER_TYPES[t.type]}</span>
              <time dateTime={t.transfer_date}>{formatDate(t.transfer_date)}</time>
            </span>
            {t.note && <p>{t.note}</p>}
          </div>
          <div className="movement">
            <Club team={teamById.get(t.from_team_id)} />
            <span className="arrow" role="img" aria-label="moved to" />
            <Club team={teamById.get(t.to_team_id)} />
          </div>
        </li>
      ))}
    </ul>
  );
}
