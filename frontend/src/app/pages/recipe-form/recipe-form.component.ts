import { Component, OnInit, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Category } from '../../models/category.model';
import { SaveRecipeRequest } from '../../models/recipe.model';
import { CategoryService } from '../../services/category.service';
import { RecipeService } from '../../services/recipe.service';

@Component({
  selector: 'app-recipe-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-4">
      <div class="row justify-content-center">
        <div class="col-lg-9">
          <div class="mb-3">
            <a
              [routerLink]="isEditMode() ? ['/recipes', recipeId()] : ['/recipes']"
              class="text-decoration-none text-secondary small fw-semibold"
            >
              <i class="bi bi-arrow-left me-1"></i>
              {{ isEditMode() ? 'Back to Recipe' : 'Back to Cookbook' }}
            </a>
          </div>

          <div class="card border-0 shadow-sm rounded-4 p-4">
            <div class="card-body">
              <h1 class="h3 fw-bold mb-1">
                {{ isEditMode() ? 'Edit Recipe' : 'Create New Recipe' }}
              </h1>
              <p class="text-muted small mb-4">
                Add clear ingredients and preparation steps so your dish is easy to cook and shop for.
              </p>

              @if (errorMessage()) {
                <div class="alert alert-danger py-2" role="alert">
                  <i class="bi bi-exclamation-circle-fill me-2"></i>{{ errorMessage() }}
                </div>
              }

              @if (loadingRecipe()) {
                <div class="text-center py-5">
                  <div class="spinner-border text-warning" role="status"></div>
                  <p class="text-muted mt-2">Loading recipe...</p>
                </div>
              } @else {
                <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
                  <div class="row g-3 mb-3">
                    <div class="col-md-8">
                      <label for="title" class="form-label fw-semibold">Recipe Title *</label>
                      <input
                        id="title"
                        type="text"
                        class="form-control"
                        formControlName="title"
                        placeholder="e.g., Lemon Garlic Herb Chicken"
                        [class.is-invalid]="isFieldInvalid('title')"
                      />
                      @if (isFieldInvalid('title')) {
                        <div class="invalid-feedback">Title is required (2–160 characters).</div>
                      }
                    </div>

                    <div class="col-md-4">
                      <label for="categoryId" class="form-label fw-semibold">Category</label>
                      <select id="categoryId" class="form-select" formControlName="categoryId">
                        <option [ngValue]="null">Uncategorized</option>
                        @for (cat of categories(); track cat.id) {
                          <option [ngValue]="cat.id">{{ cat.name }}</option>
                        }
                      </select>
                    </div>
                  </div>

                  <div class="mb-3">
                    <label for="description" class="form-label fw-semibold">Short Description</label>
                    <input
                      id="description"
                      type="text"
                      class="form-control"
                      formControlName="description"
                      placeholder="Brief summary of flavors, occasion, or serving tips..."
                    />
                  </div>

                  <div class="row g-3 mb-4">
                    <div class="col-sm-4">
                      <label for="prepTimeMinutes" class="form-label fw-semibold">Prep Time (min)</label>
                      <input
                        id="prepTimeMinutes"
                        type="number"
                        min="0"
                        class="form-control"
                        formControlName="prepTimeMinutes"
                      />
                    </div>
                    <div class="col-sm-4">
                      <label for="cookTimeMinutes" class="form-label fw-semibold">Cook Time (min)</label>
                      <input
                        id="cookTimeMinutes"
                        type="number"
                        min="0"
                        class="form-control"
                        formControlName="cookTimeMinutes"
                      />
                    </div>
                    <div class="col-sm-4">
                      <label for="servings" class="form-label fw-semibold">Servings *</label>
                      <input
                        id="servings"
                        type="number"
                        min="1"
                        class="form-control"
                        formControlName="servings"
                      />
                    </div>
                  </div>

                  <!-- Dynamic Ingredients FormArray -->
                  <div class="mb-4">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <label class="form-label fw-semibold mb-0">Ingredients *</label>
                      <button
                        type="button"
                        class="btn btn-sm btn-outline-dark"
                        (click)="addIngredient()"
                      >
                        <i class="bi bi-plus-lg me-1"></i>Add Ingredient
                      </button>
                    </div>

                    <datalist id="unitSuggestions">
                      <option value="pcs"></option>
                      <option value="cups"></option>
                      <option value="tbsp"></option>
                      <option value="tsp"></option>
                      <option value="g"></option>
                      <option value="kg"></option>
                      <option value="ml"></option>
                      <option value="oz"></option>
                      <option value="cloves"></option>
                    </datalist>

                    <div formArrayName="ingredients" class="d-flex flex-column gap-2">
                      @for (group of ingredientsArray.controls; track $index; let idx = $index) {
                        <div [formGroupName]="idx" class="row g-2 align-items-start bg-light p-2 rounded-3">
                          <div class="col-12 col-md-6">
                            <input
                              type="text"
                              class="form-control"
                              formControlName="name"
                              placeholder="Ingredient name (e.g., Olive oil)"
                              [class.is-invalid]="isIngredientInvalid(idx, 'name')"
                            />
                          </div>
                          <div class="col-5 col-md-2">
                            <input
                              type="number"
                              step="0.25"
                              min="0"
                              class="form-control"
                              formControlName="quantity"
                              placeholder="Qty"
                            />
                          </div>
                          <div class="col-5 col-md-3">
                            <input
                              type="text"
                              list="unitSuggestions"
                              class="form-control"
                              formControlName="unit"
                              placeholder="Unit (tbsp, g, cups)"
                            />
                          </div>
                          <div class="col-2 col-md-1 text-end">
                            <button
                              type="button"
                              class="btn btn-outline-danger w-100"
                              [disabled]="ingredientsArray.length === 1"
                              (click)="removeIngredient(idx)"
                              title="Remove ingredient"
                            >
                              <i class="bi bi-x-lg"></i>
                            </button>
                          </div>
                        </div>
                      }
                    </div>
                  </div>

                  <!-- Steps -->
                  <div class="mb-4">
                    <label for="steps" class="form-label fw-semibold">Preparation Steps *</label>
                    <textarea
                      id="steps"
                      rows="7"
                      class="form-control"
                      formControlName="steps"
                      placeholder="1. Preheat the oven to 200°C / 400°F...&#10;2. Season with salt, pepper, and herbs..."
                      [class.is-invalid]="isFieldInvalid('steps')"
                    ></textarea>
                    @if (isFieldInvalid('steps')) {
                      <div class="invalid-feedback">Please write step-by-step preparation instructions.</div>
                    }
                  </div>

                  <div class="d-flex justify-content-end gap-2 border-top pt-3">
                    <a
                      [routerLink]="isEditMode() ? ['/recipes', recipeId()] : ['/recipes']"
                      class="btn btn-outline-secondary px-4"
                    >
                      Cancel
                    </a>
                    <button
                      type="submit"
                      class="btn btn-warning fw-semibold px-4"
                      [disabled]="submitting()"
                    >
                      @if (submitting()) {
                        <span class="spinner-border spinner-border-sm me-2"></span>Saving...
                      } @else {
                        <i class="bi bi-check-lg me-1"></i>
                        {{ isEditMode() ? 'Save Changes' : 'Create Recipe' }}
                      }
                    </button>
                  </div>
                </form>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RecipeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recipeService = inject(RecipeService);
  private readonly categoryService = inject(CategoryService);

  readonly categories = signal<Category[]>([]);
  readonly isEditMode = signal(false);
  readonly recipeId = signal<number | null>(null);
  readonly loadingRecipe = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(160)]],
    description: ['', [Validators.maxLength(500)]],
    categoryId: [null as number | null],
    prepTimeMinutes: [10, [Validators.min(0)]],
    cookTimeMinutes: [20, [Validators.min(0)]],
    servings: [2, [Validators.required, Validators.min(1)]],
    steps: ['', [Validators.required, Validators.minLength(5)]],
    ingredients: this.fb.array<FormGroup>([])
  });

  get ingredientsArray(): FormArray<FormGroup> {
    return this.form.controls.ingredients;
  }

  ngOnInit(): void {
    this.categoryService.getAll().subscribe({
      next: (cats) => this.categories.set(cats)
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.isEditMode.set(true);
      this.recipeId.set(id);
      this.loadExistingRecipe(id);
    } else {
      this.addIngredient();
    }
  }

  createIngredientGroup(name = '', quantity = 1, unit = ''): FormGroup {
    return this.fb.group({
      name: [name, [Validators.required, Validators.maxLength(120)]],
      quantity: [quantity, [Validators.required, Validators.min(0)]],
      unit: [unit, [Validators.maxLength(40)]]
    });
  }

  addIngredient(): void {
    this.ingredientsArray.push(this.createIngredientGroup());
  }

  removeIngredient(index: number): void {
    if (this.ingredientsArray.length > 1) {
      this.ingredientsArray.removeAt(index);
    }
  }

  isFieldInvalid(field: 'title' | 'steps'): boolean {
    const ctrl = this.form.controls[field];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  isIngredientInvalid(index: number, field: string): boolean {
    const ctrl = this.ingredientsArray.at(index).get(field);
    return !!ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  onSubmit(): void {
    if (this.form.invalid || this.ingredientsArray.length === 0) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: SaveRecipeRequest = {
      title: raw.title ?? '',
      description: raw.description ?? '',
      steps: raw.steps ?? '',
      prepTimeMinutes: Number(raw.prepTimeMinutes ?? 0),
      cookTimeMinutes: Number(raw.cookTimeMinutes ?? 0),
      servings: Number(raw.servings ?? 2),
      categoryId: raw.categoryId ? Number(raw.categoryId) : null,
      ingredients: (raw.ingredients ?? []).map((i) => ({
        name: String(i['name'] ?? '').trim(),
        quantity: Number(i['quantity'] ?? 1),
        unit: String(i['unit'] ?? '').trim()
      }))
    };

    this.submitting.set(true);
    this.errorMessage.set(null);

    const request$ = this.isEditMode() && this.recipeId()
      ? this.recipeService.update(this.recipeId()!, payload)
      : this.recipeService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.submitting.set(false);
        this.router.navigate(['/recipes', saved.id]);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to save recipe. Please review your fields.');
      }
    });
  }

  private loadExistingRecipe(id: number): void {
    this.loadingRecipe.set(true);
    this.recipeService.getById(id).subscribe({
      next: (recipe) => {
        this.form.patchValue({
          title: recipe.title,
          description: recipe.description,
          categoryId: recipe.categoryId,
          prepTimeMinutes: recipe.prepTimeMinutes,
          cookTimeMinutes: recipe.cookTimeMinutes,
          servings: recipe.servings,
          steps: recipe.steps
        });

        this.ingredientsArray.clear();
        if (recipe.ingredients.length > 0) {
          for (const ing of recipe.ingredients) {
            this.ingredientsArray.push(this.createIngredientGroup(ing.name, ing.quantity, ing.unit));
          }
        } else {
          this.addIngredient();
        }
        this.loadingRecipe.set(false);
      },
      error: () => {
        this.loadingRecipe.set(false);
        this.errorMessage.set('Recipe could not be loaded.');
      }
    });
  }
}
