import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { PublicScriptureTopic } from '../models/care.models';
import { ScripturesByMoodComponent } from './scriptures-by-mood.component';

const MOCK_TOPICS: readonly PublicScriptureTopic[] = [
  {
    id: 'topic-1',
    slug: 'tristeza',
    label: 'Tristeza y depresión',
    intro: 'Dios permanece cerca de ti.',
    relatedGuideSlug: 'cuando-atraviesas-depresion',
    displayOrder: 0,
    verses: [
      {
        id: 'card-1',
        reference: 'Salmo 34:18',
        text: 'Cercano está Jehová a los quebrantados de corazón.',
        reflection: 'Su presencia te acompaña hoy.',
        prayer: 'Señor, sostén mi vida hoy. Amén.',
        displayOrder: 0
      }
    ]
  },
  {
    id: 'topic-2',
    slug: 'ansiedad',
    label: 'Ansiedad y miedo',
    intro: 'Entrega tus cargas al Señor.',
    relatedGuideSlug: 'paz-en-medio-de-la-ansiedad',
    displayOrder: 1,
    verses: [
      {
        id: 'card-2',
        reference: 'Filipenses 4:6-7',
        text: 'Por nada estéis afanosos.',
        reflection: 'Nombra una preocupación y ora por ella.',
        prayer: 'Padre, guarda mi corazón con tu paz. Amén.',
        displayOrder: 0
      }
    ]
  }
];

describe('ScripturesByMoodComponent', () => {
  it('renderiza los temas desde input, gira una tarjeta al tocarla y la reinicia al cambiar de tema', async () => {
    await TestBed.configureTestingModule({
      imports: [ScripturesByMoodComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(ScripturesByMoodComponent);
    fixture.componentRef.setInput('topics', MOCK_TOPICS);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Salmo 34:18');

    const firstCard = el.querySelector<HTMLElement>('.flip-card');
    expect(firstCard).toBeTruthy();
    expect(firstCard!.classList.contains('is-flipped')).toBe(false);

    firstCard!.click();
    fixture.detectChanges();
    expect(firstCard!.classList.contains('is-flipped')).toBe(true);
    expect(firstCard!.textContent).toContain('PARA HOY');
    expect(firstCard!.textContent).toContain('ORACIÓN BREVE');

    const tabs = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const anxietyTab = tabs.find((tab) => tab.textContent?.includes('Ansiedad'));
    expect(anxietyTab).toBeTruthy();

    anxietyTab!.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Filipenses 4:6-7');
    const newFirstCard = el.querySelector<HTMLElement>('.flip-card');
    expect(newFirstCard!.classList.contains('is-flipped')).toBe(false);
  });
});
