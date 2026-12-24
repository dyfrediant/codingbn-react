import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TEAM_SIZE } from './pokemon.js';

const TEAM_KEY = 'pokedex.team.v1';
const TeamContext = createContext(null);

function isPokemon(value) {
  return (
    value &&
    typeof value.id === 'number' &&
    typeof value.name === 'string' &&
    Array.isArray(value.types) &&
    Array.isArray(value.stats)
  );
}

function readTeam() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TEAM_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    const unique = parsed.filter(isPokemon).filter((pokemon, index, list) => list.findIndex((p) => p.id === pokemon.id) === index);
    return unique.slice(0, TEAM_SIZE);
  } catch {
    return [];
  }
}

function toStored(pokemon) {
  return {
    id: pokemon.id,
    name: pokemon.name,
    image: pokemon.image,
    types: pokemon.types,
    height: pokemon.height,
    weight: pokemon.weight,
    abilities: pokemon.abilities ?? [],
    stats: pokemon.stats,
    genus: pokemon.genus,
    description: pokemon.description,
    habitat: pokemon.habitat,
    eggGroups: pokemon.eggGroups,
    growthRate: pokemon.growthRate,
    captureRate: pokemon.captureRate,
    baseHappiness: pokemon.baseHappiness,
    evolution: pokemon.evolution,
    source: pokemon.source ?? 'live',
  };
}

export function PokedexProvider({ children }) {
  const [team, setTeam] = useState(readTeam);

  useEffect(() => {
    try {
      localStorage.setItem(TEAM_KEY, JSON.stringify(team));
    } catch {
      // Storage may be unavailable in private windows. The team still works for this tab.
    }
  }, [team]);

  useEffect(() => {
    function syncFromAnotherTab(event) {
      if (event.key === TEAM_KEY) setTeam(readTeam());
    }
    window.addEventListener('storage', syncFromAnotherTab);
    return () => window.removeEventListener('storage', syncFromAnotherTab);
  }, []);

  const addToTeam = useCallback((pokemon) => {
    setTeam((current) => {
      if (current.some((entry) => entry.id === pokemon.id) || current.length >= TEAM_SIZE) return current;
      return [...current, toStored(pokemon)];
    });
  }, []);

  const removeFromTeam = useCallback((id) => {
    setTeam((current) => current.filter((pokemon) => pokemon.id !== id));
  }, []);

  const toggleTeam = useCallback((pokemon) => {
    setTeam((current) => {
      if (current.some((entry) => entry.id === pokemon.id)) {
        return current.filter((entry) => entry.id !== pokemon.id);
      }
      if (current.length >= TEAM_SIZE) return current;
      return [...current, toStored(pokemon)];
    });
  }, []);

  const clearTeam = useCallback(() => setTeam([]), []);

  const value = useMemo(
    () => ({ team, addToTeam, removeFromTeam, toggleTeam, clearTeam }),
    [team, addToTeam, removeFromTeam, toggleTeam, clearTeam],
  );

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const context = useContext(TeamContext);
  if (!context) throw new Error('useTeam must be used inside a PokedexProvider');
  return context;
}
