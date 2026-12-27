# AccessWay – Web app

React 18 + Vite 7 + Tailwind CSS 3 + React Router 7. See the [root README](../README.md) for Windows setup, demo credentials and the feature list.

```powershell
npm install
npm run dev       # http://localhost:5173
npm run build     # production build -> dist/
npm run preview   # http://localhost:4173
npm test          # node --test (pathfinder, demo store, contrast)
```

## Structure
```
src/
  pages/        12 route pages + NotFound
  components/   layout (AppShell, guards), map (CampusMap), common (UI kit, FacilityCard, badges)
  context/      AppDataContext (single source of truth), AccessibilityContext, ToastContext
  services/     dataService (Demo Mode over localStorage), firebase (dormant)
  utils/        pathfinder, domain, demoStore (shared logic, identical in mobile/), voice
  data/         campusData.js  (fictional AccessWay University, unchanged)
  styles/       tokens.css  (CSS-variable design tokens incl. high-contrast theme)
tests/          unit tests (node:test) + optional e2e/browser_smoke.py
```

## Theming
All Tailwind colors resolve to CSS variables in `src/styles/tokens.css`. `html[data-contrast='high']` swaps the whole palette, so high contrast covers every component. Always use the `brand-*` / `status-*` classes, never raw hex.
