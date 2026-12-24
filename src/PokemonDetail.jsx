import React, { useEffect, useState } from 'react';
import { formatId, formatName, getPokemonDetail, getSamplePokemon } from './pokemon.js';

export function Artwork({ src, id, eager = false }) {
  const [failed, setFailed] = useState(false);
  return failed || !src
    ? <span className="artwork-placeholder" aria-hidden="true">{formatId(id)}</span>
    : <img src={src} alt="" loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} />;
}

export function PokemonTypes({ types }) {
  return (
    <div className="types" role="group" aria-label="Types">
      {types.map((type) => <span key={type} data-type={type}>{type}</span>)}
    </div>
  );
}

function PokemonProfile({ pokemon }) {
  return (
    <article className="profile" data-type={pokemon.types[0]}>
      <div className="profile-art">
        <Artwork key={pokemon.image} src={pokemon.image} id={pokemon.id} eager />
      </div>
      <div className="profile-info">
        <header>
          <div className="profile-title">
            <h1>{formatName(pokemon.name)}</h1>
            <span className="profile-number">{formatId(pokemon.id)}</span>
          </div>
          <PokemonTypes types={pokemon.types} />
        </header>

        <dl className="profile-facts">
          <div><dt>Height</dt><dd>{pokemon.height} m</dd></div>
          <div><dt>Weight</dt><dd>{pokemon.weight} kg</dd></div>
          <div className="profile-abilities">
            <dt>Abilities</dt>
            {pokemon.abilities.map(({ name, hidden }) => (
              <dd key={name}>{formatName(name)}{hidden && <small> (hidden)</small>}</dd>
            ))}
            {!pokemon.abilities.length && <dd>None listed</dd>}
          </div>
        </dl>

        <section className="profile-stats" aria-label="Base stats">
          <h2>Base stats</h2>
          <dl>
            {pokemon.stats.map(({ name, value }) => (
              <div className="stat" key={name}>
                <dt>{name === 'hp' ? 'HP' : formatName(name)}</dt>
                <dd>
                  {value}
                  <span className="stat-track" aria-hidden="true">
                    <span style={{ width: Math.min(value / 255 * 100, 100) + '%' }} />
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </article>
  );
}

export default function PokemonDetail({ id, cached, sample }) {
  const immediate = cached ?? (sample ? getSamplePokemon(id) : null);
  const [request, setRequest] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const pokemon = immediate ?? request?.pokemon;
  const title = pokemon ? formatName(pokemon.name) : 'Pokémon details';

  useEffect(() => {
    document.title = title + ' | Pokédex';
    return () => { document.title = 'Pokédex | Brunei Class Demo'; };
  }, [title]);

  useEffect(() => {
    if (immediate) return;
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 6500);

    getPokemonDetail(id, controller.signal)
      .then((data) => {
        if (active) setRequest({ pokemon: data, missing: !data });
      })
      .catch(() => {
        const offline = getSamplePokemon(id);
        if (active) setRequest(offline ? { pokemon: offline, offline: true } : { failed: true });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [id, immediate, sample, attempt]);

  function retry() {
    setRequest(null);
    setAttempt(attempt + 1);
  }

  return (
    <>
      <div className="detail-toolbar">
        <a className="detail-back" href="#"><span aria-hidden="true">←</span> Back to catalogue</a>
        {((sample && immediate) || request?.offline) && <p className="detail-notice">Classroom sample</p>}
      </div>
      {pokemon ? <PokemonProfile pokemon={pokemon} /> : (
        <section className="detail-state">
          <h1>Pokémon details</h1>
          {request?.missing ? <p>We couldn’t find that Pokémon.</p>
            : request?.failed ? (
              <>
                <p>PokéAPI is unavailable. Check your connection and try again.</p>
                <button type="button" className="text-button" onClick={retry}>Try again</button>
              </>
            ) : <p role="status">Loading Pokémon…</p>}
        </section>
      )}
    </>
  );
}
