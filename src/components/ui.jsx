import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Badge } from './arc/badge/badge';
import { formatId, formatName } from '../pokemon.js';
import { STAT_LABELS, TYPE_COLORS, defensiveProfile } from '../typeChart.js';

const MULTIPLIER_LABELS = { 0.25: '×¼', 0.5: '×½', 2: '×2', 4: '×4' };

export function PokeballMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="11.25" stroke="currentColor" strokeWidth="1.8" />
      <path d="M2.75 14h22.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="14" cy="14" r="3.6" fill="var(--background)" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function PokemonArtwork({ src, id, eager = false, className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return <span className={['artwork-placeholder', className].filter(Boolean).join(' ')} aria-hidden="true">{formatId(id)}</span>;
  }

  return (
    <img
      className={className}
      src={src}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : undefined}
      onError={() => setFailed(true)}
    />
  );
}

export function TypeBadge({ type, suffix, icon, outline = false, className = '' }) {
  return (
    <Badge
      color={TYPE_COLORS[type]}
      size="md"
      pill
      icon={icon}
      outline={outline}
      className={['type-badge', className].filter(Boolean).join(' ')}
    >
      {formatName(type) + (suffix ? ' ' + suffix : '')}
    </Badge>
  );
}

export function TypeList({ types }) {
  return (
    <div className="types-row" role="group" aria-label="Types">
      {types.map((type) => <TypeBadge key={type} type={type} />)}
    </div>
  );
}

export function StatBars({ stats, max = 180, total, totalLabel = 'Base stat total' }) {
  return (
    <>
      <dl className="stat-list">
        {stats.map(({ name, value }) => (
          <div className="stat-row" key={name}>
            <dt className="stat-label">{STAT_LABELS[name] ?? formatName(name)}</dt>
            <dd className="stat-track-cell">
              <span className="stat-track" aria-hidden="true">
                <span className="stat-fill" style={{ width: Math.min(100, Math.round((value / max) * 100)) + '%' }} />
              </span>
            </dd>
            <dd className="stat-value">{value}</dd>
          </div>
        ))}
      </dl>
      {typeof total === 'number' && (
        <div className="stat-total">
          <span>{totalLabel}</span>
          <strong>{total}</strong>
        </div>
      )}
    </>
  );
}

export function MatchupGroups({ types, compact = false }) {
  const profile = defensiveProfile(types);
  const groups = [
    { label: 'Weak to', tone: 'danger', entries: profile.weak },
    { label: 'Resistant to', tone: 'success', entries: profile.resist },
    { label: 'Immune to', tone: 'neutral', entries: profile.immune },
  ];

  return (
    <dl className={['matchup-groups', compact ? 'is-compact' : ''].filter(Boolean).join(' ')}>
      {groups.map(({ label, tone, entries }) => (
        <div className="matchup-group" key={label}>
          <dt>{label}</dt>
          <dd>
            {entries.length === 0 && <span className="muted-copy">None</span>}
            {entries.map(({ type, multiplier }) => (
              <Badge key={type} tone={tone} size="md" pill>
                {formatName(type) + ' ' + (MULTIPLIER_LABELS[multiplier] ?? '×' + multiplier)}
              </Badge>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function SelectField({ label, value, onChange, options, className = '' }) {
  const id = useId();
  return (
    <div className={['select-field', className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>{label}</label>
      <div className="select-wrap">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
      </div>
    </div>
  );
}

export function ButtonLink({ to, variant = 'primary', size = 'md', className = '', children, ...props }) {
  return (
    <Link to={to} className={['button-link', variant, size, className].filter(Boolean).join(' ')} {...props}>
      {children}
    </Link>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </header>
  );
}

export function MetricCard({ label, value, note }) {
  return (
    <div className="metric-card">
      <p className="metric-label">{label}</p>
      <p className="metric-value">{value}</p>
      {note && <p className="metric-note">{note}</p>}
    </div>
  );
}
