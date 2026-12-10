import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Category } from '../../models/category.model';
import { RecipeSummary } from '../../models/recipe.model';
import { CategoryService } from '../../services/category.service';
import { RecipeService } from '../../services/recipe.service';
import { ShoppingListService } from '../../services/shopping-list.service';

@Component({
  selector: 'app-recipe-list',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="container py-4">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h1 class="h2 fw-bold mb-1">My Cookbook</h1>
          <p class="text-muted mb-0">Browse, filter by category, or search dishes by ingredient.</p>
        </div>
        <a routerLink="/recipes/new" class="btn btn-warning fw-semibold px-4">
          <i class="bi bi-plus-lg me-2"></i>New Recipe
        </a>
      </div>

      @if (toastMessage()) {
        <div class="alert alert-success d-flex justify-content-between align-items-center shadow-sm rounded-3" role="alert">
          <div>
            <i class="bi bi-cart-check-fill me-2"></i>{{ toastMessage() }}
          </div>
          <div class="d-flex gap-2 align-items-center">
            <a routerLink="/shopping-list" class="btn btn-sm btn-success">View Shopping List</a>
            <button type="button" class="btn-close" (click)="toastMessage.set(null)" aria-label="Close"></button>
          </div>
        </div>
      }

      <!-- Search Bar -->
      <div class="card border-0 shadow-sm rounded-4 mb-4">
        <div class="card-body p-3">
          <form class="row g-2 align-items-center" (ngSubmit)="loadRecipes()">
            <div class="col">
              <div class="input-group">
                <span class="input-group-text bg-white border-end-0">
                  <i class="bi bi-search text-muted"></i>
                </span>
                <input
                  type="text"
                  class="form-control border-start-0"
                  name="searchQuery"
                  [(ngModel)]="searchQuery"
                  placeholder="Search by recipe title or ingredient (e.g., garlic, salmon, oats)..."
                />
                @if (searchQuery) {
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    (click)="clearSearch()"
                    title="Clear search"
                  >
                    <i class="bi bi-x-lg"></i>
                  </button>
                }
              </div>
            </div>
            <div class="col-auto">
              <button type="submit" class="btn btn-dark px-4">Search</button>
            </div>
          </form>

          <!-- Category Filter Pills -->
          @if (categories().length > 0) {
            <div class="d-flex flex-wrap gap-2 mt-3 pt-2 border-top">
              <button
                type="button"
                class="btn btn-sm rounded-pill px-3"
                [class.btn-dark]="selectedCategoryId() === null"
                [class.btn-outline-secondary]="selectedCategoryId() !== null"
                (click)="selectCategory(null)"
              >
                All Categories
              </button>
              @for (cat of categories(); track cat.id) {
                <button
                  type="button"
                  class="btn btn-sm rounded-pill px-3"
                  [class.btn-dark]="selectedCategoryId() === cat.id"
                  [class.btn-outline-secondary]="selectedCategoryId() !== cat.id"
                  (click)="selectCategory(cat.id)"
                >
                  <i class="bi {{ cat.icon }} me-1"></i>{{ cat.name }}
                </button>
              }
            </div>
          }
        </div>
      </div>

      <!-- Content Area -->
      @if (loading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-warning" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
          <p class="text-muted mt-3">Loading your recipes...</p>
        </div>
      } @else if (recipes().length === 0) {
        <div class="card border-0 shadow-sm rounded-4 text-center py-5 px-3">
          <div class="card-body">
            <i class="bi bi-journal-plus display-4 text-warning"></i>
            <h4 class="fw-bold mt-3">No recipes found</h4>
            @if (searchQuery || selectedCategoryId() !== null) {
              <p class="text-muted">No dishes matched your current search or category filter.</p>
              <button type="button" class="btn btn-outline-dark" (click)="resetFilters()">
                Reset Filters
              </button>
            } @else {
              <p class="text-muted">Your cookbook is empty. Add your first recipe to get started!</p>
              <a routerLink="/recipes/new" class="btn btn-warning fw-semibold px-4">
                <i class="bi bi-plus-lg me-1"></i>Create First Recipe
              </a>
            }
          </div>
        </div>
      } @else {
        <div class="row g-4">
          @for (recipe of recipes(); track recipe.id) {
            <div class="col-md-6 col-lg-4">
              <div class="card h-100 border-0 shadow-sm rounded-4 recipe-card">
                <div class="card-body d-flex flex-column p-4">
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    @if (recipe.categoryName) {
                      <span class="badge bg-warning-subtle text-dark border border-warning-subtle rounded-pill px-3 py-1">
                        <i class="bi {{ recipe.categoryIcon || 'bi-tag' }} me-1"></i>{{ recipe.categoryName }}
                      </span>
                    } @else {
                      <span class="badge bg-light text-secondary rounded-pill px-3 py-1">Uncategorized</span>
                    }
                    <span class="text-muted small">
                      <i class="bi bi-basket me-1"></i>{{ recipe.ingredientCount }} items
                    </span>
                  </div>

                  <h5 class="card-title fw-bold mt-2 mb-2">{{ recipe.title }}</h5>

                  @if (recipe.description) {
                    <p class="card-text text-muted small mb-3 clamp-2">{{ recipe.description }}</p>
                  } @else {
                    <p class="card-text text-muted small fst-italic mb-3">Step-by-step kitchen recipe</p>
                  }

                  <div class="d-flex flex-wrap gap-3 text-secondary small mt-auto pt-2 border-top">
                    @if (recipe.prepTimeMinutes + recipe.cookTimeMinutes > 0) {
                      <span>
                        <i class="bi bi-clock me-1"></i>{{ recipe.prepTimeMinutes + recipe.cookTimeMinutes }} min
                      </span>
                    }
                    <span>
                      <i class="bi bi-people me-1"></i>{{ recipe.servings }} servings
                    </span>
                  </div>
                </div>

                <div class="card-footer bg-transparent border-0 pt-0 px-4 pb-4 d-flex gap-2">
                  <a [routerLink]="['/recipes', recipe.id]" class="btn btn-dark flex-grow-1">
                    View Recipe
                  </a>
                  <button
                    type="button"
                    class="btn btn-outline-secondary"
                    title="Send ingredients to Shopping List"
                    [disabled]="addingToCartId() === recipe.id"
                    (click)="sendToShoppingList(recipe)"
                  >
                    @if (addingToCartId() === recipe.id) {
                      <span class="spinner-border spinner-border-sm"></span>
                    } @else {
                      <i class="bi bi-cart-plus"></i>
                    }
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .recipe-card {
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }
    .recipe-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 0.75rem 1.5rem rgba(0, 0, 0, 0.08) !important;
    }
    .clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class RecipeListComponent implements OnInit {
  private readonly recipeService = inject(RecipeService);
  private readonly categoryService = inject(CategoryService);
  private readonly shoppingListService = inject(ShoppingListService);

  readonly recipes = signal<RecipeSummary[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly selectedCategoryId = signal<number | null>(null);
  readonly addingToCartId = signal<number | null>(null);
  readonly toastMessage = signal<string | null>(null);

  searchQuery = '';

  ngOnInit(): void {
    this.categoryService.getAll().subscribe({
      next: (cats) => this.categories.set(cats)
    });
    this.loadRecipes();
  }

  loadRecipes(): void {
    this.loading.set(true);
    this.recipeService.getAll(this.searchQuery, this.selectedCategoryId()).subscribe({
      next: (list) => {
        this.recipes.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId.set(categoryId);
    this.loadRecipes();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.loadRecipes();
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedCategoryId.set(null);
    this.loadRecipes();
  }

  sendToShoppingList(recipe: RecipeSummary): void {
    this.addingToCartId.set(recipe.id);
    this.shoppingListService.addFromRecipe(recipe.id).subscribe({
      next: () => {
        this.addingToCartId.set(null);
        this.toastMessage.set(`Added ingredients from "${recipe.title}" to your shopping list.`);
      },
      error: () => {
        this.addingToCartId.set(null);
      }
    });
  }
}
