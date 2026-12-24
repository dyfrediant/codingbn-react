import sample from './classroom-pokemon.json';

const API = 'https://pokeapi.co/api/v2/pokemon';
export const PAGE_SIZE = 12;
export const formatId = (id) => '#' + String(id).padStart(3, '0');
export const formatName = (name) => name.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export function sampleArtwork(id) {
  return import.meta.env.BASE_URL + 'pokemon/' + id + '.webp';
}

function withSampleArtwork(pokemon) {
  return { ...pokemon, image: sampleArtwork(pokemon.id) };
}

export function getSamplePokemon(idOrName) {
  const entry = sample.find(({ id, name }) => String(id) === idOrName || name === idOrName);
  return entry ? withSampleArtwork(entry) : null;
}

export function getSample(page, query) {
  if (query) return searchResult(getSamplePokemon(query));
  const offset = (page - 1) * PAGE_SIZE;
  const entries = sample.slice(offset, offset + PAGE_SIZE).map(withSampleArtwork);
  return { count: sample.length, entries };
}

async function fetchJson(url, signal, allowMissing = false) {
  const response = await fetch(url, { signal });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error('PokéAPI returned ' + response.status);
  return response.json();
}

function toPokemon({ id, name, sprites, types, height, weight, abilities, stats }) {
  const liveImage = sprites.other?.['official-artwork']?.front_default || sprites.front_default;
  return {
    id,
    name,
    image: id <= sample.length ? sampleArtwork(id) : liveImage,
    types: types.map(({ type }) => type.name),
    height: height / 10,
    weight: weight / 10,
    abilities: abilities.map(({ ability, is_hidden }) => ({ name: ability.name, hidden: is_hidden })),
    stats: stats.map(({ stat, base_stat }) => ({ name: stat.name, value: base_stat })),
  };
}

export async function getPokemonDetail(idOrName, signal) {
  const pokemon = await fetchJson(API + '/' + encodeURIComponent(idOrName) + '/', signal, true);
  return pokemon ? toPokemon(pokemon) : null;
}

function searchResult(pokemon) {
  return pokemon ? { count: 1, entries: [pokemon] } : { count: 0, entries: [] };
}

export async function getPokemon(page, query, signal) {
  if (query) return searchResult(await getPokemonDetail(query, signal));

  // The list endpoint supplies the total and the detail URLs for this page.
  const offset = (page - 1) * PAGE_SIZE;
  const { count, results } = await fetchJson(API + '/?limit=' + PAGE_SIZE + '&offset=' + offset, signal);
  const details = await Promise.all(results.map(({ url }) => fetchJson(url, signal)));
  return { count, entries: details.map(toPokemon) };
}
