import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ScripturesByMoodComponent } from './scriptures-by-mood.component';

describe('ScripturesByMoodComponent', () => {
  it('muestra los versículos de tristeza por defecto y cambia al seleccionar ansiedad', async () => {
    await TestBed.configureTestingModule({
      imports: [ScripturesByMoodComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(ScripturesByMoodComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Salmo 34:18');

    const tabs = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const anxietyTab = tabs.find((tab) => tab.textContent?.includes('Ansiedad'));
    expect(anxietyTab).toBeTruthy();

    anxietyTab!.click();
    fixture.detectChanges();

    expect(el.textContent).toContain('Filipenses 4:6-7');
    expect(el.textContent).toContain('1 Pedro 5:7');
  });
});
