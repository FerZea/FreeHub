import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { ResourceDetail } from './pages/resource-detail/resource-detail';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { ResourceForm } from './pages/resource-form/resource-form';
import { AdminPanel } from './pages/admin-panel/admin-panel';
import { adminGuard, authGuard } from './guards/session.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },
  { path: 'home', component: Home, title: 'Browse — FreeHub' },
  { path: 'login', component: Login, title: 'Login — FreeHub' },
  { path: 'register', component: Register, title: 'Register — FreeHub' },
  {
    path: 'resources/new',
    component: ResourceForm,
    canActivate: [authGuard],
    title: 'Add resource — FreeHub',
  },
  {
    path: 'resources/:id/edit',
    component: ResourceForm,
    canActivate: [authGuard],
    title: 'Edit resource — FreeHub',
  },
  {
    path: 'resources/:id',
    component: ResourceDetail,
    title: 'Resource — FreeHub',
  },
  {
    path: 'admin',
    component: AdminPanel,
    canActivate: [adminGuard],
    title: 'Admin panel — FreeHub',
  },
  { path: '**', redirectTo: 'home' },
];
