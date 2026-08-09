import { Routes } from '@angular/router';

import { ComingSoonPage } from './coming-soon/coming-soon-page';
import { HomePage } from './home/home-page';
import { APPLICATION_SECTIONS } from './shell/application-navigation';

const comingSoonRoutes = APPLICATION_SECTIONS.filter(
  (section) => section.availability === 'comingSoon',
).map((section) => ({
  path: section.path,
  component: ComingSoonPage,
  data: { sectionId: section.id },
}));

export const routes: Routes = [
  { path: '', component: HomePage },
  ...comingSoonRoutes,
  { path: '**', redirectTo: '' },
];
