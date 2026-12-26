// Writes supabase/seed.sql from the demonstration data: `npm run seed:sql`.
import { writeFileSync } from 'node:fs';
import { demoData } from '../src/data/demo.js';

const lit = (v) => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return `'${String(v).replaceAll("'", "''")}'`;
};

const insert = (table, rows, columns) =>
  `insert into public.${table} (${columns.join(', ')}) values\n${rows
    .map((r) => `  (${columns.map((c) => lit(r[c])).join(', ')})`)
    .join(',\n')};\n`;

const { teams, players, fixtures, results, stats, transfers, news } = demoData;
const played = new Set(results.map((r) => r.fixture_id));

const sql = `-- OPTIONAL demonstration data (fictional clubs and players).
-- Load only into an empty league, after the migration.
begin;
${insert('teams', teams, ['id', 'name', 'short_name', 'stadium', 'manager_name', 'founded', 'about', 'primary_color', 'featured', 'active'])}
${insert('players', players, ['id', 'team_id', 'name', 'position', 'shirt_number'])}
-- Fixtures start as scheduled, then are completed once their results exist.
${insert('fixtures', fixtures.map((f) => ({ ...f, status: 'scheduled' })), ['id', 'season', 'matchday', 'home_team_id', 'away_team_id', 'kickoff', 'venue', 'status'])}
${insert('results', results, ['fixture_id', 'home_score', 'away_score'])}
${insert('player_match_stats', stats, ['fixture_id', 'player_id', 'team_id', 'goals', 'assists'])}
update public.fixtures set status = 'completed' where id in (${[...played].map(lit).join(', ')});

${insert('transfers', transfers, ['id', 'player_id', 'from_team_id', 'to_team_id', 'type', 'transfer_date', 'note'])}
${insert('news', news, ['id', 'category', 'title', 'excerpt', 'body', 'fixture_id', 'published', 'published_at'])}
commit;
`;

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log('Wrote supabase/seed.sql');
