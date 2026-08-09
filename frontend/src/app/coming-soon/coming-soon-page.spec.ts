import { ActivatedRoute, provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { ComingSoonPage } from './coming-soon-page';

describe('ComingSoonPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComingSoonPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { sectionId: 'orders' },
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('renders the reusable coming-soon state for the selected module', () => {
    const fixture = TestBed.createComponent(ComingSoonPage);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Pedidos');
    expect(compiled.textContent).toContain('Próximamente');
    expect(compiled.textContent).toContain('Organizará pedidos confirmados');
    expect(compiled.querySelector('button')).toBeNull();
  });
});
