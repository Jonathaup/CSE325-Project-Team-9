import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ShoppingListService } from '../../services/shopping-list.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm sticky-top">
      <div class="container">
        <a class="navbar-brand fw-bold d-flex align-items-center gap-2" routerLink="/">
          <i class="bi bi-egg-fried text-warning fs-4"></i>
          <span>Recipe Manager</span>
        </a>

        <button
          class="navbar-toggler border-0"
          type="button"
          (click)="menuOpen.set(!menuOpen())"
          aria-label="Toggle navigation"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" [class.show]="menuOpen()">
          @if (auth.isAuthenticated()) {
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
              <li class="nav-item">
                <a
                  class="nav-link"
                  routerLink="/recipes"
                  routerLinkActive="active"
                  [routerLinkActiveOptions]="{ exact: true }"
                  (click)="menuOpen.set(false)"
                >
                  <i class="bi bi-journal-richtext me-1"></i>My Cookbook
                </a>
              </li>
              <li class="nav-item">
                <a
                  class="nav-link"
                  routerLink="/recipes/new"
                  routerLinkActive="active"
                  (click)="menuOpen.set(false)"
                >
                  <i class="bi bi-plus-circle me-1"></i>New Recipe
                </a>
              </li>
              <li class="nav-item">
                <a
                  class="nav-link d-flex align-items-center gap-1"
                  routerLink="/shopping-list"
                  routerLinkActive="active"
                  (click)="menuOpen.set(false)"
                >
                  <i class="bi bi-cart3 me-1"></i>Shopping List
                  @if (shoppingList.uncheckedCount() > 0) {
                    <span class="badge rounded-pill bg-warning text-dark ms-1">
                      {{ shoppingList.uncheckedCount() }}
                    </span>
                  }
                </a>
              </li>
            </ul>

            <div class="d-flex align-items-center gap-3">
              <span class="text-light small d-none d-md-inline">
                <i class="bi bi-person-circle text-warning me-1"></i>
                {{ auth.currentUser()?.displayName }}
              </span>
              <button class="btn btn-outline-light btn-sm" type="button" (click)="onLogout()">
                <i class="bi bi-box-arrow-right me-1"></i>Log Out
              </button>
            </div>
          } @else {
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
              <li class="nav-item">
                <a
                  class="nav-link"
                  routerLink="/"
                  routerLinkActive="active"
                  [routerLinkActiveOptions]="{ exact: true }"
                  (click)="menuOpen.set(false)"
                >
                  Home
                </a>
              </li>
            </ul>
            <div class="d-flex gap-2">
              <a class="btn btn-outline-light btn-sm px-3" routerLink="/login" (click)="menuOpen.set(false)">
                Log In
              </a>
              <a class="btn btn-warning btn-sm px-3 fw-semibold" routerLink="/register" (click)="menuOpen.set(false)">
                Get Started
              </a>
            </div>
          }
        </div>
      </div>
    </nav>
  `
})
export class NavbarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly shoppingList = inject(ShoppingListService);
  readonly menuOpen = signal(false);

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.shoppingList.getAll().subscribe({ error: () => {} });
      } else {
        this.shoppingList.uncheckedCount.set(0);
      }
    });
  }

  ngOnInit(): void {}

  onLogout(): void {
    this.menuOpen.set(false);
    this.auth.logout();
  }
}
