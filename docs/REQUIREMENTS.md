# System Requirements & Scope Specification

This document defines the functional scope, user personas, acceptance criteria, test traceability, and non-functional targets for **Recipe Manager** (`v1.0.0`).

---

## 1. Problem Statement & Project Evolution

Home cooks and meal planners frequently split their workflow across scattered recipe bookmarks, static notes, and manual grocery checklists—leading to forgotten ingredients, duplicate purchases, and difficulty searching meals by ingredients already on hand.

**Recipe Manager** originated as a collaborative academic prototype ([`Jonathaup/CSE325-Project-Team-9`](https://github.com/Jonathaup/CSE325-Project-Team-9)) built as a monolithic Blazor Server application backed by an embedded SQLite file and server-side session cookies. This repository re-engineers that baseline into a cloud-ready, decoupled full-stack system:

| Dimension | Baseline Prototype (`CSE325`) | Refactored Production System (`v1.0.0`) |
| :--- | :--- | :--- |
| **Client Presentation** | Server-coupled Blazor Razor Components | Standalone **Angular** SPA (TypeScript, Signals, Reactive Forms, Bootstrap 5) |
| **API Contract** | Form-post endpoints & direct C# service calls | Stateless **ASP.NET Core 9 RESTful Web API** with DTO validation & OpenAPI/Swagger |
| **Authentication** | Stateful `RecipeAuth` HTTP cookies | Stateless **JWT Bearer** tokens, functional `HttpInterceptor`, & route guards |
| **Data Persistence** | Local `App.db` SQLite file | **TiDB Cloud Serverless** (MySQL 8.0 over TLS) via EF Core 9 migrations + local dev fallback |
| **Domain Capabilities** | Basic recipe & ingredient CRUD | Per-user ownership, seeded culinary categories, pantry ingredient search, & smart grocery aggregation |

---

## 2. User Personas

1. **The Everyday Home Cook:**
   - Wants to look up personal recipes quickly on a phone, tablet, or desktop, filter by meal type (*Dinner*, *Quick & Easy*), or search by an ingredient already sitting in the kitchen (e.g., `garlic`, `salmon`).
   - Needs clean, distraction-free preparation instructions alongside exact ingredient quantities and units.
2. **The Weekly Meal Planner:**
   - Selects multiple dishes for upcoming meals and wants one-click grocery list generation.
   - Expects overlapping ingredients across recipes (such as `3 cloves Fresh garlic` added twice) to merge quantities automatically rather than cluttering the list with duplicate lines.

---

## 3. Functional Requirements & Test Traceability

Every core user story maps directly to backend endpoints, frontend components, and automated unit/E2E verification specs.

### `US-01` — Account Registration, Stateless Sign-In & Resource Ownership
> *As a user, I want to create an account and sign in securely so that my cookbook and shopping list remain private to me.*

- **Acceptance Criteria:**
  - `POST /api/auth/register` normalizes email addresses, rejects duplicate registrations with `409 Conflict`, hashes passwords using PBKDF2 (`PasswordHasher<User>`), and returns a signed JWT with user profile metadata.
  - `POST /api/auth/login` verifies credentials and returns `401 Unauthorized` on invalid email/password combinations without leaking which field failed.
  - All `/api/recipes` and `/api/shopping-list` queries scope records strictly to the authenticated JWT `sub` / `NameIdentifier` claim (`OwnerUserId` / `UserId`).
  - Unauthenticated browser navigation to `/recipes` or `/shopping-list` redirects automatically to `/login`, and expired or rejected (`401`) tokens clear client storage cleanly.
- **Automated Verification:**
  - **Unit Specs:** `Spec 01` – `Spec 08` in [`docs/UNIT_TESTS.md`](UNIT_TESTS.md)
  - **E2E Journey:** `TC-01 Auth Registration & Guarded Session` in [`docs/E2E_SELENIUM_TESTS.md`](E2E_SELENIUM_TESTS.md)

---

### `US-02` — Categorized Recipe & Dynamic Ingredient CRUD
> *As a home cook, I want to create, view, edit, and delete recipes with structured metadata and dynamic ingredient lists.*

- **Acceptance Criteria:**
  - Users can specify a recipe `title` (2–160 chars), optional `description`, `categoryId`, `prepTimeMinutes`, `cookTimeMinutes`, `servings` (>= 1), multi-line preparation `steps`, and one or more measured `ingredients` (`name`, `quantity`, `unit`).
  - The Angular editor manages ingredients via a reactive `FormArray` that supports adding/removing rows dynamically while enforcing at least one ingredient row at all times.
  - Deleting a recipe requires explicit two-step confirmation in the UI and cascades deletion to its child `Ingredients` in the database.
- **Automated Verification:**
  - **Unit Specs:** `Spec 12` – `Spec 14` in [`docs/UNIT_TESTS.md`](UNIT_TESTS.md)
  - **E2E Journeys:** `TC-02 Recipe CRUD & Dynamic Ingredients` & `TC-04` teardown in [`docs/E2E_SELENIUM_TESTS.md`](E2E_SELENIUM_TESTS.md)

---

### `US-03` — Culinary Category Filtering & Pantry Ingredient Search
> *As a home cook, I want to filter my cookbook by category or search by ingredient keywords so I can decide what to cook with ingredients on hand.*

- **Acceptance Criteria:**
  - The database seeds 7 standard categories (`Breakfast`, `Lunch`, `Dinner`, `Dessert`, `Snack`, `Beverage`, `Quick & Easy`) exposed via `GET /api/categories` with per-user recipe counts when authenticated.
  - `GET /api/recipes` accepts optional `?categoryId=` and `?search=` query parameters; `search` performs case-insensitive matching across `Recipe.Title`, `Recipe.Description`, and any child `Ingredient.Name`.
  - When no dishes match active filters, the UI presents a clear empty state with a one-click **Reset Filters** recovery action.
- **Automated Verification:**
  - **CI Smoke Check:** `backend-build` category seed assertion in [`docs/CI_CD_PIPELINE.md`](CI_CD_PIPELINE.md)
  - **E2E Journey:** `TC-03 Pantry Search & Category Filter` in [`docs/E2E_SELENIUM_TESTS.md`](E2E_SELENIUM_TESTS.md)

---

### `US-04` — Smart Shopping List & Automated Quantity Aggregation
> *As a meal planner, I want to export recipe ingredients into my shopping list and combine matching items automatically.*

- **Acceptance Criteria:**
  - Users can add manual grocery items (`POST /api/shopping-list`) or export all ingredients from a recipe (`POST /api/shopping-list/from-recipe/{recipeId}`).
  - Exporting or adding an item whose normalized `Name` and `Unit` match an existing **unchecked** item increments that item's `Quantity` (rounded to 2 decimal places) rather than creating a duplicate row, while recording `SourceRecipeId` and `SourceRecipeTitle` provenance.
  - Users can toggle individual item completion (`PATCH /api/shopping-list/{id}/toggle`), delete single items, or bulk-clear all checked items (`DELETE /api/shopping-list/checked`), with the navbar badge (`uncheckedCount` signal) reflecting remaining items in real time.
- **Automated Verification:**
  - **Unit Specs:** `Spec 09` – `Spec 11` in [`docs/UNIT_TESTS.md`](UNIT_TESTS.md)
  - **E2E Journey:** `TC-04 Smart Shopping List Aggregation & Teardown` in [`docs/E2E_SELENIUM_TESTS.md`](E2E_SELENIUM_TESTS.md)

---

## 4. Scope Boundaries (`v1.0.0`)

| In Scope (`v1.0.0`) | Out of Scope (Future Iterations) |
| :--- | :--- |
| Email/password registration, PBKDF2 hashing, & stateless JWT auth | OAuth2 / social login providers & password-reset email delivery |
| Private user-owned recipes, 7 seeded categories, & dynamic ingredients | Public community recipe feed & multi-user household sharing |
| Keyword search across recipe titles, descriptions, & ingredient names | Full-text fuzzy ranking or external third-party recipe API imports |
| Exact-unit shopping list quantity aggregation (`cloves` + `cloves`) | Cross-unit dimensional conversion (e.g., merging `tbsp` into `cups`) |
| Unified Docker deployment on Render + TiDB Cloud MySQL TLS | Native mobile offline sync / PWA background synchronization |

---

## 5. Non-Functional Requirements (NFRs)

| Category | Target / Constraint | Implementation Mechanism |
| :--- | :--- | :--- |
| **Authentication & Data Security** | Zero plaintext credentials; strict tenant isolation; TLS in transit | `PasswordHasher<User>`, HMAC-SHA256 JWT validation, `OwnerUserId` query predicates, `SslMode=VerifyFull` on TiDB Cloud |
| **Container Hardening** | Non-root runtime process without SDK/build tools in production image | 3-stage [`Dockerfile`](../Dockerfile) switching to `USER $APP_UID` on `mcr.microsoft.com/dotnet/aspnet:9.0` |
| **Database Resiliency & Portability** | Automatic transient fault recovery in cloud; zero-config offline dev/CI | Pomelo `EnableRetryOnFailure(3)` for MySQL/TiDB + automatic SQLite fallback when `DefaultConnection` uses `Data Source=` |
| **Frontend Performance** | Initial compressed transfer size `< 150 kB`; enforced CI bundle budgets | Standalone Angular tree-shaking (`~131.8 kB` actual transfer size) & `angular.json` build budgets |
| **Operational Observability** | Deterministic container health probe & interactive API contract explorer | `GET /api/health` reporting active DB provider + Swagger UI (`/swagger`) with JWT Bearer auth support |
