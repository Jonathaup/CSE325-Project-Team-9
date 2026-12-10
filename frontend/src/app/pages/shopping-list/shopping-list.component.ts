import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ShoppingListItem } from '../../models/shopping-list.model';
import { ShoppingListService } from '../../services/shopping-list.service';

@Component({
  selector: 'app-shopping-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container py-4">
      <div class="row justify-content-center">
        <div class="col-lg-8">
          <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <div>
              <h1 class="h2 fw-bold mb-1">Shopping List</h1>
              <p class="text-muted mb-0">
                {{ remainingCount() }} item{{ remainingCount() === 1 ? '' : 's' }} to pick up
                @if (completedCount() > 0) {
                  • {{ completedCount() }} checked off
                }
              </p>
            </div>

            @if (completedCount() > 0) {
              <button
                type="button"
                class="btn btn-outline-danger btn-sm px-3"
                (click)="clearCheckedItems()"
              >
                <i class="bi bi-check2-all me-1"></i>Clear Checked ({{ completedCount() }})
              </button>
            }
          </div>

          <!-- Quick Add Form -->
          <div class="card border-0 shadow-sm rounded-4 mb-4">
            <div class="card-body p-3">
              <form [formGroup]="addForm" (ngSubmit)="addItem()" class="row g-2 align-items-center">
                <div class="col-12 col-sm-6">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="name"
                    placeholder="Add grocery item (e.g., Fresh basil, Milk)..."
                  />
                </div>
                <div class="col-5 col-sm-2">
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    class="form-control"
                    formControlName="quantity"
                    placeholder="Qty"
                  />
                </div>
                <div class="col-7 col-sm-2">
                  <input
                    type="text"
                    class="form-control"
                    formControlName="unit"
                    placeholder="Unit"
                  />
                </div>
                <div class="col-12 col-sm-2">
                  <button
                    type="submit"
                    class="btn btn-warning fw-semibold w-100"
                    [disabled]="addForm.invalid || adding()"
                  >
                    <i class="bi bi-plus-lg me-1"></i>Add
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- List -->
          @if (loading()) {
            <div class="text-center py-5">
              <div class="spinner-border text-warning" role="status"></div>
              <p class="text-muted mt-2">Loading your shopping list...</p>
            </div>
          } @else if (items().length === 0) {
            <div class="card border-0 shadow-sm rounded-4 text-center py-5 px-3">
              <div class="card-body">
                <i class="bi bi-cart3 display-4 text-warning"></i>
                <h4 class="fw-bold mt-3">Your shopping list is clear</h4>
                <p class="text-muted">
                  Add items manually above or export ingredients straight from any recipe in your cookbook.
                </p>
                <a routerLink="/recipes" class="btn btn-dark px-4">
                  <i class="bi bi-journal-richtext me-1"></i>Browse Cookbook
                </a>
              </div>
            </div>
          } @else {
            <div class="card border-0 shadow-sm rounded-4 overflow-hidden">
              <ul class="list-group list-group-flush">
                @for (item of items(); track item.id) {
                  <li
                    class="list-group-item p-3 d-flex justify-content-between align-items-center item-row"
                    [class.bg-light]="item.isChecked"
                  >
                    <div class="d-flex align-items-center gap-3 flex-grow-1">
                      <input
                        class="form-check-input fs-5 mt-0 cursor-pointer"
                        type="checkbox"
                        [checked]="item.isChecked"
                        (change)="toggleItem(item)"
                      />
                      <div>
                        <div
                          class="fw-semibold"
                          [class.text-decoration-line-through]="item.isChecked"
                          [class.text-muted]="item.isChecked"
                        >
                          {{ item.name }}
                        </div>
                        @if (item.sourceRecipeTitle) {
                          <div class="small text-muted">
                            <i class="bi bi-journal-bookmark me-1"></i>
                            @if (item.sourceRecipeId) {
                              <a
                                [routerLink]="['/recipes', item.sourceRecipeId]"
                                class="text-muted text-decoration-none"
                              >
                                From: {{ item.sourceRecipeTitle }}
                              </a>
                            } @else {
                              From: {{ item.sourceRecipeTitle }}
                            }
                          </div>
                        }
                      </div>
                    </div>

                    <div class="d-flex align-items-center gap-2">
                      <span class="badge bg-light text-dark border px-3 py-2">
                        {{ item.quantity }} {{ item.unit }}
                      </span>
                      <button
                        type="button"
                        class="btn btn-sm btn-outline-secondary border-0 text-danger"
                        (click)="removeItem(item)"
                        title="Remove item"
                      >
                        <i class="bi bi-trash"></i>
                      </button>
                    </div>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cursor-pointer {
      cursor: pointer;
    }
    .item-row {
      transition: background-color 0.15s ease;
    }
  `]
})
export class ShoppingListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly shoppingListService = inject(ShoppingListService);

  readonly items = signal<ShoppingListItem[]>([]);
  readonly loading = signal(true);
  readonly adding = signal(false);

  readonly remainingCount = computed(() => this.items().filter((i) => !i.isChecked).length);
  readonly completedCount = computed(() => this.items().filter((i) => i.isChecked).length);

  readonly addForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    quantity: [1, [Validators.required, Validators.min(0)]],
    unit: ['', [Validators.maxLength(40)]]
  });

  ngOnInit(): void {
    this.refreshList();
  }

  refreshList(): void {
    this.loading.set(true);
    this.shoppingListService.getAll().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  addItem(): void {
    if (this.addForm.invalid) return;

    this.adding.set(true);
    const raw = this.addForm.getRawValue();
    this.shoppingListService
      .addItem({
        name: raw.name.trim(),
        quantity: Number(raw.quantity),
        unit: raw.unit.trim()
      })
      .subscribe({
        next: () => {
          this.adding.set(false);
          this.addForm.reset({ name: '', quantity: 1, unit: '' });
          this.refreshList();
        },
        error: () => {
          this.adding.set(false);
        }
      });
  }

  toggleItem(item: ShoppingListItem): void {
    this.shoppingListService.toggleItem(item.id).subscribe({
      next: (updated) => {
        const nextList = this.items().map((i) => (i.id === updated.id ? updated : i));
        this.items.set(nextList);
        this.shoppingListService.updateBadge(nextList);
      }
    });
  }

  removeItem(item: ShoppingListItem): void {
    this.shoppingListService.deleteItem(item.id).subscribe({
      next: () => {
        const nextList = this.items().filter((i) => i.id !== item.id);
        this.items.set(nextList);
        this.shoppingListService.updateBadge(nextList);
      }
    });
  }

  clearCheckedItems(): void {
    this.shoppingListService.clearChecked().subscribe({
      next: () => {
        const nextList = this.items().filter((i) => !i.isChecked);
        this.items.set(nextList);
        this.shoppingListService.updateBadge(nextList);
      }
    });
  }
}
