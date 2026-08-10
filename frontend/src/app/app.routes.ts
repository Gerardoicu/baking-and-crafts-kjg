import { Routes } from '@angular/router';

import { ApplicationRole } from './auth/application-role';
import { roleGuard } from './auth/auth.guard';
import { APPLICATION_SECTIONS } from './shell/application-navigation';

const comingSoonRoutes = APPLICATION_SECTIONS.filter(
  (section) => section.availability === 'comingSoon',
).map((section) => ({
  path: section.path,
  loadComponent: () => import('./coming-soon/coming-soon-page').then((module) => module.ComingSoonPage),
  data: { sectionId: section.id },
}));

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home/home-page').then((module) => module.HomePage) },
  { path: 'iniciar-sesion', loadComponent: () => import('./auth/login/login-page').then((module) => module.LoginPage) },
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
  ...comingSoonRoutes,
  { path: '**', redirectTo: '' },
];
