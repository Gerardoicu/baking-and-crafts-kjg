import { Routes } from '@angular/router';

import { ApplicationRole } from './auth/application-role';
import { authGuard, roleGuard } from './auth/auth.guard';
import { APPLICATION_SECTIONS } from './shell/application-navigation';

const comingSoonRoutes = APPLICATION_SECTIONS.filter(
  (section) => section.availability === 'comingSoon',
).map((section) => ({
  path: section.path,
  canActivate: [roleGuard(ApplicationRole.ADMIN)],
  loadComponent: () => import('./coming-soon/coming-soon-page').then((module) => module.ComingSoonPage),
  data: { sectionId: section.id },
}));

export const routes: Routes = [
  {
    path: '',
    canActivate: [roleGuard(ApplicationRole.ADMIN)],
    loadComponent: () => import('./home/home-page').then((module) => module.HomePage),
  },
  { path: 'iniciar-sesion', loadComponent: () => import('./auth/login/login-page').then((module) => module.LoginPage) },
  {
    path: 'sin-acceso',
    canActivate: [authGuard],
    loadComponent: () => import('./auth/access-denied-page').then((module) => module.AccessDeniedPage),
  },
  {
    path: 'productos',
    canActivate: [roleGuard(ApplicationRole.ADMIN)],
    children: [
      {
        path: '',
        loadComponent: () => import('./products/product-catalog-page').then((module) => module.ProductCatalogPage),
      },
      {
        path: 'nuevo',
        loadComponent: () => import('./products/product-editor-page').then((module) => module.ProductEditorPage),
      },
      {
        path: ':id/editar',
        loadComponent: () => import('./products/product-editor-page').then((module) => module.ProductEditorPage),
      },
    ],
  },
  {
    path: 'clientes',
    canActivate: [roleGuard(ApplicationRole.ADMIN)],
    children: [
      {
        path: '',
        loadComponent: () => import('./clients/client-list-page').then((module) => module.ClientListPage),
      },
      {
        path: 'nuevo',
        loadComponent: () => import('./clients/client-editor-page').then((module) => module.ClientEditorPage),
      },
      {
        path: ':id/editar',
        loadComponent: () => import('./clients/client-editor-page').then((module) => module.ClientEditorPage),
      },
    ],
  },
  {
    path: 'cotizaciones',
    canActivate: [roleGuard(ApplicationRole.ADMIN)],
    children: [
      {
        path: '',
        loadComponent: () => import('./quotations/quotation-list-page').then((module) => module.QuotationListPage),
      },
      {
        path: 'nueva',
        loadComponent: () => import('./quotations/quotation-editor-page').then((module) => module.QuotationEditorPage),
      },
      {
        path: ':id/editar',
        loadComponent: () => import('./quotations/quotation-editor-page').then((module) => module.QuotationEditorPage),
      },
    ],
  },
  ...comingSoonRoutes,
  { path: '**', redirectTo: '' },
];
