import { Link } from 'react-router-dom';
import { signed } from '../lib/format';
import Crest from './Crest';
import { Empty } from './State';

const COLUMNS = [
  ['P', 'Played', 'played'],
  ['W', 'Won', 'won'],
  ['D', 'Drawn', 'drawn'],
  ['L', 'Lost', 'lost'],
  ['GF', 'Goals for', 'gf'],
  ['GA', 'Goals against', 'ga'],
  ['GD', 'Goal difference', 'gd'],
];
const COMPACT = ['played', 'gd'];
const WORDS = { W: 'Win', D: 'Draw', L: 'Loss' };

export default function StandingsTable({ rows, compact = false }) {
  if (!rows.length) return <Empty>No teams in the league yet.</Empty>;
  const columns = compact ? COLUMNS.filter((c) => COMPACT.includes(c[2])) : COLUMNS;

  return (
    <div className="table-scroll">
      <table className="table standings">
        <thead>
          <tr>
            <th scope="col" className="pos"><abbr title="Position">#</abbr></th>
            <th scope="col" className="left">Team</th>
            {columns.map(([short, full]) => (
              <th scope="col" key={short}><abbr title={full}>{short}</abbr></th>
            ))}
            <th scope="col"><abbr title="Points">Pts</abbr></th>
            {!compact && <th scope="col" className="left">Last five</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.team.id} className={r.position === 1 && r.played ? 'leader' : undefined}>
              <td className="pos">{r.position}</td>
              <th scope="row" className="left">
                <Link to={`/teams/${r.team.id}`} className="team-link">
                  <Crest team={r.team} size={30} />
                  <span className="full">{r.team.name}</span>
                  <span className="short">{r.team.short_name}</span>
                </Link>
              </th>
              {columns.map(([short, , key]) => (
                <td key={short}>{key === 'gd' ? signed(r.gd) : r[key]}</td>
              ))}
              <td className="points">{r.points}</td>
              {!compact && (
                <td className="left">
                  <span className="form">
                    {r.form.map((o, i) => (
                      <span key={i} className={`form-${o}`} title={WORDS[o]}>{o}</span>
                    ))}
                  </span>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
