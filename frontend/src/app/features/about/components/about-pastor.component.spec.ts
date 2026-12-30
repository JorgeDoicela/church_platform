import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { AboutPastorComponent } from './about-pastor.component';
import { PastorProfile } from '../models/about.models';

const BASE_PASTOR: PastorProfile = {
  eyebrow: 'LIDERAZGO PASTORAL',
  fullName: 'Pastor Adrián Muñoz',
  role: 'Pastor Principal · Iglesia Bautista Soberano Señor',
  summary: 'Llamado al ministerio de la Palabra.',
  bioParagraphs: ['Biografía pastoral de prueba.'],
  quote: 'La gracia de Dios nos sostiene cada día.',
  imageUrl: '/images/about/pastor.webp',
  imageAlt: 'Retrato del Pastor Adrián Muñoz',
  imagePosition: 'center 20%',
  leadershipNoteTitle: 'Servicio compartido',
  leadershipNote: 'Liderazgo bíblico.'
};

describe('AboutPastorComponent', () => {
  it('renders profile and custom imagePosition without testimony modal when testimony is omitted', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])]
    });

    const fixture = TestBed.createComponent(AboutPastorComponent);
    fixture.componentRef.setInput('pastor', BASE_PASTOR);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const img = el.querySelector<HTMLImageElement>('.pastor-media img')!;
    expect(img.style.objectPosition).toBe('center 20%');
    expect(el.querySelector('button[aria-haspopup="dialog"]')).toBeNull();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('opens and closes the testimony dialog via button and Escape while managing body scroll lock', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])]
    });

    const pastorWithTestimony: PastorProfile = {
      ...BASE_PASTOR,
      testimony: {
        eyebrow: 'TESTIMONIO PASTORAL',
        title: 'Llamado por gracia',
        summary: 'Resumen breve del llamado pastoral.',
        triggerLabel: 'Leer testimonio',
        paragraphs: ['Primer párrafo del testimonio.', 'Segundo párrafo del testimonio.']
      }
    };

    const fixture = TestBed.createComponent(AboutPastorComponent);
    fixture.componentRef.setInput('pastor', pastorWithTestimony);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const openBtn = el.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
    expect(openBtn).not.toBeNull();
    expect(openBtn.textContent?.trim()).toBe('Leer testimonio');

    openBtn.click();
    fixture.detectChanges();

    const dialog = el.querySelector<HTMLElement>('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(el.querySelectorAll('.testimony-body > p').length).toBe(2);
    expect(document.body.style.overflow).toBe('hidden');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });
});
