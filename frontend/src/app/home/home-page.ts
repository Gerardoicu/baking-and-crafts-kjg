import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { APPLICATION_NAVIGATION_GROUPS } from '../shell/application-navigation';

@Component({
  selector: 'app-home-page',
  imports: [MatIconModule, RouterLink],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  protected readonly navigationGroups = APPLICATION_NAVIGATION_GROUPS.map((group) => ({
    ...group,
    sections: group.sections.filter((section) => section.id !== 'home'),
  })).filter((group) => group.sections.length > 0);
}
