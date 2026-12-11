# Monorepo Structure and Architecture

SLAP is a monorepo with two packages under `packages/`: a React frontend and an Express backend. Almost every data request goes through the backend's REST API (`/api/...`), and the backend is the only part of the system that holds the Supabase secret key.

A few calls go from the browser straight to Supabase using the public publishable key:

* Sign up, session storage, and log out (Supabase Auth), in `services/authService.js`
* Loading the list of tags, in `services/tagService.js`
* Uploading quest photos and profile pictures to Supabase Storage (`quest-images` and `profile-images` buckets), in `services/photoService.js`. The backend then saves the photo record.

```
Browser (React + Vite)  ──HTTP /api/*──>  Express backend  ──>  Supabase (Postgres, Auth, Storage)
```

## Repository layout

```
Team-Odoconuts-App/
├── .github/workflows/ci.yml   CI: lint, build, and test both packages
├── docs/                      Architecture and design documentation (this folder)
├── packages/
│   ├── Frontend/              React client (Vite)
│   │   └── src/
│   │       ├── components/    UI, grouped by feature
│   │       ├── services/      API calls to the backend, auth context
│   │       └── utils/         Helpers (region lookup, Supabase client)
│   └── Backend/               Express REST API
│       ├── src/
│       │   ├── backend.js     App entry point, mounts all routers
│       │   ├── routes/        One router per resource
│       │   ├── middleware/    requireAuth (token check)
│       │   └── utils/         Business logic (validation, territories, deletion)
│       └── tests/             Unit and API system tests
├── SRD_Template.txt           Software Requirements Document
├── CONTRIBUTING.md
├── pull-request-template.md
└── package.json               Root tooling (Prettier, ESLint)
```

## Architecture modules and where they live

| Architecture module | Responsibility | Package and location |
| --- | --- | --- |
| Presentation (UI) | Pages and components the user sees | `packages/Frontend/src/components/` |
| Client services | Wraps every backend call; attaches the auth token | `packages/Frontend/src/services/` (`api.js` plus one service per feature) |
| Client auth state | Tracks the logged in user across the app | `packages/Frontend/src/services/authContext.jsx`, `authService.js` |
| API layer | REST endpoints under `/api` | `packages/Backend/src/routes/` |
| Access control | Rejects requests without a valid Supabase token (401) | `packages/Backend/src/middleware/requireAuth.js` |
| Business logic | Quest validation, territory lookup, quest deletion | `packages/Backend/src/utils/` |
| Data access | Supabase client using the secret key | `packages/Backend/src/supabase.js` |
| Persistence | Database, auth, and photo storage | Supabase (hosted, outside the repo) |

## Features mapped across the stack

| Feature | Frontend component(s) | Frontend service | Backend route |
| --- | --- | --- | --- |
| Sign up and log in | `userauth/SignUp.jsx`, `userauth/LogIn.jsx` | `authService.js` | `/api/auth` |
| Quest map | `homepage/QuestMap.jsx`, `homepage/RegionOverlay.jsx` | `questService.js`, `territoryService.js` | `/api/quests`, `/api/territories` |
| Create, edit, report quests | `quest/CreateQuest.jsx`, `quest/EditQuest.jsx`, `quest/QuestDetails.jsx` | `questService.js`, `questDraft.js` | `/api/quests` |
| Quest photos | `quest/QuestDetails.jsx` | `photoService.js` | `/api/quest-photos` |
| Tags and categories | `quest/CreateQuest.jsx`, `quest/EditQuest.jsx`, `tags/tagCatalog.js` | `tagService.js` | none (reads the `tags` table directly) |
| Explore and search | `explore/ExplorePanel.jsx` | `questService.js` | `/api/quests` |
| Favorites | `favorites/FavoritesPanel.jsx` | `favoriteService.js` | `/api/favorites` |
| Planned quests | `quest/QuestDetails.jsx`, `userprofile/UserProfile.jsx` | `plannedService.js` | `/api/planned` |
| Completing quests | `quest/QuestDetails.jsx` | `questCompleteService.js` | `/api/quest-complete` |
| Leaderboard | `leaderboard/Leaderboard.jsx` | `leaderboardService.js` | `/api/leaderboard` |
| Friends (fellow questers) | `friends/FriendsTab.jsx`, `friends/FellowQuesters.jsx` | `friendService.js` | `/api/friends`, `/api/users` |
| User profiles | `userprofile/UserProfile.jsx` | `api.js` | `/api/users` |
| Health check | none | none | `/api/health` |
