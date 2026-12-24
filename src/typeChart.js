export const TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
];

export const TYPE_COLORS = {
  normal: undefined,
  fire: 'amber',
  water: 'sky',
  electric: 'amber',
  grass: 'teal',
  ice: 'sky',
  fighting: 'amber',
  poison: 'violet',
  ground: 'amber',
  flying: 'sky',
  psychic: 'rose',
  bug: 'teal',
  rock: 'amber',
  ghost: 'violet',
  dragon: 'rose',
  dark: 'violet',
  steel: undefined,
  fairy: 'rose',
};

// Attacking type -> defending type -> damage multiplier. Anything omitted is 1x.
const CHART = {
  normal: { rock: 0.5, ghost: 0, steel: 0.5 },
  fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground: { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying: { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic: { fighting: 2, poison: 2, psychic: 0.5, ghost: 0.5, dark: 0, steel: 0.5 },
  bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
  dragon: { dragon: 2, steel: 0.5, fairy: 0 },
  dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
  fairy: { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

export function typeEffectiveness(attackingType, defendingType) {
  return CHART[attackingType]?.[defendingType] ?? 1;
}

/** How a Pokémon's own type or type pair answers every attacking type. */
export function defensiveProfile(types) {
  const weak = [];
  const resist = [];
  const immune = [];

  for (const attackingType of TYPES) {
    const multiplier = types.reduce(
      (product, defendingType) => product * typeEffectiveness(attackingType, defendingType),
      1,
    );
    const entry = { type: attackingType, multiplier };
    if (multiplier === 0) immune.push(entry);
    else if (multiplier > 1) weak.push(entry);
    else if (multiplier < 1) resist.push(entry);
  }

  const rank = { 4: 0, 2: 1, 0.25: 2, 0.5: 3 };
  weak.sort((a, b) => rank[a.multiplier] - rank[b.multiplier]);
  resist.sort((a, b) => rank[a.multiplier] - rank[b.multiplier]);

  return { weak, resist, immune };
}

/**
 * STAB coverage for a team: a defending type is covered when at least one team
 * member's own type hits it for extra damage.
 */
export function coverageFor(team) {
  const ownTypes = new Set(team.flatMap((pokemon) => pokemon.types));
  const covered = [];
  const gaps = [];

  for (const defendingType of TYPES) {
    const best = Math.max(...[...ownTypes].map((attackingType) => typeEffectiveness(attackingType, defendingType)), 1);
    (best > 1 ? covered : gaps).push(defendingType);
  }

  return { covered, gaps, ownTypes: [...ownTypes] };
}

/** Attacking types that hit two or more team members for extra damage. */
export function sharedWeaknesses(team) {
  const counts = new Map(TYPES.map((type) => [type, 0]));

  for (const pokemon of team) {
    for (const { type } of defensiveProfile(pokemon.types).weak) {
      counts.set(type, counts.get(type) + 1);
    }
  }

  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || TYPES.indexOf(a.type) - TYPES.indexOf(b.type));
}

export const STAT_LABELS = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed',
};

export const STAT_KEYS = Object.keys(STAT_LABELS);

export function totalStats(pokemon) {
  return pokemon.stats.reduce((sum, stat) => sum + stat.value, 0);
}

export function statValue(pokemon, statName) {
  return pokemon.stats.find((stat) => stat.name === statName)?.value ?? 0;
}

export function averageStats(team) {
  if (!team.length) return null;
  return STAT_KEYS.map((name) => ({
    name,
    value: Math.round(team.reduce((sum, pokemon) => sum + statValue(pokemon, name), 0) / team.length),
  }));
}
