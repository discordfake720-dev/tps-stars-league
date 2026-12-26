// Demonstration data: fictional clubs and people. Deterministic, so the site
// looks the same on every load and `npm run seed:sql` can load it into Supabase.

const PREFIX = { team: 1, player: 2, fixture: 3, transfer: 4, news: 5, stat: 6 };
const id = (kind, n) => `00000000-0000-4000-800${PREFIX[kind]}-${String(n).padStart(12, '0')}`;

let seed = 4;
const random = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const pick = (list) => list[Math.floor(random() * list.length)];

export const settings = {
  id: 1,
  league_name: 'TPS Stars League',
  short_name: 'TSL',
  current_season: '2026/27',
  season_label: 'Season 4',
  points_win: 3,
  points_draw: 1,
  points_loss: 0,
  contact_email: '',
};

const TEAM_ROWS = [
  ['Harbour City FC', 'HCF', 'Harbour Park', 'Marcus Bell', '#1f9bd1', true],
  ['Northgate United', 'NGU', 'Northgate Ground', 'Elena Petrova', '#d9364c', true],
  ['Riverside Athletic', 'RIV', 'The Boathouse', 'Daniel Okafor', '#1fa97a', true],
  ['Oakfield Rovers', 'OAK', 'Oakfield Lane', 'Samir Haddad', '#e0912f', true],
  ['Ironworks FC', 'IRN', 'Foundry Road', 'Jonas Weber', '#7b8496', false],
  ['Kingsmead Wanderers', 'KMW', 'Kingsmead Arena', 'Priya Nair', '#8456d6', false],
  ['Summit Strikers', 'SUM', 'Summit Field', 'Tom Gallagher', '#2f62d9', false],
  ['Eastbrook Phoenix', 'EBP', 'Phoenix Fields', 'Lucia Romero', '#e25a2b', false],
];

export const teams = TEAM_ROWS.map(([name, short_name, stadium, manager_name, color, featured], i) => ({
  id: id('team', i + 1),
  name,
  short_name,
  stadium,
  manager_name,
  primary_color: color,
  featured,
  active: true,
  founded: 2023,
  logo_url: null,
  about: `${name} play their home matches at ${stadium} under manager ${manager_name}.`,
}));

const FIRST = ['Adam', 'Bilal', 'Carlos', 'David', 'Emre', 'Felix', 'Gabriel', 'Hugo', 'Ibrahim', 'Jakub', 'Kofi', 'Liam', 'Mateo', 'Noah', 'Omar', 'Pavel', 'Rafael', 'Sami', 'Theo', 'Yusuf', 'Luca', 'Jamal', 'Nico', 'Aron'];
const LAST = ['Adeyemi', 'Becker', 'Costa', 'Dubois', 'Eriksen', 'Fofana', 'Garcia', 'Hansen', 'Ivanov', 'Jensen', 'Kaya', 'Lopez', 'Mensah', 'Novak', 'Ortiz', 'Park', 'Quinn', 'Rossi', 'Silva', 'Tanaka', 'Urban', 'Vargas', 'Walsh', 'Yilmaz', 'Zielinski'];
const SQUAD = [['GK', 1], ['DF', 2], ['DF', 3], ['DF', 4], ['DF', 5], ['MF', 6], ['MF', 8], ['MF', 10], ['FW', 7], ['FW', 9], ['FW', 11], ['MF', 14]];

const usedNames = new Set();
export const players = teams.flatMap((team, t) =>
  SQUAD.map(([position, shirt_number], i) => {
    let name;
    do name = `${pick(FIRST)} ${pick(LAST)}`;
    while (usedNames.has(name));
    usedNames.add(name);
    return { id: id('player', t * SQUAD.length + i + 1), team_id: team.id, name, position, shirt_number, nationality: null, photo_url: null };
  }),
);

// Double round robin (circle method): 8 teams, 14 matchdays.
const DATES = ['2026-09-12', '2026-09-19', '2026-09-26', '2026-10-03', '2026-10-17', '2026-10-24', '2026-11-07', '2026-11-21', '2026-12-05', '2026-12-19', '2027-01-09', '2027-01-16', '2027-01-30', '2027-02-06'];
const PLAYED_MATCHDAYS = 10;
const STRENGTH = [0.9, 0.85, 0.7, 0.65, 0.5, 0.45, 0.4, 0.3];

export const fixtures = [];
export const results = [];
export const stats = [];

const goalCount = (strength) => {
  let goals = 0;
  for (let i = 0; i < 5; i += 1) if (random() < 0.12 + strength * 0.3) goals += 1;
  return goals;
};

const order = [0, 1, 2, 3, 4, 5, 6, 7];
for (let round = 0; round < 14; round += 1) {
  const rotation = round % 7;
  const rest = order.slice(1);
  const ring = [0, ...rest.slice(rotation), ...rest.slice(0, rotation)];
  for (let m = 0; m < 4; m += 1) {
    let pair = [ring[m], ring[7 - m]];
    if ((round < 7) === (m % 2 === 1)) pair = pair.reverse();
    const [h, a] = pair;
    const n = fixtures.length + 1;
    const fixture = {
      id: id('fixture', n),
      season: settings.current_season,
      matchday: round + 1,
      home_team_id: teams[h].id,
      away_team_id: teams[a].id,
      kickoff: `${DATES[round]}T${['11:00', '12:30', '14:00', '15:30'][m]}:00.000Z`,
      venue: teams[h].stadium,
      status: round < PLAYED_MATCHDAYS ? 'completed' : 'scheduled',
    };
    fixtures.push(fixture);
    if (fixture.status !== 'completed') continue;

    const home_score = goalCount(STRENGTH[h] + 0.1);
    const away_score = goalCount(STRENGTH[a]);
    results.push({ fixture_id: fixture.id, home_score, away_score, report: null });

    for (const [t, goals] of [[h, home_score], [a, away_score]]) {
      const squad = players.filter((p) => p.team_id === teams[t].id);
      const benched = squad[1 + Math.floor(random() * (squad.length - 1))];
      const lineup = squad
        .filter((p) => p !== benched)
        .map((p) => ({ fixture_id: fixture.id, player_id: p.id, team_id: p.team_id, goals: 0, assists: 0 }));
      const attackers = lineup.flatMap((s) => {
        const { position } = players.find((p) => p.id === s.player_id);
        return Array(position === 'FW' ? 6 : position === 'MF' ? 3 : position === 'DF' ? 1 : 0).fill(s);
      });
      for (let g = 0; g < goals; g += 1) {
        const scorer = pick(attackers);
        scorer.goals += 1;
        const helper = pick(attackers);
        if (helper !== scorer) helper.assists += 1;
      }
      stats.push(...lineup);
    }
  }
}

// Each transferred player's current team is the destination of the move.
const move = (n, playerNumber, fromIndex, type, transfer_date, note) => {
  const player = players[playerNumber];
  return {
    id: id('transfer', n),
    player_id: player.id,
    from_team_id: teams[fromIndex]?.id ?? null,
    to_team_id: player.team_id,
    type,
    transfer_date,
    note,
  };
};

export const transfers = [
  move(1, 9, 4, 'permanent', '2026-12-21', 'Signed during the winter window.'),
  move(2, 31, 6, 'loan', '2026-12-18', 'On loan until the end of the season.'),
  move(3, 19, 5, 'permanent', '2026-08-28', 'Joined ahead of Season 4.'),
  move(4, 45, null, 'free', '2026-08-20', 'Registered as a free agent.'),
  move(5, 71, 3, 'permanent', '2026-08-15', 'Pre-season move.'),
];

const teamName = (teamId) => teams.find((t) => t.id === teamId).name;
const reportFixture = fixtures.filter((f) => f.status === 'completed').at(-4);
const reportResult = results.find((r) => r.fixture_id === reportFixture.id);
const scoreLine = `${teamName(reportFixture.home_team_id)} ${reportResult.home_score}-${reportResult.away_score} ${teamName(reportFixture.away_team_id)}`;

const article = (n, category, published_at, title, excerpt, body, fixture_id = null) => ({
  id: id('news', n), category, title, excerpt, body, fixture_id, published: true, published_at,
});

export const news = [
  article(1, 'announcement', '2026-12-23T10:00:00.000Z', 'Season 4 resumes on 9 January',
    'The second half of the season starts with four matches on matchday 11.',
    'The league returns from the winter break on Saturday 9 January.\n\nAll eight clubs are in action. Managers should confirm their squads with the league office before the first kick-off.'),
  article(2, 'update', '2026-12-21T09:00:00.000Z', 'Winter transfer window is open',
    'Clubs can register new signings and loan moves until the season resumes.',
    'The winter transfer window is now open.\n\nEvery completed move is listed on the Transfers page once the league office has registered it.'),
  article(3, 'match_report', '2026-12-19T18:00:00.000Z', scoreLine,
    'Matchday 10 report from the final round before the winter break.',
    `${scoreLine} at ${reportFixture.venue}.\n\nThe match was part of the last round of fixtures before the winter break.`,
    reportFixture.id),
  article(4, 'announcement', '2026-08-30T12:00:00.000Z', 'Eight clubs line up for Season 4',
    'Every club plays the others twice, home and away, over 14 matchdays.',
    'Season 4 of the TPS Stars League has eight clubs.\n\nThree points are awarded for a win and one for a draw. Teams level on points are separated by goal difference, then goals scored.'),
];

export const demoData = { settings, teams, players, fixtures, results, stats, transfers, news };
