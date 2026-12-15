# Frontend Unit Test Specifications (Jasmine & Karma)

This document provides a technical, spec-by-spec reference for all **14 Jasmine unit test specifications** executed by the **Karma** runner ([`frontend/karma.conf.js`](../frontend/karma.conf.js)). Each specification includes its purpose, exact links to both the test and production source lines, a Mermaid execution diagram, and code-level commentary.

---

## Test Harness Architecture

All suites run isolated inside Angular's `TestBed` without touching a live backend or TiDB Cloud database. Outgoing `HttpClient` calls are intercepted deterministically by `HttpTestingController`.

```mermaid
flowchart LR
    Karma["Karma Runner (ChromeHeadlessCI)"] --> Jasmine["Jasmine Test Suites (4 Suites / 14 Specs)"]
    Jasmine --> TestBed["Angular TestBed & DI Context"]
    TestBed --> Prod["Units Under Test (Services, Guards, Interceptor, Form)"]
    Prod --> MockHttp["HttpTestingController (Mock REST Responses)"]
    Prod --> Signals["Angular Signals & localStorage"]
```

---

## Specification Index

| # | Suite | Specification (`it(...)`) | Spec Lines | Production Target |
| :- | :--- | :--- | :--- | :--- |
| [01](#spec-01--persists-session-and-updates-signals-on-login) | `AuthService & authInterceptor` | `persists session and updates signals on login` | [`auth.service.spec.ts#L50-L62`](../frontend/src/app/services/auth.service.spec.ts#L50-L62) | [`auth.service.ts#L18-L25`](../frontend/src/app/services/auth.service.ts#L18-L25), [`#L58-L63`](../frontend/src/app/services/auth.service.ts#L58-L63) |
| [02](#spec-02--clears-expired-tokens-automatically) | `AuthService & authInterceptor` | `clears expired tokens automatically` | [`auth.service.spec.ts#L64-L70`](../frontend/src/app/services/auth.service.spec.ts#L64-L70) | [`auth.service.ts#L41-L56`](../frontend/src/app/services/auth.service.ts#L41-L56) |
| [03](#spec-03--attaches-authorization-bearer-header-via-authinterceptor) | `AuthService & authInterceptor` | `attaches Authorization Bearer header via authInterceptor` | [`auth.service.spec.ts#L72-L81`](../frontend/src/app/services/auth.service.spec.ts#L72-L81) | [`auth.interceptor.ts#L6-L18`](../frontend/src/app/interceptors/auth.interceptor.ts#L6-L18) |
| [04](#spec-04--logs-out-and-redirects-to-login-on-401-unauthorized-from-protected-endpoints) | `AuthService & authInterceptor` | `logs out and redirects to /login on 401 Unauthorized from protected endpoints` | [`auth.service.spec.ts#L83-L94`](../frontend/src/app/services/auth.service.spec.ts#L83-L94) | [`auth.interceptor.ts#L18-L25`](../frontend/src/app/interceptors/auth.interceptor.ts#L18-L25), [`auth.service.ts#L33-L39`](../frontend/src/app/services/auth.service.ts#L33-L39) |
| [05](#spec-05--authguard-allows-access-when-authenticated) | `authGuard & guestGuard` | `authGuard allows access when authenticated` | [`auth.guard.spec.ts#L26-L30`](../frontend/src/app/guards/auth.guard.spec.ts#L26-L30) | [`auth.guard.ts#L5-L11`](../frontend/src/app/guards/auth.guard.ts#L5-L11) |
| [06](#spec-06--authguard-redirects-guests-to-login) | `authGuard & guestGuard` | `authGuard redirects guests to /login` | [`auth.guard.spec.ts#L32-L37`](../frontend/src/app/guards/auth.guard.spec.ts#L32-L37) | [`auth.guard.ts#L9-L14`](../frontend/src/app/guards/auth.guard.ts#L9-L14) |
| [07](#spec-07--guestguard-allows-unauthenticated-visitors) | `authGuard & guestGuard` | `guestGuard allows unauthenticated visitors` | [`auth.guard.spec.ts#L39-L43`](../frontend/src/app/guards/auth.guard.spec.ts#L39-L43) | [`auth.guard.ts#L16-L22`](../frontend/src/app/guards/auth.guard.ts#L16-L22) |
| [08](#spec-08--guestguard-redirects-signed-in-users-to-recipes) | `authGuard & guestGuard` | `guestGuard redirects signed-in users to /recipes` | [`auth.guard.spec.ts#L45-L50`](../frontend/src/app/guards/auth.guard.spec.ts#L45-L50) | [`auth.guard.ts#L20-L25`](../frontend/src/app/guards/auth.guard.ts#L20-L25) |
| [09](#spec-09--updates-uncheckedcount-signal-based-on-unchecked-items-only) | `ShoppingListService` | `updates uncheckedCount signal based on unchecked items only` | [`shopping-list.service.spec.ts#L48-L58`](../frontend/src/app/services/shopping-list.service.spec.ts#L48-L58) | [`shopping-list.service.ts#L16-L22`](../frontend/src/app/services/shopping-list.service.ts#L16-L22), [`#L50-L52`](../frontend/src/app/services/shopping-list.service.ts#L50-L52) |
| [10](#spec-10--posts-recipe-export-to-from-recipeid-and-updates-badge-count) | `ShoppingListService` | `posts recipe export to /from-recipe/{id} and updates badge count` | [`shopping-list.service.spec.ts#L60-L80`](../frontend/src/app/services/shopping-list.service.spec.ts#L60-L80) | [`shopping-list.service.ts#L28-L32`](../frontend/src/app/services/shopping-list.service.ts#L28-L32) |
| [11](#spec-11--sends-patch-for-toggleitem-and-delete-for-clearchecked) | `ShoppingListService` | `sends PATCH for toggleItem and DELETE for clearChecked` | [`shopping-list.service.spec.ts#L82-L94`](../frontend/src/app/services/shopping-list.service.spec.ts#L82-L94) | [`shopping-list.service.ts#L38-L40`](../frontend/src/app/services/shopping-list.service.ts#L38-L40), [`#L46-L48`](../frontend/src/app/services/shopping-list.service.ts#L46-L48) |
| [12](#spec-12--starts-in-create-mode-with-one-ingredient-row-and-invalid-empty-form) | `RecipeFormComponent` | `starts in create mode with one ingredient row and invalid empty form` | [`recipe-form.component.spec.ts#L37-L41`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts#L37-L41) | [`recipe-form.component.ts#L251-L280`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L251-L280) |
| [13](#spec-13--adds-and-removes-dynamic-ingredient-rows-while-keeping-at-least-one-row) | `RecipeFormComponent` | `adds and removes dynamic ingredient rows while keeping at least one row` | [`recipe-form.component.spec.ts#L43-L55`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts#L43-L55) | [`recipe-form.component.ts#L290-L298`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L290-L298) |
| [14](#spec-14--becomes-valid-and-submits-post-apirecipes-when-required-fields-are-filled) | `RecipeFormComponent` | `becomes valid and submits POST /api/recipes when required fields are filled` | [`recipe-form.component.spec.ts#L57-L86`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts#L57-L86) | [`recipe-form.component.ts#L310-L349`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L310-L349) |

---

## Suite 1 — `AuthService & authInterceptor` (`4 Specs`)

- **Spec File:** [`frontend/src/app/services/auth.service.spec.ts`](../frontend/src/app/services/auth.service.spec.ts)
- **Production Files:** [`frontend/src/app/services/auth.service.ts`](../frontend/src/app/services/auth.service.ts) • [`frontend/src/app/interceptors/auth.interceptor.ts`](../frontend/src/app/interceptors/auth.interceptor.ts)
- **Suite Setup (`beforeEach`, lines 27–43):** Clears `localStorage`, wires `provideHttpClient(withInterceptors([authInterceptor]))` alongside `provideHttpClientTesting()`, and spies on `Router.navigate` so navigation assertions never trigger real browser route transitions.

---

### Spec 01 — `persists session and updates signals on login`

- **Spec Definition:** [`auth.service.spec.ts#L50-L62`](../frontend/src/app/services/auth.service.spec.ts#L50-L62)
- **Code Under Test:** `AuthService.login()` ([`auth.service.ts#L21-L25`](../frontend/src/app/services/auth.service.ts#L21-L25)), `persistSession()` ([`auth.service.ts#L58-L63`](../frontend/src/app/services/auth.service.ts#L58-L63)), and `isAuthenticated` computed signal ([`auth.service.ts#L19`](../frontend/src/app/services/auth.service.ts#L19)).
- **Purpose:** Guarantees that a successful authentication round-trip writes all three session keys (`rm_access_token`, `rm_token_expires`, `rm_user_profile`) to `localStorage` and synchronously updates Angular signals (`currentUser` and `isAuthenticated`) so components like `NavbarComponent` re-render immediately without requiring a page reload.

```mermaid
sequenceDiagram
    participant Spec as Jasmine Spec
    participant Auth as AuthService
    participant Http as HttpTestingController
    participant Store as localStorage & Signals

    Spec->>Auth: isAuthenticated() (initial check -> false)
    Spec->>Auth: login({ email, password })
    Auth->>Http: POST /api/auth/login
    Http-->>Auth: flush(mockAuthResponse)
    Auth->>Store: persistSession() writes rm_access_token, rm_token_expires, rm_user_profile
    Auth->>Store: currentUser.set(response.user)
    Spec->>Auth: Assert isAuthenticated() === true & displayName === "Chef Marco"
```

**Code Commentary:**
```ts
// auth.service.ts#L21-L25 — RxJS tap() triggers persistSession() before downstream subscribers run
login(payload: LoginRequest): Observable<AuthResponse> {
  return this.http.post<AuthResponse>(`${this.baseUrl}/login`, payload).pipe(
    tap((res) => this.persistSession(res)) // Writes localStorage keys + updates currentUser signal
  );
}
```

---

### Spec 02 — `clears expired tokens automatically`

- **Spec Definition:** [`auth.service.spec.ts#L64-L70`](../frontend/src/app/services/auth.service.spec.ts#L64-L70)
- **Code Under Test:** `AuthService.getToken()` ([`auth.service.ts#L41-L56`](../frontend/src/app/services/auth.service.ts#L41-L56)) and `AuthService.isAuthenticated` ([`auth.service.ts#L19`](../frontend/src/app/services/auth.service.ts#L19)).
- **Purpose:** Prevents "zombie sessions" where an expired JWT lingering in `localStorage` tricks the frontend into treating the user as logged in until an API call fails. Verifies that `getToken()` compares `rm_token_expires` against `Date.now()` and proactively purges all stored keys when expired.

```mermaid
flowchart LR
    Seed["Seed localStorage (expires = Date.now() - 10s)"] --> Call["Call authService.getToken()"]
    Call --> Check{"expires <= Date.now()?"}
    Check -- "Yes (Expired)" --> Purge["Remove rm_access_token, rm_token_expires, rm_user_profile"]
    Purge --> Null["Return null & isAuthenticated() === false"]
```

**Code Commentary:**
```ts
// auth.service.ts#L48-L53 — Proactive client-side expiration guard
if (expires && new Date(expires).getTime() <= Date.now()) {
  localStorage.removeItem(TOKEN_KEY);   // 'rm_access_token'
  localStorage.removeItem(EXPIRES_KEY); // 'rm_token_expires'
  localStorage.removeItem(USER_KEY);    // 'rm_user_profile'
  return null;
}
```

---

### Spec 03 — `attaches Authorization Bearer header via authInterceptor`

- **Spec Definition:** [`auth.service.spec.ts#L72-L81`](../frontend/src/app/services/auth.service.spec.ts#L72-L81)
- **Code Under Test:** `authInterceptor` ([`auth.interceptor.ts#L6-L18`](../frontend/src/app/interceptors/auth.interceptor.ts#L6-L18)).
- **Purpose:** Validates centralized JWT transport. Feature services (`RecipeService`, `ShoppingListService`, `CategoryService`) call `HttpClient` without knowing how tokens are stored; `authInterceptor` clones outgoing requests and injects `Authorization: Bearer <token>` whenever `authService.getToken()` returns a valid token.

```mermaid
sequenceDiagram
    participant Spec as Jasmine Spec
    participant Client as HttpClient
    participant Int as authInterceptor
    participant Auth as AuthService
    participant Http as HttpTestingController

    Spec->>Client: GET /api/recipes
    Client->>Int: Intercept outgoing HttpRequest
    Int->>Auth: getToken()
    Auth-->>Int: "mock-jwt-token-123"
    Int->>Http: req.clone({ Authorization: "Bearer mock-jwt-token-123" })
    Spec->>Http: Assert Authorization header matches Bearer token
```

**Code Commentary:**
```ts
// auth.interceptor.ts#L10-L16 — Immutable request cloning when an active token exists
const authReq = token
  ? req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    })
  : req;
```

---

### Spec 04 — `logs out and redirects to /login on 401 Unauthorized from protected endpoints`

- **Spec Definition:** [`auth.service.spec.ts#L83-L94`](../frontend/src/app/services/auth.service.spec.ts#L83-L94)
- **Code Under Test:** `authInterceptor` `catchError` pipeline ([`auth.interceptor.ts#L18-L25`](../frontend/src/app/interceptors/auth.interceptor.ts#L18-L25)) and `AuthService.logout(true)` ([`auth.service.ts#L33-L39`](../frontend/src/app/services/auth.service.ts#L33-L39)).
- **Purpose:** Ensures resilience if a JWT is invalidated server-side (for example, after a `Jwt:Key` rotation on Render). When any non-login endpoint responds with HTTP `401`, the interceptor clears client storage, resets `currentUser` to `null`, and routes the user cleanly to `/login`.

```mermaid
sequenceDiagram
    participant Spec as Jasmine Spec
    participant Int as authInterceptor
    participant Http as HttpTestingController
    participant Auth as AuthService
    participant Router as Angular Router

    Spec->>Http: GET /api/recipes
    Http-->>Int: HTTP 401 Unauthorized
    Int->>Int: Check status === 401 && !url.includes("/auth/login")
    Int->>Auth: logout(true)
    Auth->>Auth: Clear localStorage & currentUser.set(null)
    Auth->>Router: navigate(["/login"])
    Spec->>Spec: Assert isAuthenticated() === false & navigate(["/login"]) called
```

**Code Commentary:**
```ts
// auth.interceptor.ts#L19-L24 — Excludes /auth/login so wrong-password 401s stay inline on LoginComponent
catchError((error: HttpErrorResponse) => {
  if (error.status === 401 && !req.url.includes('/auth/login')) {
    authService.logout(true); // Clears session + navigates to ['/login']
  }
  return throwError(() => error);
})
```

---

## Suite 2 — `authGuard & guestGuard` (`4 Specs`)

- **Spec File:** [`frontend/src/app/guards/auth.guard.spec.ts`](../frontend/src/app/guards/auth.guard.spec.ts)
- **Production Files:** [`frontend/src/app/guards/auth.guard.ts`](../frontend/src/app/guards/auth.guard.ts) • Applied in [`frontend/src/app/app.routes.ts#L12-L18`](../frontend/src/app/app.routes.ts#L12-L18)
- **Suite Setup (`setup(authenticated)`, lines 11–24):** Stubs `AuthService.isAuthenticated` with a deterministic boolean and executes functional `CanActivateFn` guards inside `TestBed.runInInjectionContext(...)`.

---

### Spec 05 — `authGuard allows access when authenticated`

- **Spec Definition:** [`auth.guard.spec.ts#L26-L30`](../frontend/src/app/guards/auth.guard.spec.ts#L26-L30)
- **Code Under Test:** `authGuard` ([`auth.guard.ts#L5-L11`](../frontend/src/app/guards/auth.guard.ts#L5-L11)).
- **Purpose:** Confirms that signed-in users receive `true` when navigating to protected routes (`/recipes`, `/recipes/new`, `/recipes/:id`, `/recipes/:id/edit`, `/shopping-list`).

```mermaid
flowchart LR
    Nav["Navigate to Protected Route (/recipes)"] --> Guard["Run authGuard in DI Context"]
    Guard --> Check{"authService.isAuthenticated()?"}
    Check -- "true" --> Allow["Return true (Navigation Allowed)"]
```

**Code Commentary:**
```ts
// auth.guard.spec.ts#L27-L29 — Executes functional guard inside Angular's DI context
setup(true);
const result = TestBed.runInInjectionContext(() => authGuard(mockRoute, mockState));
expect(result).toBeTrue(); // Matches auth.guard.ts#L9-L11
```

---

### Spec 06 — `authGuard redirects guests to /login`

- **Spec Definition:** [`auth.guard.spec.ts#L32-L37`](../frontend/src/app/guards/auth.guard.spec.ts#L32-L37)
- **Code Under Test:** `authGuard` fallback branch ([`auth.guard.ts#L13`](../frontend/src/app/guards/auth.guard.ts#L13)).
- **Purpose:** Verifies that unauthenticated visitors attempting to open private URLs directly are intercepted before component instantiation and redirected via a router `UrlTree` to `/login`.

```mermaid
flowchart LR
    Nav["Guest visits /shopping-list"] --> Guard["Run authGuard"]
    Guard --> Check{"authService.isAuthenticated()?"}
    Check -- "false" --> Tree["Return router.createUrlTree(['/login'])"]
    Tree --> Assert["Assert result instanceof UrlTree && result.toString() === '/login'"]
```

**Code Commentary:**
```ts
// auth.guard.ts#L13 — Returning a UrlTree cancels current navigation and redirects atomically
return router.createUrlTree(['/login']);
```

---

### Spec 07 — `guestGuard allows unauthenticated visitors`

- **Spec Definition:** [`auth.guard.spec.ts#L39-L43`](../frontend/src/app/guards/auth.guard.spec.ts#L39-L43)
- **Code Under Test:** `guestGuard` ([`auth.guard.ts#L16-L22`](../frontend/src/app/guards/auth.guard.ts#L16-L22)).
- **Purpose:** Ensures public entry routes (`/login` and `/register` in [`app.routes.ts#L12-L13`](../frontend/src/app/app.routes.ts#L12-L13)) remain accessible whenever no user session is active.

```mermaid
flowchart LR
    Visit["Guest visits /login or /register"] --> Guard["Run guestGuard"]
    Guard --> Check{"!authService.isAuthenticated()?"}
    Check -- "true (Not signed in)" --> Allow["Return true (Render Auth Form)"]
```

**Code Commentary:**
```ts
// auth.guard.ts#L20-L22 — Inverse check of authGuard for guest-only pages
if (!authService.isAuthenticated()) {
  return true;
}
```

---

### Spec 08 — `guestGuard redirects signed-in users to /recipes`

- **Spec Definition:** [`auth.guard.spec.ts#L45-L50`](../frontend/src/app/guards/auth.guard.spec.ts#L45-L50)
- **Code Under Test:** `guestGuard` redirect branch ([`auth.guard.ts#L24`](../frontend/src/app/guards/auth.guard.ts#L24)).
- **Purpose:** Prevents signed-in users from accidentally re-opening `/login` or `/register` (e.g., via browser Back button or bookmarks), redirecting them seamlessly to their cookbook (`/recipes`).

```mermaid
flowchart LR
    Visit["Signed-in user visits /login"] --> Guard["Run guestGuard"]
    Guard --> Check{"!authService.isAuthenticated()?"}
    Check -- "false (Already signed in)" --> Tree["Return router.createUrlTree(['/recipes'])"]
    Tree --> Assert["Assert UrlTree serializes to '/recipes'"]
```

**Code Commentary:**
```ts
// auth.guard.spec.ts#L48-L49 — Verifies both UrlTree type and target route string
expect(result instanceof UrlTree).toBeTrue();
expect((result as UrlTree).toString()).toBe('/recipes');
```

---

## Suite 3 — `ShoppingListService` (`3 Specs`)

- **Spec File:** [`frontend/src/app/services/shopping-list.service.spec.ts`](../frontend/src/app/services/shopping-list.service.spec.ts)
- **Production File:** [`frontend/src/app/services/shopping-list.service.ts`](../frontend/src/app/services/shopping-list.service.ts) (consumed by [`navbar.component.ts#L59-L63`](../frontend/src/app/components/navbar/navbar.component.ts#L59-L63) and [`shopping-list.component.ts`](../frontend/src/app/pages/shopping-list/shopping-list.component.ts)).

---

### Spec 09 — `updates uncheckedCount signal based on unchecked items only`

- **Spec Definition:** [`shopping-list.service.spec.ts#L48-L58`](../frontend/src/app/services/shopping-list.service.spec.ts#L48-L58)
- **Code Under Test:** `ShoppingListService.getAll()` ([`shopping-list.service.ts#L18-L22`](../frontend/src/app/services/shopping-list.service.ts#L18-L22)) and `updateBadge()` ([`shopping-list.service.ts#L50-L52`](../frontend/src/app/services/shopping-list.service.ts#L50-L52)).
- **Purpose:** Ensures the navbar badge (`uncheckedCount` signal) counts **only** unpurchased items (`isChecked === false`). Flushing 2 items (`Garlic` unchecked, `Olive oil` checked) must set `uncheckedCount()` to `1`, not `2`.

```mermaid
sequenceDiagram
    participant Spec as Jasmine Spec
    participant Svc as ShoppingListService
    participant Http as HttpTestingController
    participant Sig as uncheckedCount Signal

    Spec->>Svc: getAll().subscribe()
    Svc->>Http: GET /api/shopping-list
    Http-->>Svc: flush([Garlic (unchecked), Olive oil (checked)])
    Svc->>Sig: updateBadge() filters !i.isChecked -> set(1)
    Spec->>Sig: Assert uncheckedCount() === 1
```

**Code Commentary:**
```ts
// shopping-list.service.ts#L50-L52 — Filters out completed items before updating navbar signal
updateBadge(items: ShoppingListItem[]): void {
  this.uncheckedCount.set(items.filter((i) => !i.isChecked).length);
}
```

---

### Spec 10 — `posts recipe export to /from-recipe/{id} and updates badge count`

- **Spec Definition:** [`shopping-list.service.spec.ts#L60-L80`](../frontend/src/app/services/shopping-list.service.spec.ts#L60-L80)
- **Code Under Test:** `ShoppingListService.addFromRecipe(recipeId)` ([`shopping-list.service.ts#L28-L32`](../frontend/src/app/services/shopping-list.service.ts#L28-L32)).
- **Purpose:** Verifies the integration contract between recipe cards/details and the backend aggregation endpoint (`POST /api/shopping-list/from-recipe/{recipeId}` in [`ShoppingListController.cs#L36-L48`](../backend/Controllers/ShoppingListController.cs#L36-L48)), confirming that the returned merged grocery list updates `uncheckedCount()` immediately.

```mermaid
sequenceDiagram
    participant Spec as Jasmine Spec
    participant Svc as ShoppingListService
    participant Http as HttpTestingController
    participant Sig as uncheckedCount Signal

    Spec->>Svc: addFromRecipe(10)
    Svc->>Http: POST /api/shopping-list/from-recipe/10
    Http-->>Svc: flush(3 items: 2 unchecked, 1 checked)
    Svc->>Sig: tap() -> updateBadge() -> set(2)
    Spec->>Sig: Assert uncheckedCount() === 2
```

**Code Commentary:**
```ts
// shopping-list.service.ts#L28-L32 — Syncs navbar badge right from the aggregation response
addFromRecipe(recipeId: number): Observable<ShoppingListItem[]> {
  return this.http.post<ShoppingListItem[]>(`${this.baseUrl}/from-recipe/${recipeId}`, {}).pipe(
    tap((items) => this.updateBadge(items))
  );
}
```

---

### Spec 11 — `sends PATCH for toggleItem and DELETE for clearChecked`

- **Spec Definition:** [`shopping-list.service.spec.ts#L82-L94`](../frontend/src/app/services/shopping-list.service.spec.ts#L82-L94)
- **Code Under Test:** `toggleItem(id)` ([`shopping-list.service.ts#L38-L40`](../frontend/src/app/services/shopping-list.service.ts#L38-L40)) and `clearChecked()` ([`shopping-list.service.ts#L46-L48`](../frontend/src/app/services/shopping-list.service.ts#L46-L48)).
- **Purpose:** Guards against HTTP method or route regressions on partial-state and bulk-delete endpoints (`PATCH /api/shopping-list/{id}/toggle` and `DELETE /api/shopping-list/checked`).

```mermaid
flowchart TD
    A["Call service.toggleItem(1)"] --> B["Assert PATCH /api/shopping-list/1/toggle"]
    B --> C["Flush toggled item (isChecked: true)"]
    C --> D["Call service.clearChecked()"]
    D --> E["Assert DELETE /api/shopping-list/checked"]
    E --> F["Flush { deletedCount: 2 } & assert response"]
```

**Code Commentary:**
```ts
// shopping-list.service.ts#L38-L40 & #L46-L48 — Exact verb/route alignment with ShoppingListController
toggleItem(id: number): Observable<ShoppingListItem> {
  return this.http.patch<ShoppingListItem>(`${this.baseUrl}/${id}/toggle`, {});
}

clearChecked(): Observable<{ deletedCount: number }> {
  return this.http.delete<{ deletedCount: number }>(`${this.baseUrl}/checked`);
}
```

---

## Suite 4 — `RecipeFormComponent` (`3 Specs`)

- **Spec File:** [`frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts)
- **Production File:** [`frontend/src/app/pages/recipe-form/recipe-form.component.ts`](../frontend/src/app/pages/recipe-form.component.ts)
- **Suite Setup (`beforeEach`, lines 13–31):** Mounts the standalone `RecipeFormComponent`, runs `fixture.detectChanges()` (triggering `ngOnInit()`), and flushes the initial `GET /api/categories` lookup.

---

### Spec 12 — `starts in create mode with one ingredient row and invalid empty form`

- **Spec Definition:** [`recipe-form.component.spec.ts#L37-L41`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts#L37-L41)
- **Code Under Test:** `RecipeFormComponent.form` validators ([`recipe-form.component.ts#L251-L260`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L251-L260)) and `ngOnInit()` create-mode branch ([`recipe-form.component.ts#L271-L280`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L271-L280)).
- **Purpose:** Ensures that navigating to `/recipes/new` (no `:id` route param) leaves `isEditMode()` as `false`, seeds the `FormArray` with 1 empty ingredient row ready for user input, and keeps `form.invalid === true` so an empty recipe cannot be submitted.

```mermaid
flowchart LR
    Init["ngOnInit() runs without route :id"] --> Mode["isEditMode() stays false"]
    Mode --> AddOne["addIngredient() pushes 1 FormGroup to FormArray"]
    AddOne --> Validate["Required validators (title, steps, ingredient.name) mark form.invalid === true"]
```

**Code Commentary:**
```ts
// recipe-form.component.ts#L271-L279 — Create vs. Edit initialization branch
const idParam = this.route.snapshot.paramMap.get('id');
if (idParam) {
  // Edit mode: loads existing recipe by ID
} else {
  this.addIngredient(); // Create mode: seeds exactly 1 blank ingredient FormGroup
}
```

---

### Spec 13 — `adds and removes dynamic ingredient rows while keeping at least one row`

- **Spec Definition:** [`recipe-form.component.spec.ts#L43-L55`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts#L43-L55)
- **Code Under Test:** `addIngredient()` ([`recipe-form.component.ts#L290-L292`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L290-L292)) and `removeIngredient(index)` ([`recipe-form.component.ts#L294-L298`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L294-L298)).
- **Purpose:** Validates dynamic `FormArray` mutation and enforces the domain rule (mirroring `[MinLength(1)]` on `SaveRecipeRequestDto.Ingredients` in [`RecipeDtos.cs#L78-L79`](../backend/DTOs/RecipeDtos.cs#L78-L79)) that a user can never delete the last remaining ingredient row.

```mermaid
flowchart LR
    Start["Start: 1 Row"] --> Add["addIngredient() x2 -> 3 Rows"]
    Add --> Rem["removeIngredient(2), removeIngredient(1) -> 1 Row"]
    Rem --> Guard["removeIngredient(0) blocked by length > 1 check"]
    Guard --> Final["Assert ingredientsArray.length === 1"]
```

**Code Commentary:**
```ts
// recipe-form.component.ts#L294-L298 — Guard preventing an empty ingredients FormArray
removeIngredient(index: number): void {
  if (this.ingredientsArray.length > 1) {
    this.ingredientsArray.removeAt(index);
  }
}
```

---

### Spec 14 — `becomes valid and submits POST /api/recipes when required fields are filled`

- **Spec Definition:** [`recipe-form.component.spec.ts#L57-L86`](../frontend/src/app/pages/recipe-form/recipe-form.component.spec.ts#L57-L86)
- **Code Under Test:** `RecipeFormComponent.onSubmit()` ([`recipe-form.component.ts#L310-L349`](../frontend/src/app/pages/recipe-form/recipe-form.component.ts#L310-L349)) and `RecipeService.create()` ([`recipe.service.ts#L27-L29`](../frontend/src/app/services/recipe.service.ts#L27-L29)).
- **Purpose:** End-to-end component-to-service verification: confirms that filling valid recipe metadata + ingredient controls transitions `form.valid` to `true`, maps raw form values into a clean `SaveRecipeRequest` payload (trimming strings and coercing numeric fields), and dispatches `POST /api/recipes`.

```mermaid
sequenceDiagram
    participant Spec as Jasmine Spec
    participant Comp as RecipeFormComponent
    participant Svc as RecipeService
    participant Http as HttpTestingController

    Spec->>Comp: form.patchValue({ title, categoryId, steps, servings })
    Spec->>Comp: ingredientsArray.at(0).patchValue({ name, quantity, unit })
    Spec->>Comp: Assert form.valid === true, then call onSubmit()
    Comp->>Svc: create(payload)
    Svc->>Http: POST /api/recipes
    Spec->>Http: Assert method === "POST", title, & ingredients.length === 1
    Http-->>Comp: flush(savedRecipe id=42)
```

**Code Commentary:**
```ts
// recipe-form.component.ts#L325-L338 — Normalizes ingredient controls and selects POST in create mode
ingredients: (raw.ingredients ?? []).map((i) => ({
  name: String(i['name'] ?? '').trim(),
  quantity: Number(i['quantity'] ?? 1),
  unit: String(i['unit'] ?? '').trim()
}))
// ...
const request$ = this.isEditMode() && this.recipeId()
  ? this.recipeService.update(this.recipeId()!, payload)
  : this.recipeService.create(payload); // Dispatches POST /api/recipes
```

---

## Executing the Test Suite

```bash
cd frontend
npm test          # Interactive Karma browser runner (watch mode)
npm run test:ci   # Single headless execution (ChromeHeadlessCI)
```
