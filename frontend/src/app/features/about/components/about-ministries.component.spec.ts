import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ABOUT_PAGE_CONTENT } from '../data/about.content';
import { AboutMinistriesComponent } from './about-ministries.component';

describe('AboutMinistriesComponent', () => {
  it('renders all configured ministries including Danza y Teatro with alternating zig-zag layout', () => {
    const fixture = TestBed.createComponent(AboutMinistriesComponent);
    fixture.componentRef.setInput('ministries', ABOUT_PAGE_CONTENT.ministries);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const items = el.querySelectorAll('.ministry-item');
    expect(items.length).toBe(ABOUT_PAGE_CONTENT.ministries.length);

    const names = Array.from(el.querySelectorAll('.ministry-name')).map((node) => node.textContent?.trim());
    expect(names).toContain('Ministerio de Danza y Teatro');

    const images = Array.from(el.querySelectorAll<HTMLImageElement>('.ministry-image'));
    expect(images.length).toBe(ABOUT_PAGE_CONTENT.ministries.length);
    expect(images.every((img) => Boolean(img.style.objectPosition))).toBe(true);

    expect(items[0].classList.contains('is-reversed')).toBe(false);
    expect(items[1].classList.contains('is-reversed')).toBe(true);
  });

  it('renders editorial collage and opens the album modal on tile click or album trigger', () => {
    const fixture = TestBed.createComponent(AboutMinistriesComponent);
    fixture.componentRef.setInput('ministries', [
      {
        id: 'min-gallery',
        name: 'Ministerio de Jóvenes',
        scheduleHint: 'Sábados · 3:00 PM',
        description: 'Encuentros juveniles.',
        imageUrl: '/images/foto-1.webp',
        galleryImages: [
          { imageUrl: '/images/foto-1.webp', imageAlt: 'Foto 1', imagePosition: 'center center' },
          { imageUrl: '/images/foto-2.webp', imageAlt: 'Foto 2', imagePosition: 'center top' },
          { imageUrl: '/images/foto-3.webp', imageAlt: 'Foto 3', imagePosition: 'center center' },
          { imageUrl: '/images/foto-4.webp', imageAlt: 'Foto 4', imagePosition: 'center bottom' }
        ]
      }
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const collage = el.querySelector('.ministry-collage')!;
    expect(collage.classList.contains('collage-3')).toBe(true);
    expect(el.querySelectorAll('.collage-tile').length).toBe(3);
    expect(el.querySelector('.collage-more')?.textContent?.trim()).toBe('+1 fotos');

    const firstTile = el.querySelector<HTMLButtonElement>('.collage-tile')!;
    firstTile.click();
    fixture.detectChanges();

    const dialog = el.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(el.querySelector('.album-counter')?.textContent?.trim()).toBe('1 / 4');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });
});
