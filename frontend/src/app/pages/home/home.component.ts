import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="py-5 bg-white border-bottom">
      <div class="container py-4">
        <div class="row align-items-center g-5">
          <div class="col-lg-7">
            <span class="badge bg-warning-subtle text-dark border border-warning-subtle px-3 py-2 rounded-pill mb-3">
              <i class="bi bi-stars text-warning me-1"></i>Personal Kitchen & Grocery Companion
            </span>
            <h1 class="display-4 fw-bold text-dark mb-3">
              Keep every favorite recipe & grocery list in one place.
            </h1>
            <p class="lead text-secondary mb-4">
              Organize recipes by category, search dishes by the ingredients already in your pantry,
              and turn any meal into a consolidated shopping list with a single click.
            </p>

            @if (auth.isAuthenticated()) {
              <div class="d-flex flex-wrap gap-3">
                <a routerLink="/recipes" class="btn btn-dark btn-lg px-4">
                  <i class="bi bi-journal-richtext me-2"></i>Open My Cookbook
                </a>
                <a routerLink="/recipes/new" class="btn btn-warning btn-lg px-4 fw-semibold">
                  <i class="bi bi-plus-lg me-2"></i>Create Recipe
                </a>
                <a routerLink="/shopping-list" class="btn btn-outline-secondary btn-lg px-4">
                  <i class="bi bi-cart3 me-2"></i>Shopping List
                </a>
              </div>
            } @else {
              <div class="d-flex flex-wrap gap-3">
                <a routerLink="/register" class="btn btn-warning btn-lg px-4 fw-semibold">
                  Create Free Account
                </a>
                <a routerLink="/login" class="btn btn-outline-dark btn-lg px-4">
                  Sign In
                </a>
              </div>
            }
          </div>

          <div class="col-lg-5">
            <div class="card border-0 shadow-lg rounded-4 overflow-hidden">
              <div class="card-header bg-dark text-white p-4 border-0">
                <div class="d-flex justify-content-between align-items-center">
                  <div>
                    <span class="badge bg-warning text-dark mb-2">Dinner</span>
                    <h4 class="mb-0 fw-bold">Garlic Herb Roasted Salmon</h4>
                  </div>
                  <i class="bi bi-egg-fried fs-1 text-warning"></i>
                </div>
              </div>
              <div class="card-body p-4 bg-light">
                <div class="d-flex gap-3 text-muted small mb-3">
                  <span><i class="bi bi-clock me-1"></i>10m prep</span>
                  <span><i class="bi bi-fire me-1"></i>18m cook</span>
                  <span><i class="bi bi-people me-1"></i>4 servings</span>
                </div>
                <ul class="list-group list-group-flush rounded-3 shadow-sm mb-3">
                  <li class="list-group-item d-flex justify-content-between">
                    <span>Salmon fillets</span>
                    <span class="text-muted">4 pcs</span>
                  </li>
                  <li class="list-group-item d-flex justify-content-between">
                    <span>Fresh garlic, minced</span>
                    <span class="text-muted">3 cloves</span>
                  </li>
                  <li class="list-group-item d-flex justify-content-between">
                    <span>Extra-virgin olive oil</span>
                    <span class="text-muted">2 tbsp</span>
                  </li>
                </ul>
                <div class="d-flex align-items-center text-success small fw-semibold">
                  <i class="bi bi-check2-circle me-2 fs-5"></i>
                  Ready to export straight to your weekly shopping list
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="py-5">
      <div class="container">
        <div class="row g-4">
          <div class="col-md-4">
            <div class="card h-100 border-0 shadow-sm rounded-4 p-3">
              <div class="card-body">
                <div class="icon-badge bg-primary-subtle text-primary mb-3">
                  <i class="bi bi-bookmarks fs-4"></i>
                </div>
                <h5 class="fw-bold">Structured Cookbook</h5>
                <p class="text-muted mb-0">
                  Classify dishes across breakfast, lunch, dinner, desserts, and quick weeknight categories with prep times and servings.
                </p>
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <div class="card h-100 border-0 shadow-sm rounded-4 p-3">
              <div class="card-body">
                <div class="icon-badge bg-success-subtle text-success mb-3">
                  <i class="bi bi-search fs-4"></i>
                </div>
                <h5 class="fw-bold">Pantry Ingredient Search</h5>
                <p class="text-muted mb-0">
                  Filter your recipe collection immediately by dish title or any ingredient name so nothing in your kitchen goes to waste.
                </p>
              </div>
            </div>
          </div>

          <div class="col-md-4">
            <div class="card h-100 border-0 shadow-sm rounded-4 p-3">
              <div class="card-body">
                <div class="icon-badge bg-warning-subtle text-dark mb-3">
                  <i class="bi bi-cart-check fs-4"></i>
                </div>
                <h5 class="fw-bold">Smart Shopping List</h5>
                <p class="text-muted mb-0">
                  Send recipe ingredients directly to your grocery checklist—matching items and units merge quantities automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .icon-badge {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  `]
})
export class HomeComponent {
  readonly auth = inject(AuthService);
}
