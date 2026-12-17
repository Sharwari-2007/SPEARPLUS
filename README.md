# SparePulse — Hyperlocal Industrial SOS & Mutual-Aid Network

SparePulse helps factories experiencing a production line breakdown locate critical spare parts (`Bearing`, `Sensor`, `Belt`, `Valve`) from nearby factories, local dealers, or repair workshops in under 30 minutes across the Nagpur industrial belt (**Hingna MIDC**, **MIHAN**, and **Butibori**).

## Tech Stack
- **Frontend:** React (Vite), Tailwind CSS, Lucide-React, Leaflet (`react-leaflet` + OpenStreetMap)
- **Backend:** Node.js + Express REST API
- **Database:** SQLite (`better-sqlite3`) with automatic `seed.js` initialization on startup

## Project Structure
- `/client` — Vite + React + Tailwind + Leaflet frontend
- `/server` — Express REST API, 4-Layer Smart Matching Engine, messy-data parser, SQLite DB & auto-seeder

## Running the App

Install dependencies (if not already installed):
```bash
npm install
npm --prefix server install
npm --prefix client install
```

Start both the Express API (`http://localhost:5000`) and Vite frontend (`http://localhost:5173`) together:
```bash
npm run dev
```

Or run them separately:
```bash
npm run server
npm run client
```

To re-seed the SQLite database from scratch:
```bash
node server/src/seed.js --force
```
