import { useState } from 'react';
import { FixtureList } from '../components/FixtureRow';
import { PageTitle } from '../components/SectionHead';
import { Empty } from '../components/State';
import { useLeague } from '../lib/LeagueContext';

const VIEWS = [
  ['all', 'All matches', () => true],
  ['results', 'Results', (f) => f.status === 'completed' || f.status === 'live'],
  ['upcoming', 'Upcoming', (f) => f.status === 'scheduled' || f.status === 'postponed'],
];

export default function Fixtures() {
  const { data, seasonFixtures } = useLeague();
  const [view, setView] = useState('all');
  const [team, setTeam] = useState('');

  const test = VIEWS.find(([key]) => key === view)[2];
  const list = seasonFixtures.filter((f) => test(f) && (!team || f.home_team_id === team || f.away_team_id === team));
  const matchdays = [...new Set(list.map((f) => f.matchday))].sort((a, b) => (view === 'results' ? b - a : a - b));

  return (
    <>
      <PageTitle title="Fixtures & results">Kick-off times are shown in your local time.</PageTitle>
      <div className="wrap section">
        <div className="filters">
          <div className="tabs" role="group" aria-label="Show">
            {VIEWS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
            ))}
          </div>
          <label className="field inline">
            <span>Team</span>
            <select value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">All teams</option>
              {data.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>
        {!matchdays.length && <Empty>No matches match this filter.</Empty>}
        {matchdays.map((day) => (
          <section key={day} className="matchday">
            <h2>Matchday {day}</h2>
            <FixtureList fixtures={list.filter((f) => f.matchday === day)} />
          </section>
        ))}
      </div>
    </>
  );
}
