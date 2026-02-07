# SBB Route Explorer

A modern web app for exploring Swiss public transport connections. Search for train and bus routes between stations, view connection details with intermediate stops, and visualize routes on an interactive map of Switzerland.

## Features

- **Station Autocomplete** — Debounced search with keyboard navigation
- **Connection Search** — Find routes between any two Swiss public transport stations
- **Connection Details** — Full breakdown of legs, transfers, platforms, and intermediate stops
- **Route Map** — Interactive Leaflet/OpenStreetMap map showing the route with markers
- **Responsive Design** — Works on desktop and mobile devices
- **Accessible** — Keyboard navigable, ARIA attributes, proper labels

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** — Fast development and build tool
- **TanStack Query** — Data fetching, caching, and retry logic
- **Leaflet** / **react-leaflet** — Interactive maps
- **SASS Modules** — Scoped component styling
- **date-fns** — Date/time formatting

## API

This app uses the **[Swiss Transport API](https://transport.opendata.ch)** — a free, open, and publicly accessible API for Swiss public transport data (built on SBB/ZVV/BLS data).

- **No API key required** — the API is fully public with CORS enabled
- Endpoints used:
  - `GET /v1/locations?query=...&type=station` — Station search
  - `GET /v1/connections?from=...&to=...&date=...&time=...` — Connection search

The `.env` file includes a placeholder `VITE_SBB_API_KEY` for potential future integration with the [SBB Developer Portal](https://developer.sbb.ch), but it is not required for the app to function.

## Setup & Running Locally

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd sbb-route-explorer

# Install dependencies
npm install

# (Optional) Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
src/
├── api/                    # API client functions
│   └── transportApi.ts
├── components/             # Shared UI components
│   ├── Header/
│   └── Layout/
├── features/               # Feature modules
│   ├── search/             # Station autocomplete + search form
│   ├── results/            # Connection list + cards
│   ├── details/            # Connection details + leg timeline
│   └── map/                # Leaflet route map
├── hooks/                  # Custom React hooks
│   ├── useStationSearch.ts
│   └── useConnections.ts
├── styles/                 # Global SASS variables, mixins, reset
├── types/                  # TypeScript interfaces for API data
├── utils/                  # Formatting and coordinate helpers
├── App.tsx                 # Main app component
└── main.tsx                # Entry point with QueryClientProvider
```

## Known Limitations

- **No detailed route geometry** — The transport.opendata.ch API does not provide polyline geometry for routes. The map draws straight-line segments between station coordinates (origin → transfers → destination). This gives a useful visual approximation but does not follow actual rail tracks.
- **Rate limiting** — The API is rate-limited by timetable.search.ch. Heavy usage may result in temporary throttling.
- **Coordinate availability** — Some minor stops may not have coordinates in the API response; these are skipped on the map.
- **Real-time data** — The API includes prognosis/delay information when available, but real-time accuracy depends on the upstream data source.

## License

MIT
