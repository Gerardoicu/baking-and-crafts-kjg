import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';

import { ProductImagePreview } from './product-image-preview';

describe('ProductImagePreview', () => {
  let httpTesting: HttpTestingController;
  let dialog: MatDialog;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductImagePreview],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  it('loads a protected product image as a blob and opens the lightbox from keyboard activation', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:product');
    const open = vi.spyOn(dialog, 'open').mockReturnValue({} as never);
    const fixture = TestBed.createComponent(ProductImagePreview);
    fixture.componentRef.setInput('productId', 'product-1');
    fixture.componentRef.setInput('productName', 'Pastel');
    fixture.componentRef.setInput('hasImage', true);
    fixture.detectChanges();

    const image = httpTesting.expectOne('/api/v1/products/product-1/image');
    expect(image.request.responseType).toBe('blob');
    image.flush(new Blob(['image'], { type: 'image/png' }));
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Ampliar imagen de Pastel');
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(open).toHaveBeenCalled();
  });

  it('shows a KJG placeholder when the product has no image', () => {
    const fixture = TestBed.createComponent(ProductImagePreview);
    fixture.componentRef.setInput('productName', 'Pastel');
    fixture.componentRef.setInput('hasImage', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('KJG');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('shows a load-failure placeholder when the protected image request fails', () => {
    const fixture = TestBed.createComponent(ProductImagePreview);
    fixture.componentRef.setInput('productId', 'product-1');
    fixture.componentRef.setInput('productName', 'Pastel');
    fixture.componentRef.setInput('hasImage', true);
    fixture.detectChanges();

    httpTesting.expectOne('/api/v1/products/product-1/image')
      .flush(new Blob([]), { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sin vista');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('uses a local preview object URL without requesting the protected image endpoint', () => {
    const fixture = TestBed.createComponent(ProductImagePreview);
    fixture.componentRef.setInput('productId', 'product-1');
    fixture.componentRef.setInput('productName', 'Pastel');
    fixture.componentRef.setInput('hasImage', false);
    fixture.componentRef.setInput('imageUrl', 'blob:selected');
    fixture.detectChanges();

    httpTesting.expectNone('/api/v1/products/product-1/image');
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLImageElement>('img')?.src).toContain('blob:selected');
  });

  it('revokes owned object URLs when the loaded image changes and on destroy', () => {
    vi.spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(ProductImagePreview);
    fixture.componentRef.setInput('productId', 'product-1');
    fixture.componentRef.setInput('productName', 'Pastel');
    fixture.componentRef.setInput('hasImage', true);
    fixture.detectChanges();
    httpTesting.expectOne('/api/v1/products/product-1/image').flush(new Blob(['first'], { type: 'image/png' }));

    fixture.componentRef.setInput('productId', 'product-2');
    fixture.detectChanges();
    httpTesting.expectOne('/api/v1/products/product-2/image').flush(new Blob(['second'], { type: 'image/png' }));

    expect(revoke).toHaveBeenCalledWith('blob:first');

    fixture.destroy();

    expect(revoke).toHaveBeenCalledWith('blob:second');
  });
});
