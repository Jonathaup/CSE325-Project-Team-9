# CI/CD Pipeline Architecture (GitHub Actions & Render)

This document details the automated **Continuous Integration (CI)** and **Continuous Deployment (CD)** pipeline for **Recipe Manager**, connecting feature-branch Pull Requests in **GitHub** to containerized production releases on **Render** ([`https://recipe-manager-coug.onrender.com/`](https://recipe-manager-coug.onrender.com/)).

---

## End-to-End CI/CD Flow

Every push or Pull Request targeting `main` triggers [`.github/workflows/ci.yml`](../.github/workflows/ci.yml). Backend compilation and frontend unit tests execute **in parallel**, gating a final **3-stage Docker container build & runtime smoke check** before changes merge and deploy to Render.

```mermaid
flowchart LR
    Branch["Feature Branch (hot-*)"] --> PR["GitHub Pull Request"]
    PR --> Backend["Job 1: backend-build (.NET 9 + 10 xUnit Specs + API Smoke)"]
    PR --> Frontend["Job 2: frontend-qa (14 Karma Specs + ng build)"]
    Backend --> Docker["Job 3: docker-build (3-Stage Image + Container Check)"]
    Frontend --> Docker
    Docker --> Main["Merge to main"]
    Main --> Render["Render CD (Unified Docker Web Service)"]
    Render --> TiDB[("TiDB Cloud (MySQL 8.0 TLS)")]
```

---

## Pipeline Configuration Overview

- **Workflow File:** [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)
- **Triggers ([`ci.yml#L3-L8`](../.github/workflows/ci.yml#L3-L8)):**
  - `push` to `main`
  - `pull_request` targeting `main`
  - `workflow_dispatch` (manual execution from the GitHub Actions UI)
- **Security & Resource Hygiene ([`ci.yml#L10-L15`](../.github/workflows/ci.yml#L10-L15)):**
  - Least-privilege token scope (`permissions: contents: read`).
  - Concurrency grouping (`cancel-in-progress: true`) automatically cancels outdated runs when new commits are pushed to an open PR.

---

## CI Jobs Breakdown

### Job 1 — `backend-build` (ASP.NET Core 9 API Build, xUnit & Smoke Check)
**Definition:** [`.github/workflows/ci.yml#L18-L60`](../.github/workflows/ci.yml#L18-L60)

1. **SDK & Dependency Restore:** Provisions `.NET 9.0.x` and restores NuGet packages across [`RecipeManager.sln`](../RecipeManager.sln) (`backend/` and `backend.tests/`).
2. **Release Compilation:** Builds [`RecipeManager.sln`](../RecipeManager.sln) in `Release` mode (`--no-restore`) to catch C# compile errors, nullable reference warnings, and DTO/Entity contract mismatches.
3. **Domain Unit QA (`dotnet test`):** Executes all **10 `xUnit` backend domain tests** in [`backend.tests/`](../backend.tests) (documented in [`docs/BACKEND_TESTS.md`](BACKEND_TESTS.md)).
4. **Ephemeral Runtime Smoke Test:** Boots the compiled `RecipeManager.Api.dll` against a temporary SQLite database (`/tmp/ci_smoke.db` via the provider switch in [`Program.cs#L95-L119`](../backend/Program.cs#L95-L119)) and verifies:
   - `GET /api/health` responds `200 OK`.
   - `GET /api/categories` returns the deterministic EF Core seed data (`Breakfast`, `Lunch`, `Dinner`, etc. from [`ApplicationDbContext.cs#L29-L41`](../backend/Data/ApplicationDbContext.cs#L29-L41)).

---

### Job 2 — `frontend-qa` (Jasmine/Karma Unit Tests & Production Bundle)
**Definition:** [`.github/workflows/ci.yml#L59-L85`](../.github/workflows/ci.yml#L59-L85)

1. **Runtime & Cache:** Provisions `Node.js 22.14.0` (matching [`frontend/.node-version`](../frontend/.node-version)) via `actions/setup-node@v7` with `npm` lockfile caching on [`frontend/package-lock.json`](../frontend/package-lock.json).
2. **Pre-installed Headless Browser:** Resolves the runner's built-in `google-chrome` binary (`CHROME_BIN`) without external Node 20 third-party actions.
3. **Unit QA (`npm run test:ci`):** Executes all **14 Jasmine specifications** (documented in [`docs/UNIT_TESTS.md`](UNIT_TESTS.md)) inside `ChromeHeadlessCI` (`--no-sandbox`, `--disable-gpu`, `--disable-dev-shm-usage` in [`frontend/karma.conf.js#L26-L31`](../frontend/karma.conf.js#L26-L31)).
4. **Production Bundle Verification (`npm run build`):** Runs [`frontend/scripts/set-env.mjs`](../frontend/scripts/set-env.mjs) and `ng build` to validate TypeScript strict templates, CSS asset bundling, and bundle size budgets in [`frontend/angular.json#L65-L76`](../frontend/angular.json#L65-L76).

---

### Job 3 — `docker-build` (Unified Multi-Stage Image & Container Check)
**Definition:** [`.github/workflows/ci.yml#L87-L123`](../.github/workflows/ci.yml#L87-L123) • **Gated by:** `needs: [backend-build, frontend-qa]`

Validates the exact [`Dockerfile`](../Dockerfile) deployed to Render before any PR merges to `main`:

```mermaid
sequenceDiagram
    participant GHA as GitHub Actions (docker-build)
    participant Stage1 as Stage 1: node:22-alpine
    participant Stage2 as Stage 2: dotnet/sdk:9.0
    participant Stage3 as Stage 3: dotnet/aspnet:9.0
    participant Probe as curl Smoke Probes

    GHA->>Stage1: npm ci && npm run build (/frontend/dist/frontend/browser)
    GHA->>Stage2: dotnet publish -c Release (/app/publish)
    Stage1-->>Stage3: Copy SPA assets to /app/wwwroot
    Stage2-->>Stage3: Copy API assemblies to /app (non-root $APP_UID)
    GHA->>Stage3: docker run -p 8080:8080 recipe-manager:ci
    Probe->>Stage3: GET /api/health -> 200 OK
    Probe->>Stage3: GET / & GET /recipes -> 200 OK (<app-root> SPA fallback)
    Probe->>Stage3: GET /swagger/index.html -> 200 OK
```

- **Build Context Hygiene:** Enforced by [`.dockerignore`](../.dockerignore) so local secrets, `.git/`, `node_modules/`, and markdown docs never enter container layers.
- **Unified Routing Verification:** Exercises the static file & SPA fallback pipeline in [`Program.cs#L202-L233`](../backend/Program.cs#L202-L233), ensuring `/`, deep Angular client routes (`/recipes`), `/api/health`, and `/swagger/index.html` all respond `200 OK` from the single container.

---

## Continuous Deployment (CD) on Render

- **Production Target:** [`https://recipe-manager-coug.onrender.com/`](https://recipe-manager-coug.onrender.com/) (Swagger UI at [`/swagger`](https://recipe-manager-coug.onrender.com/swagger)).
- **Deployment Trigger:** Merging a Pull Request into `main` triggers Render's Docker Web Service build using the root [`Dockerfile`](../Dockerfile).
- **Recommended Render & GitHub Guardrails:**
  1. **Render Auto-Deploy Gate:** In Render Dashboard → **Service Settings** → **Build & Deploy**, set **Auto-Deploy** to **`After CI Checks Pass`** so Render waits for `CI Pipeline` on `main` before deploying.
  2. **GitHub Branch Protection:** In GitHub → **Settings** → **Branches**, protect `main` and require status checks (`Backend API`, `Frontend SPA`, `Unified Multi-Stage Docker Build`) to pass before merging PRs.
  3. **Zero-Downtime Startup:** Render injects production environment variables (`ConnectionStrings__DefaultConnection` for TiDB Cloud TLS, `Jwt__Key`, and `PORT`), applies any pending EF Core MySQL migrations ([`Program.cs#L173-L185`](../backend/Program.cs#L173-L185)), and waits for `GET /api/health` before routing live traffic to the new container.
