import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import '@fontsource-variable/inter';
import './components/arc/foundation.css';
import './style.css';
import App from './App.jsx';
import { PokedexProvider } from './state.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <PokedexProvider>
        <App />
      </PokedexProvider>
    </HashRouter>
  </StrictMode>,
);
