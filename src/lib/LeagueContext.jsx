import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { demoData } from '../data/demo';
import { fetchLeague } from './api';
import { configError, isDemo, supabase } from './supabase';
import { useAuth } from './AuthContext';
import { computePlayerStats, computeStandings } from './standings';

const LeagueContext = createContext(null);

export function LeagueProvider({ children }) {
  const { userId, profile } = useAuth();
  const [data, setData] = useState(isDemo ? demoData : null);
  const [error, setError] = useState(configError);
  const request = useRef(0);

  const reload = useCallback(async () => {
    if (!supabase) return;
    const current = ++request.current;
    try {
      const next = await fetchLeague();
      if (current === request.current) {
        setData(next);
        setError(null);
      }
    } catch (e) {
      if (current === request.current) setError(e.message);
    }
  }, []);

  // Reload when the signed-in user or role changes (staff can also see drafts).
  useEffect(() => {
    reload();
  }, [reload, userId, profile?.role]);

  const value = useMemo(() => {
    if (!data) return { data: null, error, reload };
    const teamById = new Map(data.teams.map((t) => [t.id, t]));
    const playerById = new Map(data.players.map((p) => [p.id, p]));
    const resultByFixture = new Map(data.results.map((r) => [r.fixture_id, r]));
    const season = data.fixtures.filter((f) => f.season === data.settings.current_season);
    const byKickoff = [...season].sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff));
    return {
      data,
      error,
      reload,
      teamById,
      playerById,
      resultByFixture,
      seasonFixtures: byKickoff,
      upcoming: byKickoff.filter((f) => f.status === 'scheduled' || f.status === 'postponed'),
      recent: byKickoff.filter((f) => f.status === 'completed' || f.status === 'live').reverse(),
      standings: computeStandings(data.teams, data.fixtures, data.results, data.settings),
      playerStats: computePlayerStats(data.fixtures, data.stats, data.settings),
      publishedNews: data.news.filter((n) => n.published),
    };
  }, [data, error, reload]);

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

export const useLeague = () => useContext(LeagueContext);
