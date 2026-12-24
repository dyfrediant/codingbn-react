import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, Info, Plus, SearchX } from 'lucide-react';
import { Badge } from '../components/arc/badge/badge';
import { Button } from '../components/arc/button/button';
import { EmptyState } from '../components/arc/empty-state/empty-state';
import { Input } from '../components/arc/input/input';
import { Pagination } from '../components/arc/pagination/pagination';
import SegmentedControl from '../components/arc/segmented-control/segmented-control';
import {
  ButtonLink,
  PokemonArtwork,
  SelectField,
  TypeList,
} from '../components/ui.jsx';
import { useCatalogue, useDebouncedValue, usePageTitle } from '../hooks.js';
import {
  formatId,
  formatName,
  getSamplePokemon,
  normalizeQuery,
  PAGE_SIZE,
  TEAM_SIZE,
} from '../pokemon.js';
import { STAT_LABELS, STAT_KEYS, TYPES, statValue, totalStats } from '../typeChart.js';
import { useTeam } from '../state.jsx';

const FEATURED = getSamplePokemon(25);
const SORT_OPTIONS = [
  { value: 'number', label: 'Pokédex number' },
  { value: 'name', label: 'Name (A to Z)' },
];
const VIEW_OPTIONS = [
  { value: 'grid', label: 'Grid' },
  { value: 'list', label: 'List' },
];

function QuickAddButton({ pokemon, className }) {
  const { team, toggleTeam } = useTeam();
  const inTeam = team.some((entry) => entry.id === pokemon.id);
  const full = team.length >= TEAM_SIZE;
  const name = formatName(pokemon.name);
  const disabled = full && !inTeam;
  const title = inTeam ? 'Remove from team' : disabled ? 'Your team is full. Remove a Pokémon first.' : 'Add to team';

  return (
    <Button
      type="button"
      size="sm"
      iconOnly
      variant={inTeam ? 'primary' : 'secondary'}
      className={className}
      disabled={disabled}
      aria-pressed={inTeam}
      aria-label={inTeam ? 'Remove ' + name + ' from team' : 'Add ' + name + ' to team'}
      title={title}
      onClick={() => toggleTeam(pokemon)}
    >
      {inTeam ? <Check size={16} strokeWidth={2} /> : <Plus size={16} strokeWidth={2} />}
    </Button>
  );
}

function PokemonCard({ pokemon, eager }) {
  const name = formatName(pokemon.name);
  return (
    <li>
      <article className="pokemon-card">
        <div className="card-media">
          <Link
            className="card-art-link"
            to={'/pokemon/' + pokemon.id}
            state={{ pokemon }}
            aria-label={'View ' + name + ' details, ' + formatId(pokemon.id)}
          >
            <span className="card-number">{formatId(pokemon.id)}</span>
            <PokemonArtwork src={pokemon.image} id={pokemon.id} eager={eager} />
          </Link>
          <QuickAddButton pokemon={pokemon} className="card-add" />
        </div>
        <div className="card-body">
          <h3>
            <Link className="card-link" to={'/pokemon/' + pokemon.id} state={{ pokemon }}>{name}</Link>
          </h3>
          <TypeList types={pokemon.types} />
          <div className="card-footer">
            <span>BST <strong>{totalStats(pokemon)}</strong></span>
            <Link className="card-detail-link" to={'/pokemon/' + pokemon.id} state={{ pokemon }}>
              Details <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    </li>
  );
}

function PokemonRow({ pokemon }) {
  const { team, toggleTeam } = useTeam();
  const inTeam = team.some((entry) => entry.id === pokemon.id);
  const full = team.length >= TEAM_SIZE;
  const name = formatName(pokemon.name);

  return (
    <li>
      <article className="pokemon-row">
        <Link
          className="row-media"
          to={'/pokemon/' + pokemon.id}
          state={{ pokemon }}
          aria-label={'View ' + name + ' details, ' + formatId(pokemon.id)}
        >
          <span className="row-number">{formatId(pokemon.id)}</span>
          <PokemonArtwork src={pokemon.image} id={pokemon.id} />
        </Link>
        <div className="row-identity">
          <h3>
            <Link className="card-link" to={'/pokemon/' + pokemon.id} state={{ pokemon }}>{name}</Link>
          </h3>
          <TypeList types={pokemon.types} />
        </div>
        <dl className="row-stats" aria-label="Base stats">
          {STAT_KEYS.map((key) => (
            <div key={key}>
              <dt>{STAT_LABELS[key]}</dt>
              <dd>{statValue(pokemon, key)}</dd>
            </div>
          ))}
        </dl>
        <div className="row-actions">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={full && !inTeam}
            aria-pressed={inTeam}
            onClick={() => toggleTeam(pokemon)}
          >
            {inTeam ? <Check size={15} /> : <Plus size={15} />}
            {inTeam ? 'In team' : 'Add'}
          </Button>
          <Link
            className="row-detail-link"
            to={'/pokemon/' + pokemon.id}
            state={{ pokemon }}
            aria-label={'View ' + name + ' details'}
          >
            <ArrowUpRight size={18} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </article>
    </li>
  );
}

function CatalogueSkeleton({ view }) {
  if (view === 'list') {
    return (
      <div className="skeleton-list" role="status" aria-label="Loading Pokémon">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="row-skeleton" key={index}>
            <span className="skeleton-box skeleton-thumb" />
            <span className="skeleton-line skeleton-w40" />
            <span className="skeleton-line skeleton-w60" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="catalogue-grid" role="status" aria-label="Loading Pokémon">
      {Array.from({ length: 8 }, (_, index) => (
        <div className="card-skeleton" key={index}>
          <span className="skeleton-box skeleton-media" />
          <span className="skeleton-line skeleton-w60" />
          <span className="skeleton-line skeleton-w40" />
        </div>
      ))}
    </div>
  );
}

function FeaturedCard() {
  return (
    <aside className="hero-feature" aria-label="Featured Pokémon">
      <div className="feature-art">
        <span className="feature-number">{formatId(FEATURED.id)}</span>
        <PokemonArtwork src={FEATURED.image} id={FEATURED.id} eager />
      </div>
      <div className="feature-body">
        <div className="feature-heading">
          <h2>Pikachu</h2>
          <Badge tone="info" size="sm" pill>Featured</Badge>
        </div>
        <TypeList types={FEATURED.types} />
        <dl className="feature-metrics">
          <div><dt>HP</dt><dd>{statValue(FEATURED, 'hp')}</dd></div>
          <div><dt>Speed</dt><dd>{statValue(FEATURED, 'speed')}</dd></div>
          <div><dt>Total</dt><dd>{totalStats(FEATURED)}</dd></div>
        </dl>
        <Link className="feature-link" to="/pokemon/25" state={{ pokemon: FEATURED }}>
          View details <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}

export default function FieldGuidePage() {
  usePageTitle('Field guide');

  const [searchParams, setSearchParams] = useSearchParams();
  const catalogueRef = useRef(null);
  const [sampleMode, setSampleMode] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState(false);

  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const query = normalizeQuery(searchParams.get('q') ?? '');
  const rawType = searchParams.get('type');
  const type = TYPES.includes(rawType) ? rawType : 'all';
  const sort = searchParams.get('sort') === 'name' ? 'name' : 'number';
  const view = searchParams.get('view') === 'list' ? 'list' : 'grid';

  const [draft, setDraft] = useState(query);
  const debouncedDraft = useDebouncedValue(draft, 320);

  const updateParams = useCallback((updates, options = {}) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === '') next.delete(key);
        else next.set(key, String(value));
      }
      return next;
    }, options);
  }, [setSearchParams]);

  // Typing updates the URL after a short pause. This effect deliberately does not
  // depend on query or setSearchParams: either changes identity on every navigation,
  // and re-running with the previous draft would immediately undo a Back click.
  useEffect(() => {
    const nextQuery = normalizeQuery(draft);
    if (nextQuery === query) return;
    updateParams({ q: nextQuery || null, page: null }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedDraft]);

  // Browser back/forward or "Clear filters" can change the URL behind the input.
  useEffect(() => {
    setDraft((current) => (query !== normalizeQuery(current) ? query : current));
  }, [query]);

  const handleFallback = useCallback(() => {
    setSampleMode(true);
    setFallbackNotice(true);
  }, []);

  const { result, loading } = useCatalogue({ page, query, type, sort, sampleMode, onFallback: handleFallback });

  const totalPages = result ? Math.max(1, Math.ceil(result.count / PAGE_SIZE)) : 1;

  useEffect(() => {
    if (!loading && result && result.count > 0 && page > totalPages) {
      updateParams({ page: totalPages > 1 ? totalPages : null }, { replace: true });
    }
  }, [loading, result, page, totalPages, updateParams]);

  const activeFilters = Boolean(query) || type !== 'all';

  function changeFilter(key, value) {
    const defaults = { type: 'all', sort: 'number', view: 'grid' };
    updateParams({ [key]: value === defaults[key] ? null : value, page: null });
  }

  function clearFilters() {
    setDraft('');
    updateParams({ q: null, type: null, sort: null, page: null });
  }

  function changePage(nextPage) {
    if (nextPage === page) return;
    updateParams({ page: nextPage <= 1 ? null : nextPage });
    requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      catalogueRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  function toggleSampleMode() {
    if (sampleMode) {
      setSampleMode(false);
      setFallbackNotice(false);
      if (rawPage && page !== 1) updateParams({ page: null });
    } else {
      setSampleMode(true);
      setFallbackNotice(false);
    }
  }

  let statusText = 'Loading Pokémon…';
  if (!loading && result) {
    if (result.count === 0) statusText = 'No Pokémon match these filters';
    else {
      const first = (page - 1) * PAGE_SIZE + 1;
      const last = first + result.entries.length - 1;
      statusText = result.count === 1
        ? '1 Pokémon found'
        : 'Showing ' + first + '–' + last + ' of ' + result.count.toLocaleString('en') + ' Pokémon';
    }
  }

  return (
    <div className="container">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">Build a team that covers every angle.</h1>
          <p>
            Browse the Pokédex, study type matchups, compare base stats, and put together a balanced team of six.
            Everything works on live data, and the classroom sample keeps the lesson running offline.
          </p>
          <div className="hero-actions">
            <ButtonLink to="/team">
              Open team builder <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
            </ButtonLink>
            <ButtonLink to="/quiz" variant="secondary">Take the quiz</ButtonLink>
          </div>
          <ul className="hero-facts" aria-label="Demo highlights">
            <li>Live PokéAPI</li>
            <li>25 offline entries</li>
            <li>18 types</li>
            <li>Team of {TEAM_SIZE}</li>
          </ul>
        </div>
        <FeaturedCard />
      </section>

      <section className="catalogue" id="catalogue" ref={catalogueRef} aria-labelledby="catalogue-title">
        <div className="section-heading">
          <div>
            <h2 id="catalogue-title">Field guide</h2>
            <p>Search by name or number, narrow by type, then add Pokémon to your team.</p>
          </div>
          <SegmentedControl
            label="Layout"
            options={VIEW_OPTIONS}
            value={view}
            onValueChange={(value) => changeFilter('view', value)}
          />
        </div>

        <div className="filter-bar">
          <Input
            label="Search"
            type="search"
            placeholder="Name or number, like Pikachu or 25"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <SelectField
            label="Sort by"
            value={sort}
            onChange={(value) => changeFilter('sort', value)}
            options={SORT_OPTIONS}
          />
          <div className="source-field">
            <span className="field-label">Data source</span>
            <div className="source-control">
              <Badge tone={sampleMode ? 'neutral' : 'success'} dot>
                {sampleMode ? 'Classroom sample' : 'Live PokéAPI'}
              </Badge>
              <Button type="button" size="sm" variant="ghost" onClick={toggleSampleMode}>
                {sampleMode ? 'Try live' : 'Use sample'}
              </Button>
            </div>
          </div>
        </div>

        <div className="type-filter" role="group" aria-label="Filter by type">
          <button
            type="button"
            className="type-chip"
            aria-pressed={type === 'all'}
            onClick={() => changeFilter('type', 'all')}
          >
            All types
          </button>
          {TYPES.map((item) => (
            <button
              key={item}
              type="button"
              className="type-chip"
              aria-pressed={type === item}
              onClick={() => changeFilter('type', item)}
            >
              {formatName(item)}
            </button>
          ))}
        </div>

        {sampleMode && (
          <div className="catalogue-notice" role="status">
            <Info size={17} strokeWidth={1.75} aria-hidden="true" />
            <p>
              {fallbackNotice
                ? 'Live data is unavailable right now. You are browsing the 25-Pokémon classroom sample.'
                : 'You are browsing the 25-Pokémon classroom sample. Type filters and every team tool work offline.'}
            </p>
            <Button type="button" variant="secondary" size="sm" onClick={toggleSampleMode}>Try live data</Button>
          </div>
        )}

        <div className="results-bar">
          <p className="results-count" role="status" aria-live="polite">{statusText}</p>
          {activeFilters && (
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>Clear filters</Button>
          )}
        </div>

        {loading && <CatalogueSkeleton view={view} />}

        {!loading && result && result.entries.length > 0 && view === 'grid' && (
          <ul className="catalogue-grid" aria-label="Pokémon catalogue">
            {result.entries.map((pokemon, index) => (
              <PokemonCard key={pokemon.id} pokemon={pokemon} eager={index < 4} />
            ))}
          </ul>
        )}

        {!loading && result && result.entries.length > 0 && view === 'list' && (
          <ul className="pokemon-list" aria-label="Pokémon catalogue">
            {result.entries.map((pokemon) => <PokemonRow key={pokemon.id} pokemon={pokemon} />)}
          </ul>
        )}

        {!loading && result && result.entries.length === 0 && (
          <EmptyState
            className="empty-wrap"
            label="No Pokémon found"
            icon={<SearchX size={22} strokeWidth={1.75} />}
            title="No Pokémon match"
            description="Try a shorter name, a different type, or clear the filters to see the whole catalogue."
            action={<Button type="button" variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        )}

        {!loading && result && result.count > 0 && totalPages > 1 && (
          <div className="catalogue-pagination">
            <Pagination
              page={Math.min(page, totalPages)}
              pageCount={totalPages}
              onPageChange={changePage}
              label="Pokédex pages"
            />
          </div>
        )}
      </section>
    </div>
  );
}
