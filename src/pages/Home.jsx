import { Link } from 'react-router-dom';
import Crest from '../components/Crest';
import { FixtureList } from '../components/FixtureRow';
import Leaders from '../components/Leaders';
import NewsList from '../components/NewsList';
import NextMatch from '../components/NextMatch';
import SectionHead from '../components/SectionHead';
import StandingsTable from '../components/StandingsTable';
import { Empty } from '../components/State';
import Ticker from '../components/Ticker';
import { useLeague } from '../lib/LeagueContext';

export default function Home() {
  const { data, seasonFixtures, upcoming, recent, standings, publishedNews } = useLeague();
  const teams = data.teams.filter((t) => t.active !== false);
  const featured = teams.filter((t) => t.featured);
  const goals = seasonFixtures.reduce((n, f) => {
    const r = f.status === 'completed' && data.results.find((x) => x.fixture_id === f.id);
    return r ? n + r.home_score + r.away_score : n;
  }, 0);

  return (
    <>
      <section className="banner">
        <picture>
          {/* Phones get the artwork only; the wording is shown as real text below. */}
          <source media="(max-width: 640px)" srcSet="/banner-art.jpg" />
          <img
            src="/banner.jpg"
            srcSet="/banner-960.jpg 960w, /banner.jpg 1672w"
            sizes="100vw"
            width="1672"
            height="941"
            alt={`${data.settings.league_name}, Season 4: three players holding the league trophy`}
            fetchPriority="high"
          />
        </picture>
      </section>

      <section className="intro">
        <div className="wrap intro-row">
          <div>
            <h1>{data.settings.league_name}</h1>
            <p>
              <strong>Compete. Improve. Be a star.</strong>
              <span>{data.settings.season_label}, {data.settings.current_season}: {teams.length} clubs, {seasonFixtures.length} matches, one title.</span>
            </p>
          </div>
          <p className="actions">
            <Link to="/table" className="button invert">See the league table</Link>
            <Link to="/fixtures" className="button outline">Fixtures and results</Link>
          </p>
        </div>
      </section>

      <Ticker />

      <section className="hero">
        <dl className="wrap season-numbers">
          <div><dt>Matches played</dt><dd>{recent.filter((f) => f.status === 'completed').length}</dd></div>
          <div><dt>Goals scored</dt><dd>{goals}</dd></div>
          <div><dt>Registered players</dt><dd>{data.players.length}</dd></div>
          <div><dt>League leaders</dt><dd>{standings[0]?.played ? standings[0].team.short_name : '-'}</dd></div>
        </dl>
      </section>

      <NextMatch />

      <section className="wrap section table-leaders">
        <div>
          <SectionHead title="League table" to="/table" linkLabel="Full table" />
          <StandingsTable rows={standings} compact />
        </div>
        <div>
          <SectionHead title="Player leaders" to="/players" linkLabel="All players" />
          <Leaders />
        </div>
      </section>

      <section className="wrap section split">
        <div>
          <SectionHead title="Latest results" to="/fixtures" linkLabel="All results" />
          {recent.length ? <FixtureList fixtures={recent.slice(0, 4)} /> : <Empty>No matches played yet.</Empty>}
        </div>
        <div>
          <SectionHead title="Upcoming fixtures" to="/fixtures" linkLabel="Full schedule" />
          {upcoming.length ? <FixtureList fixtures={upcoming.slice(0, 4)} /> : <Empty>No fixtures scheduled.</Empty>}
        </div>
      </section>

      <section className="wrap section">
        <SectionHead title="Latest news" to="/news" linkLabel="All news" />
        {publishedNews.length ? <NewsList items={publishedNews.slice(0, 4)} lead /> : <Empty>No news published yet.</Empty>}
      </section>

      {featured.length > 0 && (
        <section className="wrap section">
          <SectionHead title="Featured teams" to="/teams" linkLabel="All teams" />
          <ul className="team-grid">
            {featured.slice(0, 4).map((t) => (
              <li key={t.id}>
                <Link to={`/teams/${t.id}`} className="team-card">
                  <Crest team={t} size={112} />
                  <h3>{t.name}</h3>
                  <p>{t.stadium}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
