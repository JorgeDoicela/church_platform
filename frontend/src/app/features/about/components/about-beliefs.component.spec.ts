import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AboutBeliefsComponent } from './about-beliefs.component';
import { DoctrinalPillar } from '../models/about.models';

const MOCK_BELIEFS: readonly DoctrinalPillar[] = [
  {
    id: 'belief-scripture',
    title: 'Las Sagradas Escrituras',
    summary: 'La Biblia es la Palabra inspirada de Dios.',
    references: ['2 Timoteo 3:16-17']
  },
  {
    id: 'belief-god',
    title: 'Dios Trino y Soberano',
    summary: 'Un solo Dios eterno en tres personas.',
    references: ['Deuteronomio 6:4']
  }
];

describe('AboutBeliefsComponent', () => {
  it('opens the first doctrinal pillar by default and toggles items', () => {
    const fixture = TestBed.createComponent(AboutBeliefsComponent);
    fixture.componentRef.setInput('beliefs', MOCK_BELIEFS);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const triggers = el.querySelectorAll<HTMLButtonElement>('.belief-trigger');
    expect(triggers.length).toBe(2);
    expect(triggers[0].getAttribute('aria-expanded')).toBe('true');
    expect(triggers[1].getAttribute('aria-expanded')).toBe('false');

    triggers[1].click();
    fixture.detectChanges();
    expect(triggers[1].getAttribute('aria-expanded')).toBe('true');
  });

  it('expands and collapses all pillars with the toolbar button', () => {
    const fixture = TestBed.createComponent(AboutBeliefsComponent);
    fixture.componentRef.setInput('beliefs', MOCK_BELIEFS);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const toggleAllBtn = el.querySelector<HTMLButtonElement>('.beliefs-toolbar button')!;

    toggleAllBtn.click();
    fixture.detectChanges();
    const triggers = Array.from(el.querySelectorAll<HTMLButtonElement>('.belief-trigger'));
    expect(triggers.every((btn) => btn.getAttribute('aria-expanded') === 'true')).toBe(true);

    toggleAllBtn.click();
    fixture.detectChanges();
    expect(triggers.every((btn) => btn.getAttribute('aria-expanded') === 'false')).toBe(true);
  });
});
