import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { RecipeListComponent } from './pages/recipe-list/recipe-list.component';
import { RecipeFormComponent } from './pages/recipe-form/recipe-form.component';
import { RecipeDetailComponent } from './pages/recipe-detail/recipe-detail.component';
import { ShoppingListComponent } from './pages/shopping-list/shopping-list.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Recipe Manager — Home' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard], title: 'Sign In — Recipe Manager' },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard], title: 'Create Account — Recipe Manager' },
  { path: 'recipes', component: RecipeListComponent, canActivate: [authGuard], title: 'My Cookbook — Recipe Manager' },
  { path: 'recipes/new', component: RecipeFormComponent, canActivate: [authGuard], title: 'New Recipe — Recipe Manager' },
  { path: 'recipes/:id', component: RecipeDetailComponent, canActivate: [authGuard], title: 'Recipe Details — Recipe Manager' },
  { path: 'recipes/:id/edit', component: RecipeFormComponent, canActivate: [authGuard], title: 'Edit Recipe — Recipe Manager' },
  { path: 'shopping-list', component: ShoppingListComponent, canActivate: [authGuard], title: 'Shopping List — Recipe Manager' },
  { path: '**', redirectTo: '' }
];
