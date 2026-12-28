import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { QuoteBannerComponent } from './quote-banner.component';

describe('QuoteBannerComponent', () => {
  it('renderiza titular, frase dinamica, atribucion y las 4 tarjetas editoriales WebP', () => {
    TestBed.configureTestingModule({
      imports: [QuoteBannerComponent]
    });

    const fixture = TestBed.createComponent(QuoteBannerComponent);
    fixture.componentRef.setInput('heading', 'Gracia que preserva.');
    fixture.componentRef.setInput('quoteText', 'La gracia de Dios nos sostiene cada dia.');
    fixture.componentRef.setInput('attribution', '2 Corintios 12:9');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.quote-heading')?.textContent?.trim()).toBe('Gracia que preserva.');
    expect(el.querySelector('.quote-text')?.textContent).toContain('La gracia de Dios nos sostiene cada dia.');
    expect(el.querySelector('.quote-author')?.textContent).toContain('2 Corintios 12:9');
    expect(el.querySelectorAll('.quote-card img').length).toBe(4);
  });
});
