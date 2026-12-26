import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { Loading } from './components/State';
import Home from './pages/Home';
import Table from './pages/Table';
import Fixtures from './pages/Fixtures';
import Match from './pages/Match';
import Teams from './pages/Teams';
import TeamProfile from './pages/TeamProfile';
import Players from './pages/Players';
import PlayerProfile from './pages/PlayerProfile';
import Transfers from './pages/Transfers';
import News from './pages/News';
import Article from './pages/Article';
import NotFound from './pages/NotFound';

const Admin = lazy(() => import('./admin/Admin'));

export default function App() {
  const { pathname } = useLocation();
  // Braces matter: newer browsers return a Promise from scrollTo, which React
  // would otherwise try to call as a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Suspense fallback={<Loading label="Loading dashboard" />}>
      <Routes>
        <Route path="/admin/*" element={<Admin />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="table" element={<Table />} />
          <Route path="fixtures" element={<Fixtures />} />
          <Route path="match/:id" element={<Match />} />
          <Route path="teams" element={<Teams />} />
          <Route path="teams/:id" element={<TeamProfile />} />
          <Route path="players" element={<Players />} />
          <Route path="players/:id" element={<PlayerProfile />} />
          <Route path="transfers" element={<Transfers />} />
          <Route path="news" element={<News />} />
          <Route path="news/:id" element={<Article />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
