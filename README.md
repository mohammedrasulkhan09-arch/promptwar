# RESQ-SWARM India Edition (Node.js)

A JavaScript-only hackathon prototype. No Python or Flask required.

## Requirements
- Node.js 18 or newer
- Internet connection for map tiles and live provider APIs

## Run on Windows / VS Code
1. Extract the ZIP.
2. Open the extracted `RESQ_SWARM_NODE` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

```powershell
node -v
npm install
npm start
```

5. Open http://localhost:3000

## Features
- Nationwide overview map with sample incidents across multiple Indian states.
- State filter (states represented by current incident records).
- Add incidents with state, district, coordinates and affected population.
- Simulated fleet and supply inventory.
- Five-role agent workflow for weather, supply, fleet, route and relief coordination.
- Relief order lifecycle with human approval.
- GDACS live event-feed endpoint and Open-Meteo weather endpoint.

## API endpoints
- `GET /api/dashboard`
- `POST /api/incidents`
- `POST /api/inventory`
- `POST /api/coordinate/:id`
- `POST /api/orders/:id/status`
- `GET /api/live/gdacs`
- `GET /api/live/weather?lat=17.385&lon=78.4867`
- `GET /api/health`

## Important scope notes
- The map starts with simulated incidents in a sample of Indian states, not every district in India. Users can add incidents anywhere using coordinates.
- GDACS is a live external disaster-event feed when reachable. It is not a complete official India incident registry.
- Open-Meteo weather is available through the weather endpoint; it is not yet used as an automated dispatch decision.
- The vehicle positions, inventory and sample incidents are simulated. No real GPS, official NDMA/SACHET ingestion, verified road closure data, SMS dispatch or emergency-service integration is included.
- Routing and safe dispatch must be verified before any real-world use. This is a hackathon simulation, not an operational emergency service.
- Orders require human approval. Never rely on this demo for real emergency response.
