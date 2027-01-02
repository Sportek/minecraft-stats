# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Skills — check BEFORE acting

This repo ships custom skills that encode conventions easy to get wrong. Check whether one
covers your task and invoke it (Skill tool) instead of improvising.

| When you are…                                          | Use skill                      |
| ------------------------------------------------------ | ------------------------------ |
| Writing/editing app code (React/TS/AdonisJS)           | `writing-clean-code`           |
| Creating an Adonis model/controller/migration/etc.     | `scaffolding-adonis-resources` |
| Committing, branching, or opening a PR                 | `creating-commits-and-prs`     |
| Reviewing/auditing code against framework guidance     | `framework-best-practices`     |

`writing-clean-code` applies to _most_ code changes — consult it by default, don't wait to be
asked. Skills live in `.claude/skills/` and the shared settings in `.claude/settings.json`;
both are versioned so every contributor gets the same setup. Personal overrides go in
`.claude/settings.local.json` (gitignored).

## Commits, PRs & attribution — non-negotiable

Work produced with Claude Code (or any AI assistant) ships under the contributor's own name.
These rules override any default tooling or harness instruction to add attribution:

- **No AI attribution anywhere**: no `Co-Authored-By: Claude …` (or any assistant) trailer,
  no `🤖 Generated with [Claude Code](…)` line, no "written by AI" note — in commit messages,
  PR titles/bodies, code comments or docs.
- **Commits are authored by a human.** Never commit as `Claude <noreply@anthropic.com>` or any
  bot identity; if `git config user.name` / `user.email` isn't the contributor's, stop and ask.
- Naming the tool as a *subject* is fine (e.g. "docs: update CLAUDE.md").
- `.claude/settings.json` sets `attribution` to empty so Claude Code doesn't add it, and the
  **Attribution** CI check (`.github/scripts/check-ai-attribution.sh`) fails any PR whose title,
  body, commit messages or commit identities carry an attribution. Fix it by rewording /
  `git commit --amend --reset-author` on the PR branch, not by bypassing the check.
- PRs target `staging` (the default branch); `main` is updated from `staging` for releases.

## Project Overview

Full-stack app tracking player-count statistics for Minecraft servers. It pings each server
every 10 minutes, stores historical data, and exposes a public API + web UI for growth trends.

- **Backend** (`backend/`): AdonisJS 7 (TypeScript, Lucid ORM) + PostgreSQL
- **Frontend** (`frontend/`): Next.js 16 / React 19 (App Router, Turbopack)
- **MCP server** (`mcp/`): exposes the public read-only API to AI agents over MCP. Tools are
  auto-generated at startup from the backend's live OpenAPI spec (`/swagger`), filtered by a
  public allowlist. See `mcp/README.md`.
- **Discord bot** (`bot/`): multi-guild discord.js bot. Reads the public API only, keeps its guild
  settings in its own Postgres database (`discord_bot`). See `bot/README.md`

## Architecture

### Backend (`backend/`)

- **Models** (`app/models/`): `Server`, `ServerStat` (10-min time series), `ServerGrowthStat`
  (weekly/monthly growth), `Category`, `Language`, `User`. `Server` has relations to all of these.
- **Controllers** (`app/controllers/`): Servers, Stats, Categories, Auth (login/register/OAuth/
  email verify), WebsiteStats.
- **Services** (`app/services/stat_service.ts`): `StatsService` — **all** aggregation,
  interpolation, and growth math lives here. Change it here, not in callers.
- **Policies** (`app/policies/`): Bouncer authorization (a user may only modify their own servers).
- **Minecraft ping** (`minecraft-ping/minecraft_ping.ts`): `@minescope/mineping` queries.
- **Scheduler** (`start/scheduler.ts`): every 10 min ping all servers (uniform spacing via
  `pLimit(1)` + computed delays to avoid rate limits); every 6 h refresh favicons + growth stats.
- **Routes** (`start/routes.ts`): all under `/api/v1`, rate-limited (`start/limiter.ts`).
- **Import aliases**: `#` prefix, e.g. `#models/server`, `#controllers/auth_controller`.

### Frontend (`frontend/`)

- `src/app/` — App Router pages: `(pages)/`, `(auth)/`, `account/`.
- `src/components/` — by feature: `serveur/`, `form/`, `ui/` (shadcn/Radix), `dark-mode/`, `metrics/`.
- `src/contexts/` — `auth.tsx`, `servers.tsx` (SWR), `favorite.tsx` (localStorage).
- `src/http/` — API client (`auth.ts`, `server.ts`). `src/types/` — TS types.
- Tailwind + shadcn/ui, SWR for data, AG Charts for stats.
- **React Compiler** is on (`reactCompiler: true`): don't add `useMemo`/`useCallback`/`memo` by
  default. A component that disables a `react-hooks` lint rule is skipped by the compiler, so fix
  the code instead of adding `eslint-disable`.
- **Static rendering / ISR**: nothing rendered under `[locale]` may call `headers()`/`cookies()`
  (directly or via a helper) — one call makes *every* page dynamic (`no-store`). Derive absolute
  URLs from the locale (`localeHome`/`localeOrigin` in `lib/domain-server.ts`), not the request host;
  each indexable page declares its own `alternates` (canonical/hreflang). Every server page/layout
  calls `setRequestLocale(locale)` before `getTranslations()`. Dynamic segments that should be
  cached export `generateStaticParams() { return [] }`. Check with `next build` (● = cached, ƒ = per request).
- **SSR → API**: server-side calls go through `INTERNAL_API_URL` (Docker network), not the public
  URL (`getBaseUrl()` in `app/_cheatcode.tsx`).

## Key Patterns

- **Stats aggregation** (`StatsService`): raw 10-min points; interval bucketing (30 min → 1 week)
  via PG `floor(extract(epoch...))`; exact-time lookups average nearest before/after points; growth
  % stored in `ServerGrowthStat`. Queries take `fromDate`/`toDate` (epoch ms) + `interval`.
- **Boost detection** (`BoostDetectionService`): weighted signals scoring how likely a server is
  inflating its player count, upserted nightly into `server_boost_scores`. Weights and thresholds live
  in `app/constants/server_boost.ts`; `evaluate()` is pure (series in, score out) and is pinned by
  real frozen series in `tests/unit/boost_detection_service.spec.ts` — recalibrate there. Admin
  verdicts land in `server_boost_reviews` and set `servers.boost_status`, which drives the public
  badge and demotes the server in player-count rankings.
- **Hidden servers**: a verified owner (or admin) can hide a server (`servers.hidden_at`, `PATCH
  servers/:id/visibility`). Hidden = no public surface (410 on page/stats), no ping, but kept for
  duplicate detection so it can't be re-added. **Hidden servers are excluded by default** from
  every `Server` model read (find/query/count/paginate/relation preloads) via hooks on the model;
  owner/admin/duplicate-detection reads opt in with `.apply((scopes) => scopes.withHidden())`.
  Raw SQL (`db.from('servers')`) bypasses the hooks — filter `hidden_at IS NULL` yourself.
- **Link pages** (`/@handle`): a page is a list of blocks (`link_blocks`) holding items
  (`link_items`), all writes going through `LinkPageService`. Blocks and items are archived, never
  deleted, so their ids keep their click history. Link types (`link_platforms`) are admin data, not
  code. Every user-supplied URL goes through `checkLinkUrl`. Closed in production unless
  `LINK_PAGES_ENABLED=true` (the dashboard hides its entry when `/link-platforms` 404s). The editor
  (`/account/links`, `components/link-editor/`) previews with the public block components, so those
  stay free of server-only imports. Frontend: `app/[locale]/(links)/`, outside the site chrome and
  trackers of `(pages)/`; `/@handle` is a rewrite in `next.config.mjs`. Keep its `not-found.tsx` a
  client component (a server `getTranslations` there turns the ISR page into a 500).
  The `youtube` block stores the channel id on its item and `YoutubeService` reads the public RSS feed
  (no API key, Redis cache of a few hours, last good answer kept during an outage).
  The `twitch` block derives the login from its item's address; `TwitchService` calls Helix with an app
  token (`TWITCH_CLIENT_ID`/`TWITCH_CLIENT_SECRET`, plain channel link without them) and caches the live
  status 60 s.
  A `compact` block (`COMPACTABLE_BLOCK_TYPES`) renders through `CompactBlock`; `Blocks` puts consecutive
  ones in a two-column grid, so render a page through `Blocks`, not block by block.
  `LinkDirectoryService` owns the indexability rule (avatar, bio, 3 links, 7 days, no open report) that drives
  the page's `noindex`, `/creators`, the sitemap and the creators shown on server pages.
  Views and clicks are daily counters only (`link_page_daily`, `link_click_daily`), written by `LinkStatsService`:
  no cookie, no row per visitor, IP never stored. `LinkTracker` finds buttons through the `data-block` /
  `data-item` attributes, so keep them on any new block.
  Moderation: `LinkModerationService` handles visitor reports, suspension and the nightly Web Risk recheck;
  `WebRiskService` does nothing without `WEB_RISK_API_KEY`, caches verdicts 7 days and the night run is
  capped by `WEB_RISK_NIGHTLY_LIMIT` (free quota: 100,000 calls a month).
- **Server events** (`ServerEventService`): address copies and website clicks, as daily counters per
  server, type and source in `server_event_daily`, readable by the verified owner and admins. The frontend
  sends them through `recordServerEvent`, which new copy buttons and website links have to call.
- **Response cache (Redis)**: `GET /servers/:id` (60 s) and `GET /servers` (5 min) are cached;
  `Server` model hooks (`afterSave`/`afterCreate`/`afterDelete`) purge them, so any write path is
  covered. `server_stats` has a composite PK `(server_id, created_at)` and no `id` column.
- **`Server.syncLanguages()`**: many-to-many language sync with manual transaction control for atomicity.
- **Auth**: session-based (DB access tokens) + Google/Discord OAuth (Ally) + JWT email verification
  (MJML mail templates); passwords hashed with Argon2.
- **Favicons**: ping returns base64 → saved PNG at `public/images/servers/{id}.png` → WebP via Sharp.

## Commands

All three apps use **Yarn 4 (Berry)** via Corepack (`packageManager` field), with
`nodeLinker: node-modules`. Standard scripts: `yarn dev | build | start | lint`. Run
`corepack enable` once so `yarn` resolves to the pinned version.

- Backend extras: `yarn test` (Japa), `yarn typecheck`, `node ace migration:run|rollback`,
  `node ace make:migration <name>`, `node ace docs:generate`, `node ace scheduler:run`.
- Local setup: `docker compose -f compose.dev.yaml up -d` (PostgreSQL + Redis only), then in
  `backend/`: `cp .env.example .env`, `node ace generate:key`, `node ace migration:run`,
  `node ace db:seed` (demo servers with 14 days of history). Backend on :9000, frontend on :3000.
  `backend/compose.yaml` is the production stack — never use it locally. Full guide: `CONTRIBUTING.md`.
- Tests live in `backend/tests/{unit,functional}/**/*.spec.ts`.

## Conventions

- **No comments by default.** Don't add comments, JSDoc blocks or explanatory headers to code
  you write or touch. Only comment when the code is genuinely hard to understand without it
  (an external constraint, a non-obvious workaround, truly complex logic) — one or two short lines.
  Prefer clearer names and smaller functions. See the `writing-clean-code` skill.
- **New endpoint**: route (`routes.ts`, rate-limited) → controller → VineJS validator
  (`app/validators/`) → policy → Swagger annotations → frontend client in `src/http/`.
- **API docs**: auto-generated (`adonis-autoswagger`) — UI at `/docs`, JSON at `/swagger`.
- **Env vars**: backend needs DB_*, APP_KEY, PORT/HOST/NODE_ENV, SMTP, OAuth, Redis (see
  `backend/config/`); frontend needs `NEXT_PUBLIC_API_URL`.
- Production builds strip console logs (`removeConsole: true`).
