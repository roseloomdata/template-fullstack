# template-fullstack

A full-stack web app: FastAPI backend on PostgreSQL, React frontend, one Docker image that runs on any host (no provider is assumed). It ships one example domain, **items** filed under **categories**, end to end; new domains follow its shape. See [README.md](README.md) for setup and commands.

## Repository

```
backend/    FastAPI app (Python 3.13, uv): app/, migrations/ (Alembic), tests/
frontend/   React 19 + Vite + TypeScript + Tailwind v4 + shadcn/ui (base-nova, Base UI)
infra/      Local service init scripts
compose.yaml  PostgreSQL 17 for local development
```

## Commands

```sh
make install   # uv sync + npm install + git hooks (ruff, ty, oxlint, prettier, tsc; Conventional Commits on the message)
make dev       # start Postgres, migrate, run backend (8000) and frontend (5173)
make test      # backend tests (database app_test)
make lint      # ruff check + format check + xenon, oxlint + prettier check
make format    # ruff fix + format, oxlint fix + prettier
make typecheck # ty (backend), tsc (frontend)
cd frontend && npm test             # frontend unit tests (Vitest)
cd frontend && npm run build        # tsc + vite build: run before saying the frontend is done
cd frontend && npm run gen:api      # regenerate src/api/schema.d.ts after changing backend schemas
cd backend && uv run alembic revision --autogenerate -m "..."   # then read the generated file
```

## Backend conventions

- `backend/app/` is organized as: `core/` (config, db, errors, middleware, logs), `models/` (one module per domain, all re-exported by `app.models`), `routes/` (one router per domain; `main.py` only assembles the app). Put new code in its domain's module, never at the root of `app/`.
- Async SQLAlchemy 2 with psycopg 3; the `Session` dependency from `app.core.db`. Every schema change is an Alembic migration, and you must review what autogenerate wrote (ruff formats it on creation).
- Table and column names are in English and singular.
- Every model is `class Thing(Entity, Base)` (`app/core/db.py`): a UUID `id`, `created_at` and `updated_at`, read back after each write (`eager_defaults`, since async code cannot lazy-load an expired attribute).
- Relationships are `lazy="raise"`: each query loads what it returns (`joinedload` for many-to-one, `selectinload` for collections), so an N+1 fails loudly instead of running. Index every foreign key and choose its `ondelete`.
- Lists that grow with use are paginated by cursor, newest first, with `newest_first` and `Page[...]` from `app/core/pagination.py`, plus an index on `(created_at, id)`; the frontend reads them with `useInfiniteQuery` and patches every loaded page (`patchItems` in `src/api/items.ts`). A short reference list (categories) is capped instead.
- In a PATCH, a field sent as `null` is not a field left out: check `body.model_fields_set`.
- The API speaks English: errors are raised as `ApiError(status, "code", "English detail.", **params)` (`app/core/errors.py`), every error answer has the same JSON shape (`code`, `detail`, `params`, `request_id`), and the frontend shows the code's sentence in the user's language (`frontend/src/lib/errorMessages.ts`): add every new code there.
- Tests hit a real PostgreSQL database (`app_test`); add each new table to `TABLES` in `tests/conftest.py`. Use the `client` fixture.
- Avoid N+1 queries: load relations in one go, index filtered and sorted columns, paginate lists.
- Never log personal data: the engine hides statement parameters, the access log drops query strings.

## Frontend conventions

- **Mobile first, responsive.** Design every screen for a 375 px phone first, then enhance it for tablet and desktop. No horizontal scroll. Touch targets are at least 44 px on mobile. Check 375, 768 and 1280 px before you call a screen done.
- **No white boxes.** Lists, tables, empty states and notices sit on the page background, separated by hairlines (`divide-y border-y`). White is only for inputs, menus, dialogs and floating bars.
- Light, dark or auto (`app/theme.ts`; `.dark` on `<html>`, set before first paint by `index.html`). Use the semantic tokens from `src/styles/tokens.css` (`bg-card`, `text-muted-foreground`, `bg-success-soft`…) and the `electric` (primary indigo), `flame` (orange accent), `mint` (success green), `copper` and `neutral` scales, which the dark theme redefines. Never hard-code colours.
- shadcn components live in `src/components/ui`. Base UI composes with the `render` prop (not `asChild`). Add components with `npx shadcn add`.
- Icons come from Phosphor and are imported with the `Icon` suffix (`TrashIcon`). Every icon is bold by default (`IconContext` in `main.tsx`).
- Data fetching uses TanStack Query, with API helpers in `src/api/*`. Types come from the generated `schema.d.ts`. An action updates only the data it affects: patch the exact cache entries (`setQueryData`, optimistic updates), never refetch unrelated data.
- Pages appear whole: a page draws nothing until its queries are there (`isPending`), no skeletons, no spinners. Confirm actions with toasts (sonner) and show inline errors in forms. Destructive actions that cannot be undone ask for confirmation.
- Every user-visible string goes through react-i18next: `const { t } = useTranslation('<namespace>')` with English camelCase keys, French in `src/i18n/locales/fr/<ns>.ts` (the source) and English in `locales/en/<ns>.ts` (`satisfies Translation<typeof fr>`, so tsc catches a missing key). Interpolate (`{{name}}`) and pluralise (`_one`/`_other`), never concatenate translated fragments.
- Everything technical is English: paths, query parameters, stored values, localStorage keys (prefixed `app.`), API fields.
- Pages start with `PageHeader`. Each page is its own lazily loaded route in `App.tsx`.
- Formatting comes from `.prettierrc.json`: single quotes and no semicolons, except shadcn's own style in `components/ui`.

## Security

- Never commit `.env` files or `.playwright-mcp/` (the pre-commit hook refuses them).
- Never put real personal data in code, tests, fixtures or docs. Use invented data.
- State-changing requests from another origin are refused (`check_origin` in `app/main.py`); every answer carries a Content-Security-Policy and the other security headers (`app/core/middleware.py`). In production (HTTPS `PUBLIC_URL`), the app refuses to start without a long `SECRET_KEY`.

## Git

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope)!: description`, where type is one of `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert` (e.g. `feat(items): add a due date`, `fix(api): refuse an empty title`). The `commit-msg` hook enforces it; pull request titles follow the same rule (CI checks them), since a squash merge makes the title the commit on `main`.
- Commit messages, PR descriptions, issues and code comments are in English.
- Commit or push only when asked. Use separate, focused commits.
- No `Co-Authored-By` or "Generated with" lines.
