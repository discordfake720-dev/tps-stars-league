// Pure functions: league standings and player statistics are always derived
// from match data, never typed in by hand.

export function computeStandings(teams, fixtures, results, settings) {
  const season = settings.current_season;
  const points = { W: settings.points_win, D: settings.points_draw, L: settings.points_loss };
  const rows = new Map(
    teams
      .filter((t) => t.active !== false)
      .map((t) => [t.id, { team: t, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0, form: [] }]),
  );
  const resultByFixture = new Map(results.map((r) => [r.fixture_id, r]));

  const played = fixtures
    .filter((f) => f.season === season && f.status === 'completed' && resultByFixture.has(f.id))
    .sort((a, b) => new Date(a.kickoff) - new Date(b.kickoff));

  for (const f of played) {
    const r = resultByFixture.get(f.id);
    const sides = [
      [rows.get(f.home_team_id), r.home_score, r.away_score],
      [rows.get(f.away_team_id), r.away_score, r.home_score],
    ];
    for (const [row, scored, conceded] of sides) {
      if (!row) continue;
      const outcome = scored > conceded ? 'W' : scored < conceded ? 'L' : 'D';
      row.played += 1;
      row.won += outcome === 'W' ? 1 : 0;
      row.drawn += outcome === 'D' ? 1 : 0;
      row.lost += outcome === 'L' ? 1 : 0;
      row.gf += scored;
      row.ga += conceded;
      row.gd = row.gf - row.ga;
      row.points += points[outcome];
      row.form = [...row.form, outcome].slice(-5);
    }
  }

  return [...rows.values()]
    .sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf || a.team.name.localeCompare(b.team.name))
    .map((row, i) => ({ ...row, position: i + 1 }));
}

/** Map of player id -> { appearances, goals, assists } for the current season. */
export function computePlayerStats(fixtures, stats, settings) {
  const counted = new Set(
    fixtures.filter((f) => f.season === settings.current_season && f.status === 'completed').map((f) => f.id),
  );
  const totals = new Map();
  for (const s of stats) {
    if (!counted.has(s.fixture_id)) continue;
    const t = totals.get(s.player_id) ?? { appearances: 0, goals: 0, assists: 0 };
    t.appearances += 1;
    t.goals += s.goals;
    t.assists += s.assists;
    totals.set(s.player_id, t);
  }
  return totals;
}

export const NO_STATS = Object.freeze({ appearances: 0, goals: 0, assists: 0 });
