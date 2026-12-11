# SLAP: San Luis Adventure Project

**Team Odoconuts** · CSC 3100 Software Engineering · Cal Poly, Fall 2026

Live app: https://slap-frontend-alpha.vercel.app/

## About the project

SLAP is a social web app that turns San Luis Obispo into a map of sidequests. Users post small adventures around town (a hike, a hidden mural, a taco spot worth the trip), pin them to an interactive map, and other users browse, favorite, plan, and complete them. Quests are grouped into preset territories around SLO, completions earn time toward a community leaderboard, and users can find friends ("fellow questers") to see what they have been up to. Signed in users can create, edit, and report quests, and a quest that collects three reports is removed automatically. The goal is to give students and residents a fun, low effort reason to get out and explore the city.

## Team

| Name | Role |
| --- | --- |
| Julissa Bastidas | Project Manager |
| Rene Gutierrez-Rodriguez | Scrum Master |
| Hailey Ngo | Lead Developer |
| Rebecca Gee | Tester |

## Project links

| What | Where |
| --- | --- |
| Deployed app | https://slap-frontend-alpha.vercel.app/ |
| UI prototype (Figma) | [TE3 UI Storyboards and UML Class Diagram](https://www.figma.com/design/rh0dOiUEwH0b8OYNvCaVwS/TE3--UML-Class-Diagram-and-UI-Storyboards?node-id=0-1) (last updated: 10/06/2026) |
| Architecture and design docs | [`docs/`](docs/) |
| Software Requirements Document | [`SRD_Template.txt`](SRD_Template.txt) |
| Sprint board | [GitHub Project](PROJECT_BOARD_LINK_HERE) |
| Contributing guidelines | [`CONTRIBUTING.md`](CONTRIBUTING.md) |

## Documentation

All architecture documentation lives in the [`docs/`](docs/) folder:

* [Monorepo structure and architecture](docs/architecture.md): how the repo is laid out and how each architecture module maps to a package.
* [UML class diagram](docs/class-diagram.md): the class diagram, its last updated date, and links to the diagram source files.

## Tech stack

* **Frontend:** React 19, Vite, React Router, MapLibre GL (via react-map-gl), Lucide React (icons)
* **Backend:** Node.js, Express 5
* **Database and auth:** Supabase (Postgres, Supabase Auth, Storage)
* **Testing:** Vitest, React Testing Library, Supertest
* **CI:** GitHub Actions (lint, build, and test on every push and pull request)
* **Hosting:** Vercel

## Development setup

These steps take a brand new machine to a running local copy of SLAP. Follow them in order.

### 1. Install the prerequisites

* **Git**
* **Node.js 22** (the same version CI uses). Vite 8 needs Node 20.19 or newer, so older versions will fail. Check with `node -v`. If you need to switch versions, [nvm](https://github.com/nvm-sh/nvm) makes it easy: `nvm install 22 && nvm use 22`.
* **npm** (comes with Node). Check with `npm -v`.
* A code editor. VS Code with the ESLint and Prettier extensions is recommended.

### 2. Clone the repository

```bash
git clone https://github.com/ReneGR123/Team-Odoconuts-App.git
cd Team-Odoconuts-App
```

### 3. Install dependencies

The repo has three `package.json` files: one at the root (formatting and lint tools) and one in each package. Install all three:

```bash
npm install
cd packages/Backend && npm install
cd ../Frontend && npm install
cd ../..
```

### 4. Create the environment files

API keys are **never** committed to the repo. Both `.env` files are already in `.gitignore`. Ask a Team Odoconuts member for the values.

**`packages/Backend/.env`**

```
SUPABASE_URL=your_supabase_project_url
SUPABASE_SECRET_KEY=your_supabase_secret_key
```

**`packages/Frontend/.env`**

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
# Optional. Leave unset for local development.
# VITE_API_URL=https://your-deployed-backend-url
```

Notes:

* The secret key only goes in the backend. Never put it in the frontend `.env`, because anything prefixed with `VITE_` is shipped to the browser.
* In local development, leave `VITE_API_URL` unset. Vite proxies every `/api` request to the backend at `http://localhost:8000` (see `packages/Frontend/vite.config.js`).

### 5. Run the app

You need two terminals.

**Terminal 1, backend** (runs on http://localhost:8000):

```bash
cd packages/Backend
npm start
```

You should see `Example app listening at http://localhost:8000`. Check it with http://localhost:8000/api/health.

**Terminal 2, frontend** (runs on http://localhost:5173):

```bash
cd packages/Frontend
npm run dev
```

Open http://localhost:5173 in your browser. To try the signed in features, click Sign Up to create a new account, then log in.

### 6. Run the tests

```bash
# Backend: unit tests (quest validation, territories) and API system tests
cd packages/Backend
npm test

# Frontend: component tests
cd packages/Frontend
npm test -- --run
```

The backend system tests talk to Supabase, so they need a working `packages/Backend/.env`.

### 7. Lint and format before you push

```bash
# From packages/Backend or packages/Frontend
npm run lint

# From the repo root, formats the whole project with Prettier
npm run format
```

CI (`.github/workflows/ci.yml`) runs install, lint, build, and tests for both packages on every push and pull request, so run these locally first to avoid a red build.

### 8. Contributing workflow

1. Pick an issue from the sprint board and assign it to yourself.
2. Create a branch off `main` (for example `feature-territory`).
3. Commit your work, then open a pull request using [`pull-request-template.md`](pull-request-template.md).
4. Get a code review from a teammate and make sure CI passes before merging.
5. Move the issue to **Done** and log the estimated and actual hours.

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for our coding guidelines.

## Troubleshooting

* **Frontend loads but shows no quests:** the backend is not running, or `packages/Backend/.env` is missing or wrong. Check the backend terminal for errors.
* **`supabaseUrl is required`:** a `.env` file is missing or is in the wrong folder. Each package needs its own.
* **Vite fails to start or complains about the Node version:** upgrade to Node 22.
* **Port 8000 or 5173 already in use:** stop the other process using it, or close old terminals running the app.
