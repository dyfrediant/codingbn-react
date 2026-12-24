import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, Plus, RotateCcw, WifiOff } from 'lucide-react';
import { Badge } from '../components/arc/badge/badge';
import { Button } from '../components/arc/button/button';
import { EmptyState } from '../components/arc/empty-state/empty-state';
import { ButtonLink, MatchupGroups, PokemonArtwork, StatBars, TypeList } from '../components/ui.jsx';
import { usePageTitle } from '../hooks.js';
import {
  formatId,
  formatName,
  formatSlug,
  getPokemonDetail,
  getPokemonSpecies,
  getSamplePokemon,
  TEAM_SIZE,
} from '../pokemon.js';
import { totalStats } from '../typeChart.js';
import { useTeam } from '../state.jsx';

function EvolutionChain({ chain, currentId }) {
  return (
    <ol className="evo-chain">
      {chain.map((node, index) => (
        <li className="evo-item" key={node.id}>
          {index > 0 && (
            <span className="evo-requirement">
              <span>{node.requirement ?? 'Evolves'}</span>
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
            </span>
          )}
          <Link
            className="evo-node"
            to={'/pokemon/' + node.id}
            aria-current={node.id === currentId ? 'true' : undefined}
          >
            <span>{formatId(node.id)}</span>
            {formatName(node.name)}
          </Link>
        </li>
      ))}
    </ol>
  );
}

function DetailSkeleton() {
  return (
    <div className="detail-layout" role="status" aria-label="Loading Pokémon details">
      <div className="profile-art-skeleton">
        <span className="skeleton-box skeleton-detail-art" />
      </div>
      <div className="detail-content">
        <span className="skeleton-line skeleton-h1" />
        <span className="skeleton-line skeleton-w60" />
        <span className="skeleton-line skeleton-w40" />
        <div className="skeleton-panel">
          <span className="skeleton-line skeleton-w40" />
          <span className="skeleton-line" />
          <span className="skeleton-line" />
          <span className="skeleton-line" />
        </div>
        <div className="skeleton-panel">
          <span className="skeleton-line skeleton-w40" />
          <span className="skeleton-line" />
          <span className="skeleton-line" />
        </div>
      </div>
    </div>
  );
}

export default function PokemonDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { team, toggleTeam } = useTeam();
  const statePokemon = location.state?.pokemon;
  const stateId = statePokemon?.id;

  const [pokemon, setPokemon] = useState(() => {
    if (statePokemon && String(statePokemon.id) === String(id)) return statePokemon;
    return getSamplePokemon(id);
  });
  const [status, setStatus] = useState(() => (pokemon ? 'ready' : 'loading'));
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  usePageTitle(pokemon ? formatName(pokemon.name) : 'Pokémon details');

  useEffect(() => {
    const cached = stateId !== undefined ? location.state?.pokemon : null;
    const immediate =
      cached && String(cached.id) === String(id) ? cached : getSamplePokemon(id);

    if (immediate) {
      setPokemon(immediate);
      setError(null);
      setStatus('ready');
      return undefined;
    }

    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    setPokemon(null);
    setError(null);
    setStatus('loading');

    getPokemonDetail(id, controller.signal)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setError('missing');
          setStatus('error');
          return;
        }
        setPokemon(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setError('offline');
        setStatus('error');
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [id, attempt, stateId, location.state]);

  const missingDescription = status === 'ready' && pokemon && !pokemon.description;

  // Live Pokémon arrive from the Pokémon endpoint. Species notes fill in the field-guide extras.
  useEffect(() => {
    if (!missingDescription) return undefined;
    let active = true;
    const controller = new AbortController();

    getPokemonSpecies(pokemon.id, controller.signal)
      .then((extra) => {
        if (active && extra) setPokemon((current) => ({ ...current, ...extra }));
      })
      .catch(() => {
        // The profile still works without species notes and evolution data.
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [missingDescription, pokemon?.id]);

  const name = pokemon ? formatName(pokemon.name) : 'Pokémon';
  const inTeam = pokemon ? team.some((entry) => entry.id === pokemon.id) : false;
  const teamFull = team.length >= TEAM_SIZE;

  const trainingEntries = pokemon
    ? [
        { label: 'Habitat', value: pokemon.habitat ? formatSlug(pokemon.habitat) : null },
        { label: 'Egg groups', value: pokemon.eggGroups?.length ? pokemon.eggGroups.map(formatSlug).join(', ') : null },
        { label: 'Growth rate', value: pokemon.growthRate ? formatSlug(pokemon.growthRate) : null },
        { label: 'Capture rate', value: pokemon.captureRate != null ? String(pokemon.captureRate) : null },
        { label: 'Base happiness', value: pokemon.baseHappiness != null ? String(pokemon.baseHappiness) : null },
      ].filter((entry) => entry.value != null)
    : [];
  const hasEvolution = Boolean(pokemon?.evolution && pokemon.evolution.length > 1);

  return (
    <div className="container">
      <div className="detail-toolbar">
        <Link className="back-link" to="/">
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          Field guide
        </Link>
        {status === 'ready' && pokemon && (
          <div className="detail-actions">
            <Button
              type="button"
              variant={inTeam ? 'secondary' : 'primary'}
              disabled={teamFull && !inTeam}
              aria-pressed={inTeam}
              onClick={() => toggleTeam(pokemon)}
            >
              {inTeam ? <Check size={16} /> : <Plus size={16} />}
              {inTeam ? 'In your team' : teamFull ? 'Team is full' : 'Add to team'}
            </Button>
            <ButtonLink to={'/compare?left=' + pokemon.id} variant="secondary">
              <ArrowLeftRight size={16} strokeWidth={1.75} aria-hidden="true" />
              Compare
            </ButtonLink>
          </div>
        )}
      </div>

      {status === 'loading' && <DetailSkeleton />}

      {status === 'error' && (
        <EmptyState
          className="empty-wrap detail-error"
          label="Pokémon details unavailable"
          icon={error === 'offline'
            ? <WifiOff size={22} strokeWidth={1.75} />
            : <ArrowLeft size={22} strokeWidth={1.75} />}
          title={error === 'missing' ? 'Pokémon not found' : 'Could not load this Pokémon'}
          description={error === 'missing'
            ? 'We could not find that entry. Check the name or Pokédex number and try again.'
            : 'PokéAPI did not respond. Check your connection, then try again.'}
          action={(
            <div className="empty-actions">
              {error === 'offline' && (
                <Button type="button" variant="primary" onClick={() => setAttempt((value) => value + 1)}>
                  <RotateCcw size={16} />
                  Try again
                </Button>
              )}
              <ButtonLink to="/" variant="secondary">Back to field guide</ButtonLink>
            </div>
          )}
        />
      )}

      {status === 'ready' && pokemon && (
        <article className="detail-layout">
          <div className="detail-art-col">
            <div className="profile-art-card">
              <div className="profile-art-inner">
                <span className="profile-art-number">{formatId(pokemon.id)}</span>
                <PokemonArtwork src={pokemon.image} id={pokemon.id} eager />
              </div>
              <div className="profile-art-meta">
                <TypeList types={pokemon.types} />
                {pokemon.source === 'sample' && <span className="source-hint">Classroom sample</span>}
              </div>
            </div>
          </div>

          <div className="detail-content">
            <header className="detail-intro">
              <div className="detail-heading-row">
                <h1>{name}</h1>
                {pokemon.genus && <Badge size="md" pill>{pokemon.genus}</Badge>}
              </div>
              {pokemon.description ? (
                <p className="detail-desc">{pokemon.description}</p>
              ) : (
                <p className="detail-desc muted-copy">
                  Field notes for this Pokémon are not available right now.
                </p>
              )}
            </header>

            <dl className="fact-panel">
              <div>
                <dt>Height</dt>
                <dd>{pokemon.height} m</dd>
              </div>
              <div>
                <dt>Weight</dt>
                <dd>{pokemon.weight} kg</dd>
              </div>
              <div className="fact-wide">
                <dt>Abilities</dt>
                <dd>
                  {pokemon.abilities?.length
                    ? pokemon.abilities.map(({ name: ability, hidden }, index) => (
                        <span key={ability}>
                          {index > 0 && ', '}
                          {formatName(ability)}
                          {hidden && <small> (hidden)</small>}
                        </span>
                      ))
                    : 'None listed'}
                </dd>
              </div>
              <div>
                <dt>Habitat</dt>
                <dd>{pokemon.habitat ? formatSlug(pokemon.habitat) : 'Unknown'}</dd>
              </div>
            </dl>

            <section className="detail-section" aria-labelledby="stats-title">
              <div className="detail-section-heading">
                <h2 id="stats-title">Base stats</h2>
                <span className="detail-section-note">Bars are capped at 180</span>
              </div>
              <div className="panel">
                <StatBars stats={pokemon.stats} max={180} total={totalStats(pokemon)} />
              </div>
            </section>

            <section className="detail-section" aria-labelledby="matchups-title">
              <div className="detail-section-heading">
                <h2 id="matchups-title">Type matchups</h2>
                <span className="detail-section-note">
                  Damage taken as {pokemon.types.map(formatName).join(' / ')}
                </span>
              </div>
              <div className="panel">
                <MatchupGroups types={pokemon.types} />
              </div>
            </section>

            {(hasEvolution || trainingEntries.length > 0) && (
              <div className="detail-secondary-grid">
                {hasEvolution && (
                  <section className="detail-section" aria-labelledby="evolution-title">
                    <h2 id="evolution-title">Evolution</h2>
                    <div className="panel">
                      <EvolutionChain chain={pokemon.evolution} currentId={pokemon.id} />
                    </div>
                  </section>
                )}
                {trainingEntries.length > 0 && (
                  <section className="detail-section" aria-labelledby="training-title">
                    <h2 id="training-title">Training</h2>
                    <div className="panel">
                      <dl className="training-list">
                        {trainingEntries.map((entry) => (
                          <div key={entry.label}>
                            <dt>{entry.label}</dt>
                            <dd>{entry.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
