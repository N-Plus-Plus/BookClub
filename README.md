# BookClub

A mobile-first private film journal for a four-person weekly club. Repository: [N-Plus-Plus/BookClub](https://github.com/N-Plus-Plus/BookClub).

## Current state

- **Implemented in source:** the film journal and workflows described below, with independent local development.
- **Local port migration (22 October 2026, WRK):** UI 10260, Worker 10263, refresh 10264, inspector 10265 and preview 10269 replace the retired 10080–10089 block on all three devices. Lint/typecheck, 57 focused tests, static production checks and build passed. A real browser opened `http://127.0.0.1:10260`, rendered the local landing screen and reached the local API and refresh proxy with no console errors, using disposable data. Existing owner-member sign-in, provider/OAuth and old-origin browser-state acceptance remain separate. Production deployment/settings and existing local D1 stores were unchanged.
- **Last-confirmed live deployment:** 1 December 2026 (Australia/Sydney), application release `d6201a2`. The frontend at https://bookclub.nissen.nexus is version `6898e768-c5e5-4a42-8b30-09c156ad0890` and the API is version `99a81d8a-95b6-4736-8d4d-f5285b775900`. This release required no migration. API health, access and CORS passed, along with exact published assets, all avatars and mobile Google sign-in rendering. The published Next Classics cards passed the 164/165-minute colour boundary check with an intercepted synthetic catalogue.
- **Accepted by user:** established product decisions are preserved in the specialist authorities. No new journey/device acceptance was established in this pass.
- **Not yet verified:** completed Google sign-in, History filtering against the signed-in production catalogue, authenticated production Builder retirement and owner-device acceptance. Production smoke made no club-record mutations.

Source, Git publication, live release and human acceptance are distinct. Update this summary from evidence already collected when materially changed.

The canonical frontend after publication is [BookClub](https://bookclub.nissen.nexus), served by the static-only `bookclub-frontend` Cloudflare Worker, with a separate API Worker. Historical club data has been imported; local demo fixtures are fictional. This repository contains the current application and independent local development environment. Local schema and hosted schema must be checked separately before release.

Home shows the explicit current turn. History records ordered films, actual hosts, cycles and date precision, with editing, audit and recoverable deletion. Builder saves private sets visible only to their owner. Save set returns to All sets. Use set confirms publishing the saved lineup to History. When a member saves or edits an event, every private set they own that is fully represented in its lineup retires from the active list. Search-film inspection preserves the mounted private draft and search; Add to set returns to it and clears the accepted search. Classics calculates Watch Order from six stored rating dimensions (IMDb, RT audience, RT critic, Letterboxd, Metacritic and TMDB) and Seen answers. Available ratings are normalised to /100; missing dimensions use their arithmetic mean during ranking only. At least one real rating is required. Six effective squared scores are summed, then the explicit-No novelty multiplier and deterministic tie-break are applied. Add Classic searches saved films and TMDB, lets members verify and replace a selection, and adds eligible films to the same Classics/Seen lifecycle. Existing Classics and already-watched films cannot be added through this modal. Seen collects Yes/No/Unknown answers. All Time Metrics compares active History appearances, hosts, tastes, reception and cached availability across four tabs: Top 5 (13 reports), Tastes (9), Breakdowns (17) and Records (20). Report order and definitions are in [DATA](docs/DATA.md).

Admins can open Admin through Account. Populate missing data fills unchecked gaps and skips successful unavailable checks; Refresh all data deliberately revisits eligible records. Each offers a combined run plus individual scores, metadata/artwork, enrichment, collections, awards and collection-roster actions. Aggregate actions require confirmation. Planning shows progress and makes no provider requests. Resume planning recovers an interrupted preparation; Resume remaining recovers execution using the same server job and original start time. Stop preserves saved work. No maintenance runs automatically.

Admins manually curate **AI predicted** film lists for the four participants using the common lookup, remove entries with one click and export a participant’s complete active History as a CSV-formatted `.txt` file. Bringing a film into History prunes it from every prediction list. Account **Show AI / Hide AI** controls the optional Home poster presentation; it starts hidden and persists per member across devices. AI menu controls, the Home presentation and the Admin card are temporarily hidden; the implementation remains available for re-enabling. This feature does not call an AI service or automatically collect provider data. Explicit Admin maintenance also covers predicted films.

## Requirements and setup

Use Node >=22.12 (Node 24 recommended), Corepack and pinned pnpm 10.32.1. Node 24 is required for production-snapshot refresh; see [architecture](docs/ARCHITECTURE.md) for test/runtime details. No Cloudflare account, Google login or provider credentials are required for ordinary local demo development.

```sh
corepack pnpm install
corepack pnpm dev
```

Open **http://localhost:10260/#/home**. The API is **http://localhost:10263/api/v1**. Both localhost and 127.0.0.1 are accepted local frontend origins. The same allocation applies on LPT, WRK and RIG: UI 10260, Worker/API 10263, refresh coordinator 10264, inspector 10265 and preview 10269. The former 10080–10089 block is retired because browsers block 10080. Startup applies local migrations, seeds once and starts both servers; it preserves saved work. The local landing screen offers **Log in as Troy**, using the existing second member record and its stored avatar/role. A missing avatar enters the normal avatar chooser; production retains Google sign-in. Ctrl+C stops them. Do not run competing API processes over the same local database.

## Common commands

| Purpose | Command |
| --- | --- |
| Development | `corepack pnpm dev` |
| UI / API separately | `corepack pnpm dev:ui` / `corepack pnpm dev:api` (prepare with `db:setup` first) |
| Build | `corepack pnpm build` |
| Production build preview | `corepack pnpm preview` at 127.0.0.1:10269/ (stop development first) |
| Targeted tests | `corepack pnpm exec vitest run tests/ranking.test.ts` |
| Full tests / types | `corepack pnpm test` / `corepack pnpm typecheck` |
| Correctness lint | `corepack pnpm lint` |
| Static production preflight | `corepack pnpm prod:check` |
| Explicit production-to-local snapshot | `corepack pnpm db:refresh-from-prod` (operator credentials, Node 24, stopped local API) |

Snapshot refresh replaces local work; the development tools panel can stop/restart its own Worker after explicit confirmation. Read [data and recovery rules](docs/DATA.md#backup-recovery-and-local-snapshots) first. `corepack pnpm db:reset` deletes all local app data; stop servers first. Neither operation is part of normal startup.

## Configuration, data and services

Development fixes the API to localhost regardless of root env files. For production builds/previews, copy `.env.example` to ignored `.env.local` and set public `VITE_API_BASE_URL` to the Worker origin without `/api/v1`, plus `VITE_GOOGLE_CLIENT_ID`. Missing production API configuration produces a visible error. Provider secrets never use a `VITE_` prefix.

Optional local provider credentials belong in ignored `worker/.dev.vars.local`, copied from `worker/.dev.vars.example`; restart the API after changes. Google authenticates privately provisioned club accounts in production. TMDB supplies optional search/metadata/artwork; MDBList supplies ratings with OMDb fallback. Ordinary screens read stored snapshots and do not trigger provider API refreshes. Artwork CDN failures degrade to a labelled fallback. Fonts and attribution assets are bundled. Normal UI launches and builds automatically prepare lightweight artwork from tracked originals; see [local artwork generation](docs/ARCHITECTURE.md#local-artwork-generation).

D1 is canonical; production, ordinary local D1 and import-preview D1 are separate. See [DATA](docs/DATA.md) and [INTEGRATIONS](docs/INTEGRATIONS.md).

For explicit local TMDB identity pairing maintenance, stop the local API and run `corepack pnpm exec tsx scripts/dev/pair-tmdb-cli.ts --manifest <private-json>` to preflight; add `--apply` to validate/enrich eligible pairings and reconcile explicitly supplied version-2 duplicate merges. See [local pairing safety and reports](docs/DATA.md#local-tmdb-identity-pairing-maintenance).

## Deployment

Cloudflare Workers Static Assets hosts the root `/` build at `bookclub.nissen.nexus` using `wrangler.frontend.jsonc`. GitHub remains the canonical source; pushing main deploys nothing. The existing GitHub Pages site may remain temporarily as rollback, but repository publication to Pages is retired. The API is [bookclub-api](https://bookclub-api.troy-nissen.workers.dev), deployed independently. Releases follow [DEPLOYMENT](docs/DEPLOYMENT.md); completing development work does not authorise publication.

Pull requests and pushes to main run the local/static quality gate described in [TESTING](docs/TESTING.md). CI uses fictional build configuration and does not publish or access production. Temporary discovery reports, snapshots and verification evidence belong in ignored `.verification/`.

## Current limits

Metrics is all-time, without date-range filtering. History restore is an admin API without a management screen. Unsaved Event/Builder edits survive their search-film inspection and return, but are discarded when leaving that workflow; saved Builder sets persist privately. Seen Recent answers offers current-visit corrections, five per page; Film Detail shows Seen state read-only. No notifications, PWA or scheduled provider refresh is implemented.

## Further documentation

- [AGENTS](AGENTS.md): agent routing and standing engineering rules.
- [STYLE](STYLE.md): reusable visual conventions and task-scaled rendered review.
- [USER_EXPERIENCE](USER_EXPERIENCE.md): accepted journeys, feedback and recovery.
- [ROADMAP](ROADMAP.md): user-approved future work.
- [ARCHITECTURE](docs/ARCHITECTURE.md): requirements, topology and module ownership.
- [DATA](docs/DATA.md): storage, lifecycle and snapshot safety.
- [CONTRACTS](docs/CONTRACTS.md): API, configuration and durable import/export boundaries.
- [INTEGRATIONS](docs/INTEGRATIONS.md): Google and provider behaviour.
- [TESTING](docs/TESTING.md): proportionate verification and commands.
- [DEPLOYMENT](docs/DEPLOYMENT.md): environments and release procedure.
- [Spreadsheet workflow](scripts/import/README.md): specialised parser, resolver and isolated preview operations.

## Maintenance rule for agents

Keep this the fastest human-readable explanation of the current app and setup. Correct enduring changed facts and verified drift in the owning authority; remove obsolete wording. Brevity and completeness are equally important. Link to specialised authorities instead of duplicating deep detail. Do not add implementation history, release diaries or speculative future work.

## Local directory and listener contract

Canonical checkout: `BookClub`. Primary local default: **10260**. Additional explicit modes/listeners: 10263 Worker; 10264 refresh; 10269 UI preview. Service ID `bookclub`, repository name, display name and external data locations remain unchanged. Port configuration does not migrate browser origin storage or external OAuth allowlists; those require individual acceptance. Never terminate an unidentified listener to free a port.

Worker inspector is loopback 10265; it is internal and does not change public API identity.
