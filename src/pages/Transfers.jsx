import { useState } from 'react';
import { PageTitle } from '../components/SectionHead';
import { Empty } from '../components/State';
import TransferList from '../components/TransferList';
import { useLeague } from '../lib/LeagueContext';

export default function Transfers() {
  const { data } = useLeague();
  const [team, setTeam] = useState('');
  const list = data.transfers.filter((t) => !team || t.from_team_id === team || t.to_team_id === team);
  return (
    <>
      <PageTitle title="Transfers">Player movements between clubs, newest first.</PageTitle>
      <div className="wrap section">
        <div className="filters">
          <label className="field inline">
            <span>Team</span>
            <select value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">All teams</option>
              {data.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>
        {list.length ? <TransferList transfers={list} /> : <Empty>No transfers recorded.</Empty>}
      </div>
    </>
  );
}
