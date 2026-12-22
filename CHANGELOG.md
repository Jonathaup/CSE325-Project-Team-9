# Changelog

All notable changes to **Recipe Manager** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] - 2026-12-22

Initial production release of the refactored decoupled architecture (**ASP.NET Core 9 Web API + Angular SPA + TiDB Cloud MySQL**), evolving the original [`CSE325-Project-Team-9`](https://github.com/Jonathaup/CSE325-Project-Team-9) prototype across all 6 SDLC phases.

### Added
- **ASP.NET Core 9 RESTful Web API (`backend/`):**
  - Stateless REST controllers (`/api/auth`, `/api/categories`, `/api/recipes`, `/api/shopping-list`, `/api/health`) backed by dedicated request/response DTOs and interactive Swagger / OpenAPI documentation.
  - Normalized domain schema (`Users`, `Categories`, `Recipes`, `Ingredients`, `ShoppingListItems`) managed via Entity Framework Core 9 code-first MySQL migrations (`utf8mb4`) with 7 deterministic seeded culinary categories.
  - Smart shopping list quantity aggregation (`POST /api/shopping-list/from-recipe/{recipeId}`) combining matching unchecked `Name + Unit` pairs automatically while recording source recipe provenance.
  - Automatic local SQLite development/CI fallback whenever `ConnectionStrings:DefaultConnection` uses `Data Source=`.
- **Angular Single Page Application (`frontend/`):**
  - Standalone component architecture with Bootstrap 5 & Bootstrap Icons, reactive forms (`FormArray` dynamic ingredient rows), Angular signals (`currentUser`, `isAuthenticated`, `uncheckedCount` cart badge), functional `authInterceptor`, and `authGuard` / `guestGuard` route protection.
  - Cookbook filtering by culinary category pills and case-insensitive pantry ingredient keyword search.
- **Containerization, CI/CD & Cloud Deployment:**
  - Unified 3-stage [`Dockerfile`](Dockerfile) (`node:22-alpine` → `dotnet/sdk:9.0` → `dotnet/aspnet:9.0` non-root `$APP_UID`) serving same-origin `/api`, `/swagger`, static SPA assets, and client-route fallbacks on **Render**.
  - Automated **GitHub Actions** pipeline ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) running parallel `.NET 9` Release builds + xUnit tests, headless Chrome Karma tests + Angular bundle budget checks, and gated 3-stage Docker container smoke verification.
- **Multi-Layer Automated QA & SDLC Documentation (`docs/`):**
  - **10 C# `xUnit` Backend Domain Tests** ([`backend.tests/`](backend.tests) & [`docs/BACKEND_TESTS.md`](docs/BACKEND_TESTS.md)) against isolated in-memory relational SQLite.
  - **14 Jasmine / Karma Frontend Unit Specs** ([`frontend/src/app/`](frontend/src/app) & [`docs/UNIT_TESTS.md`](docs/UNIT_TESTS.md)) running in `ChromeHeadlessCI`.
  - **4 Selenium IDE End-to-End Browser Regression Journeys** ([`qa/selenium/recipe-manager.side`](qa/selenium/recipe-manager.side) & [`docs/E2E_SELENIUM_TESTS.md`](docs/E2E_SELENIUM_TESTS.md)).
  - Formal Phase 1 Requirements ([`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md)), Phase 2 System Architecture, ERD & ADRs ([`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)), Phase 3 `.env.example` & MIT [`LICENSE`](LICENSE), and Phase 5 CI/CD Architecture ([`docs/CI_CD_PIPELINE.md`](docs/CI_CD_PIPELINE.md)).

### Changed
- Decoupled the legacy monolithic Blazor Interactive Server UI and embedded `App.db` SQLite storage into independent `backend/` and `frontend/` projects backed by **TiDB Cloud Serverless** (MySQL 8.0).
- Replaced stateful cookie form-post authentication (`RecipeAuth`) with stateless HMAC-SHA256 JWT Bearer authentication.

### Security
- Enforced PBKDF2 password hashing via ASP.NET Core `PasswordHasher<User>`, strict per-owner `OwnerUserId` / `UserId` query isolation, TLS-verified TiDB Cloud connectivity (`SslMode=VerifyFull`), non-root Docker execution (`USER $APP_UID`), and sanitized secret templates (`.env.example` + `.NET User Secrets`).

[1.0.0]: https://github.com/hectapia/recipe-manager/releases/tag/v1.0.0
