# TrustBridge Frontend

React + Vite (JavaScript) client for TrustBridge, the escrow-based payment platform.

> `../backend/` is owned by another team member and is **read-only** for frontend work.
> All frontend changes stay inside `frontend/`.

## Stack

| Concern | Library |
|---|---|
| UI | React 19 |
| Build / dev server | Vite 8 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) |
| Routing | React Router 8 |
| HTTP | Axios |
| 3D | Three.js, React Three Fiber, Drei |
| Animation | Framer Motion |
| Linting | Oxlint |

## Getting started

Requires Node.js 22.22 or newer.

```bash
cd frontend
npm install
cp .env.example .env.local   # optional, for local overrides
npm run dev                  # http://localhost:5173
```

| Script | Purpose |
|---|---|
| `npm run dev` | Start the dev server on port 5173 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |

## Backend connection

The backend runs on `http://localhost:3000` and serves its API under `/api/v1`.
In development, the Vite dev server forwards every `/api/*` request to the backend
(see `server.proxy` in `vite.config.js`), so frontend code calls relative paths such as `/api/v1/auth/login`.

- The backend only accepts browser origins listed in its `CORS_ALLOWED_ORIGINS`; its example includes `http://localhost:5173`.
  The dev server therefore uses `strictPort` and fails rather than moving to another port.
- Every `VITE_*` variable is embedded in the public bundle. Never put secrets in them.

## Folder structure

```
src/
├── app/                # application shell
│   ├── providers/      # global providers (router, contexts)
│   ├── router/         # route definitions and route guards
│   └── layouts/        # public, auth and dashboard layouts
├── assets/
│   ├── models/         # glTF/GLB models (e.g. the Digital Bridge)
│   └── textures/       # textures and environment maps
├── components/         # shared, domain-agnostic UI
│   ├── ui/             # buttons, inputs, dialogs, badges ...
│   └── motion/         # shared Framer Motion variants and transitions
├── config/             # environment access
├── styles/             # design tokens (theme.css), global styles (globals.css), JS token mirror (tokens.js)
├── lib/                # infrastructure without business logic
│   ├── api/            # Axios instance, interceptors, error mapping
│   └── auth/           # token storage (the only module that touches tokens)
├── three/              # shared 3D infrastructure: canvas setup, lighting, loaders, performance fallbacks
├── features/           # one folder per business area
│   ├── landing/        # main landing page with the 3D Digital Bridge (components/, pages/, scene/)
│   ├── feature-pages/  # six independently designed feature landing pages
│   │   ├── escrow-protection/       # each module: pages/, components/, scene/
│   │   ├── digital-wallet/
│   │   ├── secure-payments/
│   │   ├── dispute-resolution/
│   │   ├── transaction-tracking/
│   │   └── identity-verification/
│   ├── auth/           # login, registration, MFA challenge, MFA enrollment, step-up
│   ├── buyer/          # buyer experience and dashboard
│   ├── seller/         # seller experience and dashboard
│   └── escrow/         # transaction and escrow workflows shared by buyer and seller
├── hooks/              # shared React hooks
├── constants/          # status maps, route paths, roles
└── utils/              # small shared helpers
```

`.gitkeep` files only keep empty folders in Git; delete each one once its folder has real files.

### Conventions

- Each feature keeps its own `api/`, `components/`, `hooks/` and `pages/` as needed and exposes a public `index.js`.
  Features do not import each other's internals.
- Each feature landing page has its own visual experience, built from the shared design system
  (`components/`, `three/`) rather than restyling it. Add an `assets/` folder inside a feature module only when it
  needs its own models, textures or images; shared assets stay in `src/assets/`.
- Shared folders (`components/`, `lib/`, `three/`, `hooks/`, `utils/`, `constants/`) never import from `features/`.
- Use the `@/` alias for imports from `src/`, e.g. `import { api } from '@/lib/api/client'`.
- Buyer and seller are per-transaction roles in the backend, not account types: one account can be the buyer in one
  transaction and the seller in another.
- Money is handled as integer minor units plus a currency code, never floating-point numbers.

## Routes

Defined in `src/app/router/router.jsx`; path constants live in `src/constants/routes.js` and `src/constants/features.js`.

| Path | Status |
|---|---|
| `/` | Homepage (`features/landing`) |
| `/features/escrow`, `/features/wallet`, `/features/payments`, `/features/disputes`, `/features/tracking`, `/features/verification` | Planned: render a "Coming soon" page until each feature module is built |
| `/login`, `/register` | Planned: authentication phase |
| `/legal/terms`, `/legal/privacy` | Planned: documents not yet published |
| anything else | 404 page |

Public pages share `app/layouts/PublicLayout.jsx` (skip link, header, footer, scroll restoration). Homepage sections are
linked as `/#features`, `/#how-it-works`, `/#buyers`, `/#sellers` and `/#security`; focus moves to the section after
navigation.

### Homepage 3D hero

The Digital Bridge (`features/landing/scene/`) loads lazily after the page renders; the static
`BridgeIllustration` shows first and remains when WebGL is unavailable or software-rendered, Save-Data is on, the
scene chunk fails, or the WebGL context is lost. Under `prefers-reduced-motion` the scene renders one still frame.

## Design system

Brand: navy `#101B32`, teal `#2DD4BF`, off-white `#F8FAFC`, Inter (bundled locally via
`@fontsource-variable/inter`), Lucide icons.

- **Tokens** are Tailwind v4 theme variables in `src/styles/theme.css`. Use the semantic roles
  (`bg-canvas`, `bg-surface`, `text-fg`, `text-fg-muted`, `bg-primary text-on-primary`, `text-danger-fg` ...)
  rather than raw palette steps, so components adapt to their theme.
- **Themes**: light by default. Add `data-theme="dark"` to any element (e.g. the navy hero) and every component
  inside switches to the dark roles; add `bg-canvas` if the section should paint its own background.
- **Type scale**: `text-display`, `text-h1` ... `text-h4`, `text-body-lg`, `text-body`, `text-body-sm`,
  `text-caption`, `text-overline`. Each sets size, line height, tracking and weight.
- **Layout**: `page-container` (centered column with responsive gutter), `py-section`, `px-gutter`, `max-w-page`.
- **Components**: `import { Button, Input, Card, Badge, Alert, Dialog } from '@/components/ui'`.
- **Motion**: `import { Reveal, RevealGroup, RevealItem, transitions, hoverLift } from '@/components/motion'`.
  `<MotionProvider>` (mounted in `AppProviders`) honours `prefers-reduced-motion`.
- **3D**: config and hooks from `@/three` (palette, lighting, camera, quality tiers, `useSceneSettings`);
  `SceneCanvas` from `@/three/SceneCanvas`. Load scenes lazily: Three.js, R3F and drei add about 1 MB of minified JavaScript.
- **JS values** for code that cannot use classes (Three.js, matchMedia): `src/styles/tokens.js`. Keep it in sync
  with `theme.css`.
- `cn()` (`@/utils/cn`) joins class names but does not resolve Tailwind conflicts; to override a component default
  from `className`, use the important modifier, e.g. `px-8!`.
