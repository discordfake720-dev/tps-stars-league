import { Link } from 'react-router-dom';
import { POSITIONS } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import { NO_STATS } from '../lib/standings';
import Crest from './Crest';

export default function SquadTable({ players, showTeam = false }) {
  const { playerStats, teamById } = useLeague();
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th scope="col" className="pos"><abbr title="Shirt number">No.</abbr></th>
            <th scope="col" className="left">Player</th>
            {showTeam && <th scope="col" className="left">Team</th>}
            <th scope="col" className="left">Position</th>
            <th scope="col"><abbr title="Appearances">Apps</abbr></th>
            <th scope="col">Goals</th>
            <th scope="col">Assists</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => {
            const s = playerStats.get(p.id) ?? NO_STATS;
            const team = teamById.get(p.team_id);
            return (
              <tr key={p.id}>
                <td className="pos">{p.shirt_number ?? '-'}</td>
                <th scope="row" className="left"><Link to={`/players/${p.id}`}>{p.name}</Link></th>
                {showTeam && (
                  <td className="left">
                    {team ? (
                      <Link to={`/teams/${team.id}`} className="team-link"><Crest team={team} size={22} />{team.name}</Link>
                    ) : 'Free agent'}
                  </td>
                )}
                <td className="left">{POSITIONS[p.position]}</td>
                <td>{s.appearances}</td>
                <td>{s.goals}</td>
                <td>{s.assists}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
