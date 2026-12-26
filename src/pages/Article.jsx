import { Link, useParams } from 'react-router-dom';
import { formatDate, NEWS_CATEGORIES } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';
import NotFound from './NotFound';

export default function Article() {
  const { id } = useParams();
  const { publishedNews } = useLeague();
  const item = publishedNews.find((n) => n.id === id);
  if (!item) return <NotFound />;
  return (
    <article className="wrap section article">
      <h1>{item.title}</h1>
      <p className="meta">
        <span>{NEWS_CATEGORIES[item.category]}</span>
        <time dateTime={item.published_at}>{formatDate(item.published_at)}</time>
      </p>
      {/* Plain text rendering: article content is never treated as HTML. */}
      <div className="prose">
        {item.body.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <p className="actions">
        {item.fixture_id && <Link to={`/match/${item.fixture_id}`} className="button">View the match</Link>}
        <Link to="/news" className="button ghost">Back to news</Link>
      </p>
    </article>
  );
}
