import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import PokemonDetail, { Artwork, PokemonTypes } from './PokemonDetail.jsx';
import { formatId, formatName, getPokemon, getSample, PAGE_SIZE, sampleArtwork } from './pokemon.js';
import './style.css';

function readPokemonId(hash = window.location.hash) {
  return /^#\/pokemon\/([1-9]\d*)$/.exec(hash)?.[1] ?? null;
}

function PokemonCard({ pokemon, eager }) {
  return (
    <li className="card" data-type={pokemon.types[0]}>
      <a className="card-link" href={'#/pokemon/' + pokemon.id} aria-label={formatName(pokemon.name) + ' details'}>
        <div className="card-art">
          <span className="number">{formatId(pokemon.id)}</span>
          <Artwork key={pokemon.image} src={pokemon.image} id={pokemon.id} eager={eager} />
        </div>
        <div className="card-caption">
          <h3>{formatName(pokemon.name)}</h3>
          <PokemonTypes types={pokemon.types} />
        </div>
      </a>
    </li>
  );
}

function Pagination({ page, totalPages, onChange }) {
  return (
    <nav className="pagination" aria-label="Pokédex pages">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        <span aria-hidden="true">←</span> Previous
      </button>
      <span className="page-number">Page {page} of {totalPages}</span>
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Next <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}

function App() {
  const [page, setPage] = useState(1);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [sample, setSample] = useState(false);
  const [response, setResponse] = useState(null);
  const [liveCount, setLiveCount] = useState(null);
  const [detailId, setDetailId] = useState(readPokemonId);
  const cataloguePosition = useRef(null);
  const detailPage = useRef(null);

  useEffect(() => {
    function navigate(event) {
      const nextId = readPokemonId();
      if (nextId && !readPokemonId(new URL(event.oldURL).hash)) {
        cataloguePosition.current = { top: window.scrollY, id: nextId };
      }
      setDetailId(nextId);
    }

    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useLayoutEffect(() => {
    if (detailId) {
      window.scrollTo(0, 0);
      detailPage.current.focus({ preventScroll: true });
    } else if (cataloguePosition.current) {
      const { top, id } = cataloguePosition.current;
      cataloguePosition.current = null;
      document.querySelector('.card-link[href="#/pokemon/' + id + '"]')?.focus({ preventScroll: true });
      window.scrollTo(0, top);
    }
  }, [detailId]);

  useEffect(() => {
    if (sample || detailId || response) return;
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);

    getPokemon(page, query, controller.signal)
      .then((data) => {
        if (!active) return;
        setResponse(data);
        if (!query) setLiveCount(data.count);
      })
      .catch(() => {
        // Effect cleanup cancels stale requests. A timeout switches to the sample.
        if (!active) return;
        setPage(1);
        setSample(true);
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [page, query, sample, detailId, response]);

  const result = sample ? getSample(page, query) : response;
  const count = result?.count ?? liveCount;
  const totalPages = count === null ? null : Math.max(1, Math.ceil(count / PAGE_SIZE));
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = result ? first + result.entries.length - 1 : null;
  const selected = result?.entries.find(({ id }) => String(id) === detailId);

  function changePage(nextPage) {
    setResponse(null);
    setPage(nextPage);
  }

  function search(event) {
    event.preventDefault();
    const value = input.trim().toLowerCase().replace(/^#/, '').replace(/\s+/g, '-');
    const normalized = /^\d+$/.test(value) ? value.replace(/^0+(?=\d)/, '') : value;
    if (normalized === query && page === 1) return;
    setResponse(null);
    setPage(1);
    setQuery(normalized);
  }

  function resetSearch() {
    setInput('');
    setResponse(null);
    setPage(1);
    setQuery('');
  }

  function toggleSample() {
    setResponse(null);
    setLiveCount(null);
    setPage(1);
    setSample(!sample);
  }

  return (
    <>
      <header className="masthead wrap">
        <a className="wordmark" href={detailId ? '#' : './'}><span className="ball" aria-hidden="true" /> Pokédex</a>
        <span className="course">Brunei classroom demo</span>
      </header>
      <main className="wrap" hidden={Boolean(detailId)}>
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <h1 id="page-title">Explore the<br />Pokédex.</h1>
            <p>Browse Pokémon, discover their types, or look up a favourite by name or number.</p>
          </div>
          <figure className="hero-art">
            <img src={sampleArtwork(25)} alt="" fetchPriority="high" />
            <figcaption><span>#025</span> Pikachu</figcaption>
          </figure>
        </section>

        <section className="catalogue" aria-labelledby="catalogue-title">
          <div className="catalogue-heading">
            <h2 id="catalogue-title">{query ? 'Search results' : 'Pokémon catalogue'}</h2>
            <form className="search" role="search" onSubmit={search}>
              <input
                type="search"
                aria-label="Pokémon name or Pokédex number"
                placeholder="Name or number"
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />
              <button type="submit">Search</button>
            </form>
          </div>

          {sample && (
            <div className="sample-note">
              <span>Showing the 25-Pokémon classroom sample.</span>
              <button className="text-button" type="button" onClick={toggleSample}>Try live data</button>
            </div>
          )}

          <div className="catalogue-tools">
            <p role="status" className="range">
              {!result && 'Loading Pokémon…'}
              {result && query && (result.count ? '1 Pokémon found' : 'No Pokémon found')}
              {result && !query && 'Showing ' + first + '–' + last + ' of ' + result.count.toLocaleString('en') + ' Pokémon'}
            </p>
            {query && <button className="text-button" type="button" onClick={resetSearch}>Back to catalogue</button>}
            {!query && totalPages && <Pagination page={page} totalPages={totalPages} onChange={changePage} />}
          </div>

          {!result && (
            <div className="grid" aria-hidden="true">
              {Array.from({ length: query ? 1 : PAGE_SIZE }, (_, index) => <div className="skeleton" key={index} />)}
            </div>
          )}
          {result?.entries.length > 0 && (
            <ul className="grid" aria-label="Pokémon">
              {result.entries.map((pokemon, index) => <PokemonCard key={pokemon.id} pokemon={pokemon} eager={index < 4} />)}
            </ul>
          )}
          {result?.entries.length === 0 && (
            <p className="empty">Try an exact name such as “Pikachu” or a Pokédex number such as 25.</p>
          )}
        </section>
      </main>
      {detailId && (
        <main className="wrap detail-page" aria-label="Pokémon details" tabIndex={-1} ref={detailPage}>
          <PokemonDetail key={detailId} id={detailId} cached={selected} sample={sample} />
        </main>
      )}
      <footer className="footer wrap">
        <a href="https://pokeapi.co/v2">Data and artwork from PokéAPI</a>
        {!sample && !detailId && <button className="text-button" type="button" onClick={toggleSample}>Use classroom sample</button>}
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
