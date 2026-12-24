import sample from './classroom-pokemon.json';

const BASE = 'https://pokeapi.co/api/v2';
const API = BASE + '/pokemon';
export const PAGE_SIZE = 12;
export const TEAM_SIZE = 6;
export const QUIZ_ROUNDS = 8;
// PokéAPI lists alternate forms beside the National Pokédex. The field guide stays on the 1–1025 species.
export const NATIONAL_DEX_MAX = 1025;

export const formatId = (id) => '#' + String(id).padStart(3, '0');
export const formatName = (name) =>
  name.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
export const formatSlug = (value) =>
  value.replaceAll('-', ' ').replace(/^\w/, (letter) => letter.toUpperCase());

export const sampleArtwork = (id) => import.meta.env.BASE_URL + 'pokemon/' + id + '.webp';

export function normalizeQuery(value = '') {
  return value
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '-');
}

function withSampleArtwork(pokemon) {
  return { ...pokemon, image: sampleArtwork(pokemon.id), source: 'sample' };
}

function withSampleExtras(pokemon) {
  const entry = sample.find(({ id }) => id === pokemon.id);
  if (!entry) return pokemon;
  return {
    ...pokemon,
    genus: entry.genus,
    description: entry.description,
    habitat: entry.habitat,
    eggGroups: entry.eggGroups,
    growthRate: entry.growthRate,
    captureRate: entry.captureRate,
    baseHappiness: entry.baseHappiness,
    evolution: entry.evolution,
    image: sampleArtwork(pokemon.id),
    source: 'sample',
  };
}

export function getSamplePokemon(idOrName) {
  const needle = normalizeQuery(String(idOrName));
  const entry = sample.find(({ id, name }) => String(id) === needle || name === needle);
  return entry ? withSampleArtwork(entry) : null;
}

export function getSampleCatalogue() {
  return sample.map(withSampleArtwork);
}

function sortCatalogue(entries, sort) {
  const sorted = [...entries];
  if (sort === 'name') return sorted.sort((a, b) => a.name.localeCompare(b.name));
  return sorted.sort((a, b) => a.id - b.id);
}

function matchesQuery(entry, query) {
  if (!query) return true;
  return /^\d+$/.test(query) ? String(entry.id) === String(Number(query)) : entry.name.includes(query);
}

export function getSamplePage({ page = 1, query = '', type = 'all', sort = 'number' } = {}) {
  const normalized = normalizeQuery(query);
  const filtered = sample
    .map(withSampleArtwork)
    .filter((entry) => (type === 'all' || !type || entry.types.includes(type)) && matchesQuery(entry, normalized));
  const sorted = sortCatalogue(filtered, sort);
  const offset = (Math.max(1, page) - 1) * PAGE_SIZE;
  return { count: sorted.length, entries: sorted.slice(offset, offset + PAGE_SIZE) };
}

async function fetchJson(url, signal, allowMissing = false) {
  const response = await fetch(url, { signal });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error('PokéAPI returned ' + response.status);
  return response.json();
}

function toPokemon({ id, name, sprites, types, height, weight, abilities, stats }) {
  const liveImage = sprites.other?.['official-artwork']?.front_default || sprites.front_default || '';
  return {
    id,
    name,
    image: liveImage,
    types: types.map(({ type }) => type.name),
    height: height / 10,
    weight: weight / 10,
    abilities: abilities.map(({ ability, is_hidden }) => ({ name: ability.name, hidden: is_hidden })),
    stats: stats.map(({ stat, base_stat }) => ({ name: stat.name, value: base_stat })),
    source: 'live',
  };
}

export async function getPokemonDetail(idOrName, signal) {
  const raw = await fetchJson(API + '/' + encodeURIComponent(idOrName) + '/', signal, true);
  if (!raw) return null;
  return withSampleExtras(toPokemon(raw));
}

function cleanText(text) {
  return text.replace(/[\n\f\r]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function describeRequirement(details) {
  const detail = details?.[0];
  if (!detail) return null;
  if (detail.min_level) return 'Level ' + detail.min_level;
  if (detail.item) return formatName(detail.item.name);
  if (detail.min_happiness) return 'High friendship';
  if (detail.trigger?.name === 'trade') return 'Trade';
  return detail.trigger?.name ? formatName(detail.trigger.name) : 'Special';
}

function flattenEvolution(node, out = []) {
  const id = Number(node.species.url.match(/\/(\d+)\/?$/)?.[1]);
  out.push({ id, name: node.species.name, requirement: describeRequirement(node.evolution_details) });
  for (const next of node.evolves_to) flattenEvolution(next, out);
  return out;
}

export async function getPokemonSpecies(idOrName, signal) {
  const species = await fetchJson(BASE + '/pokemon-species/' + encodeURIComponent(idOrName) + '/', signal, true);
  if (!species) return null;

  let evolution = [];
  if (species.evolution_chain?.url) {
    try {
      const chain = await fetchJson(species.evolution_chain.url, signal, true);
      if (chain?.chain) evolution = flattenEvolution(chain.chain);
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }

  return {
    genus: species.genera?.find((entry) => entry.language.name === 'en')?.genus ?? 'Pokémon',
    description: cleanText(
      species.flavor_text_entries?.filter((entry) => entry.language.name === 'en').at(-1)?.flavor_text ?? '',
    ),
    habitat: species.habitat?.name ?? 'unknown',
    eggGroups: species.egg_groups?.map((group) => group.name) ?? [],
    growthRate: species.growth_rate?.name ?? 'medium',
    captureRate: species.capture_rate ?? null,
    baseHappiness: species.base_happiness ?? null,
    evolution,
  };
}

let indexPromise = null;

function idFromUrl(url) {
  return Number(url.match(/\/(\d+)\/?$/)?.[1]);
}

function getPokemonIndex() {
  if (!indexPromise) {
    indexPromise = fetchJson(API + '?limit=100000&offset=0')
      .then(({ results }) => results
        .map((entry) => ({ id: idFromUrl(entry.url), name: entry.name, url: entry.url }))
        .filter((entry) => entry.id <= NATIONAL_DEX_MAX && Number.isFinite(entry.id)))
      .catch((error) => {
        indexPromise = null;
        throw error;
      });
  }
  return indexPromise;
}

const typeIndexCache = new Map();

function getTypeIndex(type) {
  if (!typeIndexCache.has(type)) {
    const request = fetchJson(BASE + '/type/' + encodeURIComponent(type))
      .then(({ pokemon }) =>
        pokemon
          .map(({ pokemon: entry }) => ({
            id: idFromUrl(entry.url),
            name: entry.name,
            url: API + '/' + idFromUrl(entry.url) + '/',
          }))
          .filter((entry) => entry.id <= NATIONAL_DEX_MAX && Number.isFinite(entry.id)),
      )
      .catch((error) => {
        typeIndexCache.delete(type);
        throw error;
      });
    typeIndexCache.set(type, request);
  }
  return typeIndexCache.get(type);
}

async function getLiveCandidates({ query, type, sort }) {
  const normalized = normalizeQuery(query);
  const entries = type && type !== 'all' ? await getTypeIndex(type) : await getPokemonIndex();
  return sortCatalogue(entries.filter((entry) => matchesQuery(entry, normalized)), sort);
}

export async function getPokemonPage({ page = 1, query = '', type = 'all', sort = 'number', signal } = {}) {
  const candidates = await getLiveCandidates({ query, type, sort });
  const offset = (Math.max(1, page) - 1) * PAGE_SIZE;
  const pageEntries = candidates.slice(offset, offset + PAGE_SIZE);
  const details = await Promise.all(pageEntries.map((entry) => fetchJson(entry.url, signal)));
  return { count: candidates.length, entries: details.map((entry) => withSampleExtras(toPokemon(entry))) };
}
