import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RecipeDetail } from '../../models/recipe.model';
import { RecipeService } from '../../services/recipe.service';
import { ShoppingListService } from '../../services/shopping-list.service';

@Component({
  selector: 'app-recipe-detail',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="container py-4">
      @if (loading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-warning" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
          <p class="text-muted mt-3">Loading recipe details...</p>
        </div>
      } @else if (!recipe()) {
        <div class="alert alert-warning rounded-4 p-4 text-center">
          <h4 class="fw-bold">Recipe not found</h4>
          <p class="text-muted">This recipe may have been deleted or does not belong to your cookbook.</p>
          <a routerLink="/recipes" class="btn btn-dark">Back to My Cookbook</a>
        </div>
      } @else {
        @let r = recipe()!;
        <div class="mb-3">
          <a routerLink="/recipes" class="text-decoration-none text-secondary small fw-semibold">
            <i class="bi bi-arrow-left me-1"></i>Back to Cookbook
          </a>
        </div>

        @if (shoppingToast()) {
          <div class="alert alert-success d-flex justify-content-between align-items-center rounded-3 shadow-sm">
            <span><i class="bi bi-check-circle-fill me-2"></i>{{ shoppingToast() }}</span>
            <a routerLink="/shopping-list" class="btn btn-sm btn-success">Open Shopping List</a>
          </div>
        }

        <div class="card border-0 shadow-sm rounded-4 overflow-hidden">
          <div class="card-header bg-dark text-white p-4 border-0">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                @if (r.categoryName) {
                  <span class="badge bg-warning text-dark rounded-pill px-3 py-1 mb-2">
                    <i class="bi {{ r.categoryIcon || 'bi-tag' }} me-1"></i>{{ r.categoryName }}
                  </span>
                }
                <h1 class="h2 fw-bold mb-1">{{ r.title }}</h1>
                @if (r.description) {
                  <p class="text-light opacity-75 mb-0">{{ r.description }}</p>
                }
              </div>

              <div class="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  class="btn btn-warning fw-semibold"
                  [disabled]="exportingToList()"
                  (click)="addToShoppingList()"
                >
                  @if (exportingToList()) {
                    <span class="spinner-border spinner-border-sm me-1"></span>Adding...
                  } @else {
                    <i class="bi bi-cart-plus me-1"></i>Add to Shopping List
                  }
                </button>
                <a [routerLink]="['/recipes', r.id, 'edit']" class="btn btn-outline-light">
                  <i class="bi bi-pencil-square me-1"></i>Edit
                </a>
                <button
                  type="button"
                  class="btn btn-outline-danger"
                  (click)="confirmingDelete.set(true)"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="card-body p-4">
            <!-- Stats strip -->
            <div class="row g-3 mb-4">
              <div class="col-6 col-md-3">
                <div class="p-3 bg-light rounded-3 text-center">
                  <div class="text-muted small">Prep Time</div>
                  <div class="fw-bold fs-5">{{ r.prepTimeMinutes }} min</div>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="p-3 bg-light rounded-3 text-center">
                  <div class="text-muted small">Cook Time</div>
                  <div class="fw-bold fs-5">{{ r.cookTimeMinutes }} min</div>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="p-3 bg-light rounded-3 text-center">
                  <div class="text-muted small">Total Time</div>
                  <div class="fw-bold fs-5">{{ r.prepTimeMinutes + r.cookTimeMinutes }} min</div>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="p-3 bg-light rounded-3 text-center">
                  <div class="text-muted small">Servings</div>
                  <div class="fw-bold fs-5">{{ r.servings }}</div>
                </div>
              </div>
            </div>

            @if (confirmingDelete()) {
              <div class="alert alert-warning border-warning rounded-3 mb-4">
                <h5 class="alert-heading fw-bold">
                  <i class="bi bi-exclamation-triangle-fill me-1"></i>Delete "{{ r.title }}"?
                </h5>
                <p class="mb-3 small">This will permanently remove the recipe and its ingredients from your cookbook.</p>
                <div class="d-flex gap-2">
                  <button
                    type="button"
                    class="btn btn-danger btn-sm px-3"
                    [disabled]="deleting()"
                    (click)="deleteRecipe()"
                  >
                    @if (deleting()) {
                      <span class="spinner-border spinner-border-sm me-1"></span>Deleting...
                    } @else {
                      Yes, Delete Recipe
                    }
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline-secondary btn-sm px-3"
                    (click)="confirmingDelete.set(false)"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            }

            <div class="row g-4">
              <!-- Ingredients Column -->
              <div class="col-lg-5">
                <h5 class="fw-bold border-bottom pb-2 mb-3">
                  <i class="bi bi-basket text-warning me-2"></i>Ingredients ({{ r.ingredients.length }})
                </h5>
                <ul class="list-group list-group-flush">
                  @for (ing of r.ingredients; track ing.id) {
                    <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                      <span class="fw-medium">{{ ing.name }}</span>
                      <span class="badge bg-light text-dark border px-3 py-2">
                        {{ ing.quantity }} {{ ing.unit }}
                      </span>
                    </li>
                  }
                </ul>
              </div>

              <!-- Preparation Steps Column -->
              <div class="col-lg-7">
                <h5 class="fw-bold border-bottom pb-2 mb-3">
                  <i class="bi bi-list-ol text-warning me-2"></i>Preparation Instructions
                </h5>
                <div class="p-4 bg-light rounded-4 steps-box">
                  <p class="mb-0" style="white-space: pre-wrap; line-height: 1.8;">{{ r.steps }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .steps-box {
      border-left: 4px solid #ffc107;
    }
  `]
})
export class RecipeDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recipeService = inject(RecipeService);
  private readonly shoppingListService = inject(ShoppingListService);

  readonly recipe = signal<RecipeDetail | null>(null);
  readonly loading = signal(true);
  readonly confirmingDelete = signal(false);
  readonly deleting = signal(false);
  readonly exportingToList = signal(false);
  readonly shoppingToast = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.loading.set(false);
      return;
    }

    this.recipeService.getById(id).subscribe({
      next: (detail) => {
        this.recipe.set(detail);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  addToShoppingList(): void {
    const r = this.recipe();
    if (!r) return;

    this.exportingToList.set(true);
    this.shoppingListService.addFromRecipe(r.id).subscribe({
      next: () => {
        this.exportingToList.set(false);
        this.shoppingToast.set(`All ${r.ingredients.length} ingredients were added to your shopping list.`);
      },
      error: () => {
        this.exportingToList.set(false);
      }
    });
  }

  deleteRecipe(): void {
    const r = this.recipe();
    if (!r) return;

    this.deleting.set(true);
    this.recipeService.delete(r.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.router.navigate(['/recipes']);
      },
      error: () => {
        this.deleting.set(false);
      }
    });
  }
}
