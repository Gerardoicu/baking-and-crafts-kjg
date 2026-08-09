import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { HomePage } from './home-page';

describe('HomePage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the KJG welcome and module access without fake business values', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent).toContain('Agenda KJG');
    expect(compiled.textContent).toContain('KJG Repostería y Manualidades');
    expect(compiled.textContent).toContain('Cotizaciones');
    expect(compiled.textContent).toContain('Próximamente');
    expect(compiled.textContent).not.toContain('$');
    expect(compiled.querySelector('canvas')).toBeNull();
  });
});
