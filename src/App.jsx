import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from './components/arc/empty-state/empty-state';
import { ThemeSwitch } from './components/arc/theme-switch/theme-switch';
import { ButtonLink, PokeballMark } from './components/ui.jsx';
import { usePageTitle, useTheme } from './hooks.js';
import ComparePage from './pages/ComparePage.jsx';
import FieldGuidePage from './pages/FieldGuidePage.jsx';
import PokemonDetailPage from './pages/PokemonDetailPage.jsx';
import QuizPage from './pages/QuizPage.jsx';
import TeamBuilderPage from './pages/TeamBuilderPage.jsx';
import { useTeam } from './state.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Field guide', end: true },
  { to: '/team', label: 'Team builder', showCount: true },
  { to: '/compare', label: 'Compare' },
  { to: '/quiz', label: 'Quiz' },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <div className="container">
      <EmptyState
        className="empty-wrap not-found"
        label="Page not found"
        icon={<Compass size={22} strokeWidth={1.75} />}
        title="Page not found"
        description="That link does not match a page in the field guide. Head back and pick a Pokémon instead."
        action={<ButtonLink to="/">Back to field guide</ButtonLink>}
      />
    </div>
  );
}

export default function App() {
  const { theme, setTheme } = useTheme();
  const { team } = useTeam();
  const location = useLocation();
  const onDetailPage = location.pathname.startsWith('/pokemon/');

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>
      <ScrollToTop />

      <header className="site-header">
        <div className="container header-inner">
          <Link className="brand" to="/" aria-label="Pokédex Field Guide home">
            <PokeballMark />
            <span>Pokédex</span>
          </Link>

          <nav className="primary-nav" aria-label="Primary">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => {
                  const active = isActive || (item.to === '/' && onDetailPage);
                  return 'nav-link' + (active ? ' is-active' : '');
                }}
                aria-current={(item.to === '/' && onDetailPage) ? 'page' : undefined}
              >
                {item.label}
                {item.showCount && (
                  <span className="nav-count" aria-label={team.length + ' of 6 team slots filled'}>
                    {team.length}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <ThemeSwitch
              theme={theme}
              iconOnly
              onThemeChange={(next) => setTheme(next)}
            />
          </div>
        </div>
      </header>

      <main id="main" className="page-enter" tabIndex={-1} key={location.pathname}>
        <Routes>
          <Route path="/" element={<FieldGuidePage />} />
          <Route path="/pokemon/:id" element={<PokemonDetailPage />} />
          <Route path="/team" element={<TeamBuilderPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <PokeballMark size={20} />
            <span>Pokédex Field Guide</span>
            <span className="footer-sep" aria-hidden="true">·</span>
            <span>React classroom demo</span>
          </div>
          <p>
            Data and artwork from{' '}
            <a href="https://pokeapi.co" target="_blank" rel="noreferrer">PokéAPI</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
