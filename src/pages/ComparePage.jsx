import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, ArrowUpRight, Check, Info, Plus } from 'lucide-react';
import { Badge } from '../components/arc/badge/badge';
import { Button } from '../components/arc/button/button';
import {
  ButtonLink,
  MatchupGroups,
  PageHeader,
  PokemonArtwork,
  SelectField,
  TypeList,
} from '../components/ui.jsx';
import { usePageTitle } from '../hooks.js';
import {
  formatId,
  formatName,
  getSampleCatalogue,
  TEAM_SIZE,
} from '../pokemon.js';
import { STAT_KEYS, STAT_LABELS, statValue, totalStats } from '../typeChart.js';
import { useTeam } from '../state.jsx';

const SAMPLE = getSampleCatalogue();

function CompareCard({ pokemon, side }) {
  const { team, toggleTeam } = useTeam();
  const inTeam = team.some((entry) => entry.id === pokemon.id);
  const full = team.length >= TEAM_SIZE;
  const name = formatName(pokemon.name);

  return (
    <article className="compare-card">
      <div className="compare-media">
        <span className="card-number">{formatId(pokemon.id)}</span>
        <PokemonArtwork src={pokemon.image} id={pokemon.id} eager />
      </div>
      <div className="compare-card-body">
        <div className="compare-card-heading">
          <h2>
            <Link className="card-link" to={'/pokemon/' + pokemon.id} state={{ pokemon }}>{name}</Link>
          </h2>
          <Badge size="sm" pill>BST {totalStats(pokemon)}</Badge>
        </div>
        <TypeList types={pokemon.types} />
        <div className="compare-card-actions">
          <Button
            type="button"
            size="md"
            variant={inTeam ? 'secondary' : 'primary'}
            disabled={full && !inTeam}
            aria-pressed={inTeam}
            onClick={() => toggleTeam(pokemon)}
          >
            {inTeam ? <Check size={16} /> : <Plus size={16} />}
            {inTeam ? 'In your team' : full ? 'Team is full' : 'Add to team'}
          </Button>
          <ButtonLink
            to={'/pokemon/' + pokemon.id}
            state={{ pokemon }}
            variant="secondary"
          >
            Details <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
      <span className="sr-only">{side === 'left' ? 'Left side of the comparison' : 'Right side of the comparison'}</span>
    </article>
  );
}

function CompareRow({ label, leftValue, rightValue, max, leftName, rightName }) {
  const relation = leftValue === rightValue ? 'tie' : leftValue > rightValue ? 'left' : 'right';
  const leftWidth = Math.min(100, Math.round((leftValue / max) * 100)) + '%';
  const rightWidth = Math.min(100, Math.round((rightValue / max) * 100)) + '%';

  return (
    <div className="compare-row">
      <span className="sr-only">
        {label}: {leftName} {leftValue}, {rightName} {rightValue}
      </span>
      <div className="compare-side left" aria-hidden="true">
        <span className="compare-track">
          <span
            className={'compare-fill ' + (relation === 'left' ? 'is-higher' : relation === 'right' ? 'is-lower' : 'is-tie')}
            style={{ width: leftWidth }}
          />
        </span>
        <span className={'compare-value ' + (relation === 'left' ? 'is-higher' : relation === 'right' ? 'is-lower' : 'is-tie')}>
          {leftValue}
        </span>
      </div>
      <span className="compare-label" aria-hidden="true">{label}</span>
      <div className="compare-side right" aria-hidden="true">
        <span className={'compare-value ' + (relation === 'right' ? 'is-higher' : relation === 'left' ? 'is-lower' : 'is-tie')}>
          {rightValue}
        </span>
        <span className="compare-track">
          <span
            className={'compare-fill ' + (relation === 'right' ? 'is-higher' : relation === 'left' ? 'is-lower' : 'is-tie')}
            style={{ width: rightWidth }}
          />
        </span>
      </div>
    </div>
  );
}

export default function ComparePage() {
  usePageTitle('Compare Pokémon');

  const { team } = useTeam();
  const [searchParams, setSearchParams] = useSearchParams();

  const options = useMemo(() => {
    const byId = new Map(SAMPLE.map((pokemon) => [pokemon.id, pokemon]));
    for (const pokemon of team) if (!byId.has(pokemon.id)) byId.set(pokemon.id, pokemon);
    return [...byId.values()].sort((a, b) => a.id - b.id);
  }, [team]);

  const requestedLeft = Number(searchParams.get('left'));
  const requestedRight = Number(searchParams.get('right'));

  let left = options.find((pokemon) => pokemon.id === requestedLeft)
    ?? options.find((pokemon) => pokemon.id === 25)
    ?? options[0];
  let right = options.find((pokemon) => pokemon.id === requestedRight)
    ?? options.find((pokemon) => pokemon.id === 6)
    ?? options[1]
    ?? options[0];

  if (right.id === left.id) {
    right = options.find((pokemon) => pokemon.id !== left.id) ?? left;
  }

  const leftName = formatName(left.name);
  const rightName = formatName(right.name);
  const leftTotal = totalStats(left);
  const rightTotal = totalStats(right);
  const maxStat = Math.max(
    180,
    ...left.stats.map((stat) => stat.value),
    ...right.stats.map((stat) => stat.value),
  );

  const leftOptions = options.map((pokemon) => ({
    value: String(pokemon.id),
    label: formatId(pokemon.id) + ' ' + formatName(pokemon.name),
    disabled: pokemon.id === right.id,
  }));
  const rightOptions = options.map((pokemon) => ({
    value: String(pokemon.id),
    label: formatId(pokemon.id) + ' ' + formatName(pokemon.name),
    disabled: pokemon.id === left.id,
  }));

  function setSide(key, value) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('left', String(left.id));
      next.set('right', String(right.id));
      next.set(key, value);
      return next;
    }, { replace: true });
  }

  function swapSides() {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('left', String(right.id));
      next.set('right', String(left.id));
      return next;
    }, { replace: true });
  }

  const totalDifference = Math.abs(leftTotal - rightTotal);
  const totalWinner = leftTotal === rightTotal ? null : leftTotal > rightTotal ? leftName : rightName;
  const summary = totalWinner
    ? totalWinner + ' has the higher base stat total by ' + totalDifference + ' points (' +
      Math.max(leftTotal, rightTotal) + ' to ' + Math.min(leftTotal, rightTotal) + ').'
    : leftName + ' and ' + rightName + ' share the same base stat total (' + leftTotal + ').';

  return (
    <div className="container">
      <PageHeader
        title="Compare Pokémon"
        description="Put two Pokémon side by side. See which wins each base stat, then check how their typings answer common attacks."
        actions={(
          <Button type="button" variant="secondary" onClick={swapSides}>
            <ArrowLeftRight size={16} />
            Swap sides
          </Button>
        )}
      />

      <div className="selector-panel">
        <SelectField
          label="Left Pokémon"
          value={String(left.id)}
          onChange={(value) => setSide('left', value)}
          options={leftOptions}
        />
        <SelectField
          label="Right Pokémon"
          value={String(right.id)}
          onChange={(value) => setSide('right', value)}
          options={rightOptions}
        />
      </div>

      <div className="compare-grid">
        <CompareCard pokemon={left} side="left" />
        <CompareCard pokemon={right} side="right" />
      </div>

      <section className="panel compare-stats-panel" aria-labelledby="compare-stats-title">
        <div className="detail-section-heading">
          <h2 id="compare-stats-title">Base stats</h2>
          <span className="detail-section-note">The higher value is highlighted</span>
        </div>

        {STAT_KEYS.map((key) => (
          <CompareRow
            key={key}
            label={STAT_LABELS[key]}
            leftValue={statValue(left, key)}
            rightValue={statValue(right, key)}
            max={maxStat}
            leftName={leftName}
            rightName={rightName}
          />
        ))}

        <div className="compare-total">
          <span className="sr-only">
            Total: {leftName} {leftTotal}, {rightName} {rightTotal}.
          </span>
          <strong className={leftTotal >= rightTotal ? 'is-higher' : 'is-lower'} aria-hidden="true">{leftTotal}</strong>
          <span className="compare-total-label" aria-hidden="true">Total</span>
          <strong className={rightTotal >= leftTotal ? 'is-higher' : 'is-lower'} aria-hidden="true">{rightTotal}</strong>
        </div>
      </section>

      <div className="compare-summary">
        <Info size={18} strokeWidth={1.75} aria-hidden="true" />
        <p>{summary}</p>
      </div>

      <div className="compare-type-grid">
        <section className="panel" aria-labelledby="left-matchups-title">
          <h2 className="compare-panel-title" id="left-matchups-title">{leftName}&apos;s matchups</h2>
          <MatchupGroups types={left.types} compact />
        </section>
        <section className="panel" aria-labelledby="right-matchups-title">
          <h2 className="compare-panel-title" id="right-matchups-title">{rightName}&apos;s matchups</h2>
          <MatchupGroups types={right.types} compact />
        </section>
      </div>
    </div>
  );
}
