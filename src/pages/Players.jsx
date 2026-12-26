import { useState } from 'react';
import { PageTitle } from '../components/SectionHead';
import SquadTable from '../components/SquadTable';
import { Empty } from '../components/State';
import { POSITIONS } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import { NO_STATS } from '../lib/standings';

const PAGE = 25;

export default function Players() {
  const { data, playerStats } = useLeague();
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const [position, setPosition] = useState('');
  const [sort, setSort] = useState('goals');
  const [limit, setLimit] = useState(PAGE);

  const stat = (p) => playerStats.get(p.id) ?? NO_STATS;
  const list = data.players
    .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((p) => (!team || p.team_id === team) && (!position || p.position === position))
    .sort((a, b) => (sort === 'name' ? 0 : stat(b)[sort] - stat(a)[sort]) || a.name.localeCompare(b.name));

  const change = (setter) => (e) => {
    setter(e.target.value);
    setLimit(PAGE);
  };

  return (
    <>
      <PageTitle title="Players">Appearances, goals and assists for {data.settings.current_season}</PageTitle>
      <div className="wrap section">
        <div className="filters">
          <label className="field inline">
            <span>Search</span>
            <input type="search" value={query} onChange={change(setQuery)} placeholder="Player name" />
          </label>
          <label className="field inline">
            <span>Team</span>
            <select value={team} onChange={change(setTeam)}>
              <option value="">All teams</option>
              {data.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="field inline">
            <span>Position</span>
            <select value={position} onChange={change(setPosition)}>
              <option value="">All positions</option>
              {Object.entries(POSITIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="field inline">
            <span>Sort by</span>
            <select value={sort} onChange={change(setSort)}>
              <option value="goals">Goals</option>
              <option value="assists">Assists</option>
              <option value="appearances">Appearances</option>
              <option value="name">Name</option>
            </select>
          </label>
        </div>
        {list.length ? <SquadTable players={list.slice(0, limit)} showTeam /> : <Empty>No players match these filters.</Empty>}
        {list.length > limit && (
          <button type="button" className="button ghost more" onClick={() => setLimit(limit + PAGE)}>
            Show more players ({list.length - limit} left)
          </button>
        )}
      </div>
    </>
  );
}
