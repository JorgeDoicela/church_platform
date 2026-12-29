import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';
import { APP_DEFAULT_TITLE, AppTitleStrategy, formatAppTitle } from './app-title.strategy';

@Component({ standalone: true, template: '' })
class DummyPageComponent {}

describe('AppTitleStrategy', () => {
  let router: Router;
  let title: Title;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: DummyPageComponent },
          { path: 'conocenos', title: 'Conócenos', component: DummyPageComponent },
          { path: 'envivo', title: 'En Vivo', component: DummyPageComponent }
        ]),
        { provide: TitleStrategy, useClass: AppTitleStrategy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    title = TestBed.inject(Title);
  });

  it('debe aplicar el sufijo institucional cuando la ruta declara título', async () => {
    await router.navigateByUrl('/conocenos');
    expect(title.getTitle()).toBe('Conócenos — Iglesia Bautista Soberano Señor');
  });

  it('debe restaurar el título base al navegar a una ruta sin título propio', async () => {
    await router.navigateByUrl('/conocenos');
    expect(title.getTitle()).toBe('Conócenos — Iglesia Bautista Soberano Señor');

    await router.navigateByUrl('/');
    expect(title.getTitle()).toBe(APP_DEFAULT_TITLE);
  });

  it('debe formatear títulos vacíos o con espacios al título por defecto', () => {
    expect(formatAppTitle('')).toBe(APP_DEFAULT_TITLE);
    expect(formatAppTitle('   ')).toBe(APP_DEFAULT_TITLE);
    expect(formatAppTitle(null)).toBe(APP_DEFAULT_TITLE);
    expect(formatAppTitle('Sermones')).toBe('Sermones — Iglesia Bautista Soberano Señor');
  });
});
