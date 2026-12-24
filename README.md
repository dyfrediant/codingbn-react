# Pokédex Field Guide

A React classroom demo that goes beyond a list-and-detail Pokédex. Students browse a searchable field guide, inspect type matchups, compare base stats, build and analyse a team of six, and play a silhouette quiz. The interface is rebuilt on the [Arc](https://uiarc.dev) design system and works in light and dark themes.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints. `npm run build` creates a production bundle in `dist/`, and `npm run preview` serves that bundle locally.

No API key or account is needed. The field guide tries PokéAPI first and falls back to a bundled classroom sample when the network is unavailable.

## Routes

| Route | What it does |
| --- | --- |
| `#/` | Field guide with search, type filters, sorting, grid/list views and pagination |
| `#/pokemon/:id` | Detail view with stats, type matchups, evolution chain and training facts |
| `#/team` | Team builder with persistence, coverage analysis and shared weaknesses |
| `#/compare` | Side-by-side stat and type-matchup comparison |
| `#/quiz` | Eight-round "Who's that Pokémon?" quiz with streak, accuracy and best score |

## Features

- **Field guide.** Debounced search by name or number, all 18 type filters, name or number sorting, grid and list layouts, loading skeletons, empty states and pagination. Catalogue state lives in the URL so searches can be shared and the back button works.
- **Data sources.** Live data comes from PokéAPI (National Pokédex 1–1025). If a request fails or times out, the app switches to the 25-Pokémon classroom sample and explains the change. The sample can also be selected manually and includes species notes and evolution chains.
- **Pokémon detail.** Artwork, flavor text, height, weight, abilities, habitat, base-stat bars with a total, defensive type matchups with 4× and ¼× multipliers, evolution requirements and training facts. Direct links work for Pokémon outside the 25-entry sample too.
- **Team builder.** Six slots stored in `localStorage` under `pokedex.team.v1`. The analysis recalculates from derived state: average base stats, super-effective coverage across 18 defending types, and shared weaknesses that hit two or more members. Adding from the field guide and from the picker share the same team state.
- **Compare.** Choose any two sample or team Pokémon. Bars mirror each other, higher stats use the accent, and type profiles sit side by side. The pair is kept in the URL.
- **Quiz.** Eight random silhouettes, four choices, keyboard support with `1`–`4` and `Enter`, score, streak, results summary and a best score stored in `localStorage`.
- **Appearance.** Light and dark themes follow the Arc tokens. The choice persists, respects the operating-system preference on first visit, and uses a view transition when available. Reduced-motion preferences are respected throughout.
- **Accessibility.** Semantic landmarks and headings, labelled controls, visible keyboard focus, live status messages, descriptive link names, disabled states and no horizontal overflow at phone widths.

## React concepts in the project

| Idea | Where to look |
| --- | --- |
| Components, props and composition | `src/components/ui.jsx`, `src/pages/` |
| `useState` and controlled inputs | `src/pages/FieldGuidePage.jsx`, `src/pages/QuizPage.jsx` |
| `useEffect`, cleanup and request cancellation | `src/hooks.js`, `src/pages/PokemonDetailPage.jsx` |
| Custom hooks | `useDebouncedValue`, `useTheme`, `useCatalogue`, `usePageTitle` in `src/hooks.js` |
| Context and persistent state | `src/state.jsx` (`PokedexProvider`, `useTeam`) |
| Routing and URL state | `src/App.jsx`, `useSearchParams` in the field guide and compare pages |
| Derived state and pure helpers | `src/typeChart.js` (matchups, coverage, weak points, averages) |
| Async data and fallbacks | `src/pokemon.js` |
| Local storage | theme, team and quiz best score |
| Accessibility and motion | Arc components, skip link, focus handling, reduced-motion rules |

## Project structure

```text
src/
  App.jsx               App shell, navigation and routes
  main.jsx              Entry point, providers and global imports
  hooks.js              Debounce, page title, theme and catalogue loading
  pokemon.js            PokéAPI client, classroom fallback and formatting
  state.jsx             Team context backed by localStorage
  typeChart.js          Type chart, matchup helpers and team analysis
  style.css             Page styles built on Arc design tokens
  classroom-pokemon.json  25 offline Pokémon with species notes and evolutions
  components/
    ui.jsx              Shared artwork, badges, stat bars and small UI pieces
    arc/                Arc components installed from https://uiarc.dev
  pages/
    FieldGuidePage.jsx
    PokemonDetailPage.jsx
    TeamBuilderPage.jsx
    ComparePage.jsx
    QuizPage.jsx
public/pokemon/         Local artwork for the 25 classroom Pokémon
```

## Classroom notes

- The fallback is deliberately visible, not silent. Ask students to trace the path from a failed fetch to `onFallback`, `sampleMode`, and the notice rendered by `FieldGuidePage`.
- `typeChart.js` contains no React. Use it to practise pure functions and derived state before connecting the team analysis UI.
- The quiz builds a fresh random set from the sample. Ask students to make rounds configurable or add a hard mode with similar-looking choices.
- Team, theme and quiz best score are stored in the browser for simplicity. A production version would move team persistence behind an account API.

## Credits

- Pokémon data and official artwork from [PokéAPI](https://pokeapi.co). Pokémon is a trademark of Nintendo, Creatures and GAME FREAK.
- Interface components and design tokens from [Arc by uiarc.dev](https://uiarc.dev), installed as free open-source registry items.
- Geist and Inter variable fonts via Fontsource, icons via Lucide and Hugeicons.
