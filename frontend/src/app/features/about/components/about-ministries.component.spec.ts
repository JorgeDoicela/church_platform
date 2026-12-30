import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ABOUT_PAGE_CONTENT } from '../data/about.content';
import { AboutMinistriesComponent } from './about-ministries.component';

describe('AboutMinistriesComponent', () => {
  it('renders all configured ministries including Danza y Teatro with image positioning', () => {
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
  });
});
