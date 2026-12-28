import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { HeroShowcase } from '../models/landing.models';
import { LandingHeroComponent } from './landing-hero.component';

const MOCK_HERO: HeroShowcase = {
  eyebrow: 'Iglesia Bautista Soberano Señor',
  title: 'Una familia en ',
  titleAccent: 'Cristo Jesús',
  ctaLabel: 'Planifica tu visita',
  ctaHref: '/visitanos',
  ctaRoute: '/visitanos',
  videoUrl: '/videos/landing/hero-bible-studio.mp4',
  posterUrl: '/videos/landing/hero-bible-studio-frames/frame-0001.webp',
  videoAlt: 'Biblia abierta sobre madera clara'
};

describe('LandingHeroComponent', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      imports: [LandingHeroComponent],
      providers: [provideRouter([])]
    });
    return TestBed.createComponent(LandingHeroComponent);
  };

  it('renderiza encabezado, acento de titulo, CTA, poster WebP inmediato y video fluido', () => {
    const fixture = setup();
    fixture.componentRef.setInput('hero', MOCK_HERO);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hero-eyebrow')?.textContent?.trim()).toBe('Iglesia Bautista Soberano Señor');
    expect(el.querySelector('.hero-title')?.textContent).toContain('Una familia en ');
    expect(el.querySelector('.hero-title-accent')?.textContent?.trim()).toBe('Cristo Jesús');
    expect(el.querySelector('.hero-cta')?.textContent?.trim()).toBe('Planifica tu visita');

    const poster = el.querySelector('img.hero-poster') as HTMLImageElement | null;
    const video = el.querySelector('video.hero-video') as HTMLVideoElement | null;
    expect(poster).toBeTruthy();
    expect(poster?.getAttribute('fetchpriority')).toBe('high');
    expect(poster?.getAttribute('src')).toBe(MOCK_HERO.posterUrl);
    expect(video).toBeTruthy();
    expect(video?.getAttribute('src')).toBe(MOCK_HERO.videoUrl);
  });

  it('pausa el video automaticamente cuando prefers-reduced-motion esta activo', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }) as unknown as typeof window.matchMedia;

    try {
      const fixture = setup();
      fixture.componentRef.setInput('hero', MOCK_HERO);
      fixture.detectChanges();

      const toggleBtn = fixture.nativeElement.querySelector('.hero-media-toggle') as HTMLButtonElement;
      expect(toggleBtn.getAttribute('aria-label')).toBe('Reproducir video');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
