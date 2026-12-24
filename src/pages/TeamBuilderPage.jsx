import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Plus, SearchX, Trash2, X } from 'lucide-react';
import { Badge } from '../components/arc/badge/badge';
import { Button } from '../components/arc/button/button';
import { EmptyState } from '../components/arc/empty-state/empty-state';
import { Input } from '../components/arc/input/input';
import {
  MetricCard,
  PageHeader,
  PokemonArtwork,
  StatBars,
  TypeBadge,
  TypeList,
} from '../components/ui.jsx';
import { usePageTitle } from '../hooks.js';
import {
  formatId,
  formatName,
  getSampleCatalogue,
  normalizeQuery,
  TEAM_SIZE,
} from '../pokemon.js';
import {
  TYPE_COLORS,
  TYPES,
  averageStats,
  coverageFor,
  sharedWeaknesses,
  totalStats,
} from '../typeChart.js';
import { useTeam } from '../state.jsx';

const SAMPLE = getSampleCatalogue();

export default function TeamBuilderPage() {
  usePageTitle('Team builder');

  const { team, addToTeam, removeFromTeam, clearTeam } = useTeam();
  const [confirming, setConfirming] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const searchRef = useRef(null);

  const average = useMemo(() => averageStats(team), [team]);
  const coverage = useMemo(() => coverageFor(team), [team]);
  const weaknesses = useMemo(() => sharedWeaknesses(team), [team]);

  const averageTotal = team.length
    ? Math.round(team.reduce((sum, pokemon) => sum + totalStats(pokemon), 0) / team.length)
    : null;

  const filteredSample = useMemo(() => {
    const query = normalizeQuery(pickerQuery);
    if (!query) return SAMPLE;
    return SAMPLE.filter((pokemon) =>
      /^\d+$/.test(query)
        ? String(pokemon.id) === String(Number(query))
        : pokemon.name.includes(query),
    );
  }, [pickerQuery]);

  function focusPicker() {
    const target = document.getElementById('add-pokemon');
    target?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
    searchRef.current?.focus({ preventScroll: true });
  }

  function handleClear() {
    clearTeam();
    setConfirming(false);
  }

  const countLabel = team.length === 1 ? '1 of 6 slots filled' : team.length + ' of 6 slots filled';

  return (
    <div className="container">
      <PageHeader
        title="Team builder"
        description="Choose up to six Pokémon. The analysis updates as you add or remove members, and your team is saved in this browser."
        actions={(
          <>
            <Badge tone={team.length ? 'success' : 'neutral'} dot>
              {team.length ? 'Saved locally' : 'Empty team'}
            </Badge>
            {confirming ? (
              <div className="confirm-inline" role="group" aria-label="Confirm clearing the team">
                <span>Remove all {team.length}?</span>
                <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
                <Button type="button" size="sm" variant="danger" onClick={handleClear}>
                  <Trash2 size={15} />
                  Clear team
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                disabled={!team.length}
                onClick={() => setConfirming(true)}
              >
                <Trash2 size={16} />
                Clear team
              </Button>
            )}
          </>
        )}
      />

      <div className="metric-grid" aria-label="Team summary">
        <MetricCard
          label="Team members"
          value={team.length + ' / ' + TEAM_SIZE}
          note={team.length === TEAM_SIZE ? 'Your team is complete.' : countLabel}
        />
        <MetricCard
          label="Average base stats"
          value={averageTotal ?? '—'}
          note={averageTotal ? 'Average total per team member.' : 'Add a Pokémon to start.'}
        />
        <MetricCard
          label="Super-effective coverage"
          value={coverage.covered.length + ' / ' + TYPES.length}
          note="Defending types hit by your team's own types."
        />
        <MetricCard
          label="Shared weaknesses"
          value={weaknesses.length}
          note={weaknesses.length ? 'Types that hit two or more members.' : 'No shared weak points yet.'}
        />
      </div>

      <section aria-labelledby="team-title">
        <div className="section-heading">
          <div>
            <h2 id="team-title">Your team</h2>
            <p>Six slots for a balanced team. Empty slots jump to the picker below.</p>
          </div>
        </div>

        <div className="team-grid">
          {Array.from({ length: TEAM_SIZE }, (_, index) => {
            const pokemon = team[index];
            if (!pokemon) {
              return (
                <button
                  type="button"
                  className="team-slot-empty"
                  key={'empty-' + index}
                  onClick={focusPicker}
                  aria-label={'Add Pokémon to slot ' + (index + 1)}
                >
                  <span className="empty-plus" aria-hidden="true"><Plus size={18} strokeWidth={1.75} /></span>
                  <span>Add Pokémon</span>
                </button>
              );
            }

            const name = formatName(pokemon.name);
            return (
              <article className="team-slot" key={pokemon.id}>
                <div className="team-slot-media">
                  <Link
                    className="team-slot-art"
                    to={'/pokemon/' + pokemon.id}
                    state={{ pokemon }}
                    aria-label={'View ' + name + ' details, ' + formatId(pokemon.id)}
                  >
                    <span className="card-number">{formatId(pokemon.id)}</span>
                    <PokemonArtwork src={pokemon.image} id={pokemon.id} eager={index < 3} />
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    iconOnly
                    variant="secondary"
                    className="slot-remove"
                    aria-label={'Remove ' + name + ' from team'}
                    title="Remove from team"
                    onClick={() => removeFromTeam(pokemon.id)}
                  >
                    <X size={16} />
                  </Button>
                </div>
                <div className="team-slot-body">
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
            );
          })}
        </div>
      </section>

      <section className="team-analysis" aria-label="Team analysis">
        <div className="panel analysis-card">
          <div className="analysis-head">
            <div>
              <h2>Super-effective coverage</h2>
              <p>Defending types your team&apos;s own types hit for extra damage.</p>
            </div>
            <Badge tone={coverage.gaps.length ? 'info' : 'success'} size="sm" pill>
              {coverage.covered.length} of {TYPES.length} covered
            </Badge>
          </div>
          <ul className="coverage-grid">
            {TYPES.map((type) => {
              const covered = coverage.covered.includes(type);
              return (
                <li key={type}>
                  <Badge
                    color={TYPE_COLORS[type]}
                    size="sm"
                    pill
                    outline={!covered}
                    icon={covered ? <Check size={12} strokeWidth={2} /> : undefined}
                    className="coverage-badge"
                    data-covered={covered}
                    title={covered ? 'Covered' : 'Not covered'}
                  >
                    {formatName(type)}
                  </Badge>
                  <span className="sr-only">{covered ? ' covered' : ' not covered'}</span>
                </li>
              );
            })}
          </ul>
          <p className="analysis-footnote">
            {coverage.gaps.length
              ? 'Not covered yet: ' + coverage.gaps.map(formatName).join(', ') + '.'
              : 'Every defending type is covered by at least one own-type attack.'}
          </p>
        </div>

        <div className="analysis-column">
          <div className="panel analysis-card">
            <div className="analysis-head">
              <div>
                <h2>Shared weaknesses</h2>
                <p>Attacking types that hit two or more team members for extra damage.</p>
              </div>
            </div>
            {weaknesses.length > 0 ? (
              <ul className="weakness-list">
                {weaknesses.map(({ type, count }) => (
                  <li className="weakness-row" key={type}>
                    <TypeBadge type={type} />
                    <span className="weakness-track" aria-hidden="true">
                      <span style={{ width: (count / team.length) * 100 + '%' }} />
                    </span>
                    <span className="weakness-count">{count} of {team.length}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="analysis-empty">
                {team.length < 2
                  ? 'Add at least two Pokémon to check for shared weaknesses.'
                  : 'No type hits two or more of your Pokémon for extra damage.'}
              </p>
            )}
          </div>

          <div className="panel analysis-card">
            <div className="analysis-head">
              <div>
                <h2>Average stats</h2>
                <p>Mean base stats across your current team.</p>
              </div>
            </div>
            {average ? (
              <StatBars stats={average} max={180} />
            ) : (
              <p className="analysis-empty">Add a Pokémon to see your team&apos;s average stats.</p>
            )}
          </div>
        </div>
      </section>

      <section className="picker-section" id="add-pokemon" aria-labelledby="picker-title">
        <div className="section-heading">
          <div>
            <h2 id="picker-title">Add a Pokémon</h2>
            <p>Pick from the 25 classroom Pokémon. For the full Pokédex, add entries from the field guide.</p>
          </div>
          <Badge size="sm" pill>{filteredSample.length} shown</Badge>
        </div>

        <div className="panel picker-panel">
          <div className="picker-toolbar">
            <div className="picker-search">
              <Input
                ref={searchRef}
                label="Find a Pokémon"
                type="search"
                placeholder="Name or number"
                value={pickerQuery}
                onChange={(event) => setPickerQuery(event.target.value)}
              />
            </div>
            <p className="picker-hint">
              {team.length === TEAM_SIZE
                ? 'Your team is full. Remove a member to add another.'
                : 'Your team is saved automatically in this browser.'}
            </p>
          </div>

          {filteredSample.length > 0 ? (
            <ul className="picker-grid">
              {filteredSample.map((pokemon) => {
                const inTeam = team.some((entry) => entry.id === pokemon.id);
                const full = team.length >= TEAM_SIZE;
                const name = formatName(pokemon.name);
                return (
                  <li className="picker-row" key={pokemon.id}>
                    <span className="picker-thumb">
                      <PokemonArtwork src={pokemon.image} id={pokemon.id} />
                    </span>
                    <div className="picker-info">
                      <span className="picker-name">{name}</span>
                      <span className="picker-meta">
                        {formatId(pokemon.id)} · {pokemon.types.map(formatName).join(' / ')}
                      </span>
                    </div>
                    {inTeam ? (
                      <Badge tone="success" size="sm" pill icon={<Check size={12} strokeWidth={2} />}>In team</Badge>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={full}
                        aria-label={'Add ' + name + ' to team'}
                        onClick={() => addToTeam(pokemon)}
                      >
                        <Plus size={14} />
                        Add
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              className="empty-wrap picker-empty"
              label="No Pokémon match your search"
              icon={<SearchX size={22} strokeWidth={1.75} />}
              title="No Pokémon match"
              description="Try a different name or Pokédex number from the classroom sample."
              action={<Button type="button" variant="secondary" onClick={() => setPickerQuery('')}>Clear search</Button>}
            />
          )}
        </div>
      </section>
    </div>
  );
}
