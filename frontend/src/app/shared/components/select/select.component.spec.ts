import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { SelectComponent } from './select.component';
import { SelectOption, toSelectOptions } from './select.models';

@Component({
  standalone: true,
  imports: [FormsModule, SelectComponent],
  template: `
    <app-select
      [options]="options"
      [(ngModel)]="selected"
      [disabled]="disabled()"
      ariaLabel="Predicador" />
  `
})
class CvaHostComponent {
  readonly options: readonly SelectOption<string>[] = toSelectOptions(
    ['Pastor Adrián Muñoz', 'Pastor Invitado'],
    'Todos los predicadores'
  );
  selected = '';
  readonly disabled = signal(false);
}

describe('SelectComponent', () => {
  const sampleOptions: readonly SelectOption<string>[] = [
    { value: '', label: 'Todos los libros' },
    { value: 'Génesis', label: 'Génesis' },
    { value: 'Éxodo', label: 'Éxodo', disabled: true },
    { value: 'Juan', label: 'Juan' }
  ];

  const setup = () => {
    TestBed.configureTestingModule({
      imports: [SelectComponent]
    });
    return TestBed.createComponent(SelectComponent<string>);
  };

  it('muestra la etiqueta seleccionada, abre el panel y emite valueChange al elegir una opción', () => {
    const fixture = setup();
    const emitted: string[] = [];
    fixture.componentInstance.valueChange.subscribe((val) => emitted.push(val));
    fixture.componentRef.setInput('options', sampleOptions);
    fixture.componentRef.setInput('value', '');
    fixture.componentRef.setInput('ariaLabel', 'Libro bíblico');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('button.select-trigger') as HTMLButtonElement;
    expect(trigger.textContent?.trim()).toBe('Todos los libros');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    trigger.click();
    fixture.detectChanges();

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const options = fixture.nativeElement.querySelectorAll('button.select-option') as NodeListOf<HTMLButtonElement>;
    expect(options.length).toBe(4);

    options[3].click();
    fixture.detectChanges();

    expect(emitted).toEqual(['Juan']);
    expect(trigger.textContent?.trim()).toBe('Juan');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('navega con teclado saltando opciones deshabilitadas y cierra con Escape', () => {
    const fixture = setup();
    const emitted: string[] = [];
    fixture.componentInstance.valueChange.subscribe((val) => emitted.push(val));
    fixture.componentRef.setInput('options', sampleOptions);
    fixture.componentRef.setInput('value', '');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('button.select-trigger') as HTMLButtonElement;
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    // Desde índice 0 ('Todos') -> 1 ('Génesis') -> salta 2 ('Éxodo' disabled) -> 3 ('Juan')
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();

    expect(emitted).toEqual(['Juan']);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    // Abrir y cerrar con Escape
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('filtra opciones sin distinción de acentos cuando searchable está activo', () => {
    const fixture = setup();
    fixture.componentRef.setInput('options', sampleOptions);
    fixture.componentRef.setInput('value', '');
    fixture.componentRef.setInput('searchable', true);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('button.select-trigger') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector('input.select-search-input') as HTMLInputElement;
    expect(searchInput).toBeTruthy();

    searchInput.value = 'genesis';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const visibleOptions = fixture.nativeElement.querySelectorAll('button.select-option') as NodeListOf<HTMLButtonElement>;
    expect(visibleOptions.length).toBe(1);
    expect(visibleOptions[0].textContent?.trim()).toBe('Génesis');
  });

  it('se cierra al hacer pointerdown fuera del componente', () => {
    const fixture = setup();
    fixture.componentRef.setInput('options', sampleOptions);
    fixture.componentRef.setInput('value', '');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('button.select-trigger') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('funciona como ControlValueAccessor con ngModel', async () => {
    TestBed.configureTestingModule({
      imports: [CvaHostComponent]
    });
    const fixture = TestBed.createComponent(CvaHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('button.select-trigger') as HTMLButtonElement;
    expect(trigger.textContent?.trim()).toBe('Todos los predicadores');

    trigger.click();
    fixture.detectChanges();

    const options = fixture.nativeElement.querySelectorAll('button.select-option') as NodeListOf<HTMLButtonElement>;
    options[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.selected).toBe('Pastor Adrián Muñoz');
  });
});
