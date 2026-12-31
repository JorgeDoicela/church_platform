import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { BreadcrumbComponent } from './breadcrumb.component';

describe('BreadcrumbComponent', () => {
  it('renderiza enlaces con flecha inicial, separadores y elemento actual con aria-current', async () => {
    await TestBed.configureTestingModule({
      imports: [BreadcrumbComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(BreadcrumbComponent);
    fixture.componentRef.setInput('items', [
      { label: 'Ayuda', route: '/ayuda' },
      { label: 'Salvación y Evangelio', route: '/ayuda' },
      { label: '¿Cómo ser salvo?' }
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const links = el.querySelectorAll('a.breadcrumb-link');
    const seps = el.querySelectorAll('.breadcrumb-sep');
    const current = el.querySelector('[aria-current="page"]');

    expect(links.length).toBe(2);
    expect(links[0].querySelector('.breadcrumb-back-icon')).toBeTruthy();
    expect(seps.length).toBe(2);
    expect(current?.textContent?.trim()).toBe('¿Cómo ser salvo?');
  });
});
