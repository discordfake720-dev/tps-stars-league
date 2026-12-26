import { useState } from 'react';
import NewsList from '../components/NewsList';
import { PageTitle } from '../components/SectionHead';
import { Empty } from '../components/State';
import { NEWS_CATEGORIES } from '../lib/format';
import { useLeague } from '../lib/LeagueContext';

export default function News() {
  const { publishedNews } = useLeague();
  const [category, setCategory] = useState('');
  const list = publishedNews.filter((n) => !category || n.category === category);
  return (
    <>
      <PageTitle title="News">Announcements, match reports and updates from the league.</PageTitle>
      <div className="wrap section">
        <div className="filters">
          <div className="tabs" role="group" aria-label="Category">
            {[['', 'All'], ...Object.entries(NEWS_CATEGORIES)].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>
            ))}
          </div>
        </div>
        {list.length ? <NewsList items={list} /> : <Empty>Nothing published here yet.</Empty>}
      </div>
    </>
  );
}
