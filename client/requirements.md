## Packages
leaflet | Maps visualization core library
react-leaflet | React bindings for Leaflet maps
@types/leaflet | TypeScript definitions for Leaflet
lucide-react | Beautiful icons

## Notes
- Tailwind Config - extend fontFamily:
fontFamily: {
  display: ["var(--font-display)"],
  body: ["var(--font-body)"],
}
- Application uses Leaflet for map rendering, requires Leaflet CSS to be imported.
- Simulated driver movement uses setInterval in the Driver dashboard to post coordinates to the backend.
- Using Replit Auth or local auth depending on backend implementation; hooks are wired to `/api/auth/*` per routes manifest.
