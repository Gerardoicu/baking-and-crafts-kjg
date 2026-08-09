import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ApplicationSectionId } from '../shell/application-section';
import { findApplicationSection } from '../shell/application-navigation';

@Component({
  selector: 'app-coming-soon-page',
  imports: [MatIconModule, RouterLink],
  templateUrl: './coming-soon-page.html',
  styleUrl: './coming-soon-page.scss',
})
export class ComingSoonPage {
  private readonly route = inject(ActivatedRoute);

  protected readonly section = computed(() => {
    const sectionId = this.route.snapshot.data['sectionId'] as ApplicationSectionId;
    return findApplicationSection(sectionId);
  });
}
