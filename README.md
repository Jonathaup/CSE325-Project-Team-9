# Recipe Manager

[![CI Pipeline](https://github.com/hectapia/recipe-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/hectapia/recipe-manager/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/hectapia/recipe-manager)](https://github.com/hectapia/recipe-manager/releases)

**Live App:** [https://recipe-manager-coug.onrender.com/](https://recipe-manager-coug.onrender.com/) • **API Docs (Swagger):** [https://recipe-manager-coug.onrender.com/swagger](https://recipe-manager-coug.onrender.com/swagger)

| Phase 1: Requirements | Phase 2: Architecture | Phase 3: Standards | Phase 4: QA & Tests | Phase 5: CI/CD | Phase 6: Release |
| :---: | :---: | :---: | :---: | :---: | :---: |
| [Requirements](docs/REQUIREMENTS.md) | [Architecture & ERD](docs/ARCHITECTURE.md) | Strict Types · [MIT](LICENSE) | [10 xUnit](docs/BACKEND_TESTS.md) · [14 Karma](docs/UNIT_TESTS.md) · [4 E2E](docs/E2E_SELENIUM_TESTS.md) | [GitHub Actions & Render](docs/CI_CD_PIPELINE.md) | [v1.0.0](CHANGELOG.md) |

Recipe Manager is a full-stack web application for organizing personal recipes and turning meal plans into a consolidated grocery list.

Originally started as a collaborative university project ([`Jonathaup/CSE325-Project-Team-9`](https://github.com/Jonathaup/CSE325-Project-Team-9)), this fork refactors the application into a decoupled **ASP.NET Core Web API**, an **Angular** single-page frontend, and a **MySQL** (TiDB Cloud) database deployed on **Render**.

## Features

- **User Accounts:** JWT-based sign-up and sign-in so each user manages a private cookbook and grocery list.
- **Recipe Management:** Create, edit, and organize recipes with dynamic ingredient lists, categories, prep/cook times, servings, and step-by-step instructions.
- **Search & Categories:** Filter recipes by culinary category or search by dish title and ingredient names.
- **Smart Shopping List:** Add items manually or export ingredients directly from any recipe—matching items automatically combine quantities.

## Tech Stack

- **Backend:** ASP.NET Core 9 Web API (C#), Entity Framework Core, JWT Bearer Auth, Swagger / OpenAPI
- **Frontend:** Angular, TypeScript, Reactive Forms, Bootstrap 5 & Bootstrap Icons
- **Database:** MySQL (TiDB Cloud)
- **Containerization, CI/CD & QA:** Multi-stage Docker build, GitHub Actions CI → Render CD, xUnit (.NET) & Jasmine/Karma (Angular) unit tests, Selenium IDE E2E suite

## Project Structure

```text
recipe-manager/
├── .github/
│   └── workflows/
│       └── ci.yml                    # GitHub Actions CI (.NET build, Karma tests, Docker check)
├── backend/                          # ASP.NET Core 9 Web API (C#)
│   ├── Controllers/                  # REST endpoints (Auth, Categories, Recipes, ShoppingList)
│   ├── Data/                         # EF Core DbContext, category seeding, & MySQL migrations
│   ├── DTOs/                         # Request & response API contracts
│   ├── Models/                       # Domain entities (User, Category, Recipe, Ingredient, ShoppingListItem)
│   ├── Services/                     # Auth/JWT, Recipe CRUD & search, Shopping List aggregation
│   ├── Program.cs                    # DI, JWT auth, CORS, SPA static/fallback routing, Swagger
│   └── RecipeManager.Api.csproj
├── backend.tests/                    # xUnit domain tests (Auth, Recipe, & ShoppingList services)
├── docs/
│   ├── ARCHITECTURE.md               # Layered system diagram, relational ERD, & ADRs
│   ├── BACKEND_TESTS.md              # Breakdown of all 10 C# xUnit backend domain tests
│   ├── CI_CD_PIPELINE.md             # GitHub Actions CI & Render CD pipeline architecture
│   ├── E2E_SELENIUM_TESTS.md         # Selenium IDE E2E regression journeys & DOM locators
│   ├── REQUIREMENTS.md               # Personas, User Stories (US-01..04), & NFR targets
│   └── UNIT_TESTS.md                 # Detailed breakdown of all 14 Jasmine unit test specs
├── frontend/                         # Angular SPA (TypeScript & Bootstrap 5)
│   ├── scripts/                      # Build-time environment helper
│   ├── src/app/
│   │   ├── components/               # Responsive navigation bar
│   │   ├── guards/                   # Route guards (+ *.spec.ts unit tests)
│   │   ├── interceptors/             # JWT Bearer HTTP interceptor
│   │   ├── models/                   # TypeScript interfaces matching backend DTOs
│   │   ├── pages/                    # Home, Login, Register, Cookbook, Recipe Detail/Form, Shopping List
│   │   └── services/                 # API client services & reactive signals (+ *.spec.ts unit tests)
│   ├── angular.json
│   └── karma.conf.js                 # Karma & headless Chrome test configuration
├── qa/
│   └── selenium/
│       └── recipe-manager.side       # Selenium IDE E2E browser regression suite (TC-01 to TC-04)
├── .env.example                      # Sanitized environment configuration template
├── CHANGELOG.md                      # Semantic Versioning release history (v1.0.0)
├── Dockerfile                        # 3-stage unified build (Node/Angular + .NET SDK + ASP.NET Runtime)
├── LICENSE                           # MIT open-source license
└── RecipeManager.sln                 # .NET solution (API + xUnit test project)
```

## Architecture & Requirements

- **Requirements & Scope:** Personas, functional user stories (`US-01`–`US-04`) mapped to unit/E2E verification specs, and non-functional targets — see [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md).
- **System Architecture, ERD & ADRs:** Three-tier runtime diagram, normalized MySQL/TiDB relational `erDiagram`, and key Architecture Decision Records (`ADR-001`–`ADR-003`) — see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Testing & CI/CD

- **Backend Unit Tests (.NET 9 & xUnit):** 10 domain specs verifying PBKDF2/JWT auth, per-user recipe isolation, ingredient search, and shopping list quantity merging (`dotnet test`) — see [`docs/BACKEND_TESTS.md`](docs/BACKEND_TESTS.md).
- **Frontend Unit Tests (Jasmine & Karma):** 14 specs with Mermaid flows and code references (`npm test` / `npm run test:ci` inside `frontend/`) — see [`docs/UNIT_TESTS.md`](docs/UNIT_TESTS.md).
- **E2E Browser Regression (Selenium IDE):** Open [`qa/selenium/recipe-manager.side`](qa/selenium/recipe-manager.side) in Selenium IDE to run the 4 full-stack user journeys against Render or localhost — see [`docs/E2E_SELENIUM_TESTS.md`](docs/E2E_SELENIUM_TESTS.md).
- **CI/CD Pipeline (GitHub Actions & Render):** Every push and Pull Request runs automated `.NET 9` API builds + xUnit tests, headless Karma unit tests, and 3-stage Docker container checks before deploying to Render — see [`docs/CI_CD_PIPELINE.md`](docs/CI_CD_PIPELINE.md).

