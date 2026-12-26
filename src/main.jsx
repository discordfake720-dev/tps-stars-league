import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/archivo/wdth.css';
import './styles/base.css';
import App from './App';
import { AuthProvider } from './lib/AuthContext';
import { LeagueProvider } from './lib/LeagueContext';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LeagueProvider>
          <App />
        </LeagueProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
