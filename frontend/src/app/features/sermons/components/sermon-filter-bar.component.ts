import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectComponent, toSelectOptions } from '../../../shared/components/select';

@Component({
  selector: 'app-sermon-filter-bar',
  standalone: true,
  imports: [FormsModule, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="filter-bar" (ngSubmit)="submitted.emit()" role="search" aria-label="Filtrar biblioteca de sermones">
      <div class="filter-row">
        <div class="search-field">
          <label for="sermon-search" class="sr-only">Buscar sermón</label>
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" stroke-linecap="round" />
          </svg>
          <input
            id="sermon-search"
            class="search-input"
            type="text"
            inputmode="search"
            autocomplete="off"
            name="search"
            placeholder="Buscar por título, pasaje o tema..."
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTermChange.emit($event)" />
          @if (searchTerm().length > 0) {
            <button
              type="button"
              class="search-clear-btn"
              aria-label="Limpiar búsqueda"
              (click)="searchCleared.emit()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
              </svg>
            </button>
          }
        </div>

        <div class="select-group">
          <app-select
            class="filter-select-control"
            inputId="sermon-speaker"
            ariaLabel="Predicador"
            variant="pill"
            [options]="speakerOptions()"
            [value]="selectedSpeaker()"
            [searchable]="speakers().length > 6"
            searchPlaceholder="Buscar predicador..."
            (valueChange)="speakerChange.emit($event)" />

          <app-select
            class="filter-select-control"
            inputId="sermon-book"
            ariaLabel="Libro bíblico"
            variant="pill"
            align="end"
            [options]="bibleBookOptions()"
            [value]="selectedBibleBook()"
            [searchable]="bibleBooks().length > 6"
            searchPlaceholder="Buscar libro..."
            (valueChange)="bibleBookChange.emit($event)" />

          @if (hasActiveFilters()) {
            <button type="button" class="clear-link font-heading" (click)="cleared.emit()">
              Limpiar filtros
            </button>
          }
        </div>
      </div>

      @if (selectedTag(); as tag) {
        <div class="active-tag-row">
          <span class="active-tag-label">Etiqueta:</span>
          <strong class="active-tag-value">#{{ tag }}</strong>
          <button type="button" class="clear-link font-heading" (click)="tagCleared.emit()">
            Quitar
          </button>
        </div>
      }
    </form>
  `,
  styles: [`
    :host {
      display: block;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .filter-bar {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .filter-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .search-field {
      position: relative;
      flex: 1 1 280px;
      display: flex;
      align-items: center;
    }

    .search-icon {
      position: absolute;
      left: 1rem;
      width: 17px;
      height: 17px;
      color: var(--text-secondary);
      pointer-events: none;
    }

    .search-input {
      width: 100%;
      min-height: 44px;
      padding: 0.6rem 2.5rem 0.6rem 2.75rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-canvas);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 0.9rem;
      transition: background-color var(--transition-fast), border-color var(--transition-fast);
    }

    .search-input::placeholder {
      color: var(--text-secondary);
    }

    .search-input:hover {
      border-color: var(--border-strong);
    }

    .search-input:focus {
      outline: none;
      background-color: var(--surface-card);
      border-color: var(--border-strong);
    }

    .search-input:focus-visible {
      outline: none;
      border-color: var(--accent-primary);
    }

    .search-clear-btn {
      position: absolute;
      right: 0.6rem;
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--text-secondary);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: color var(--transition-fast), background-color var(--transition-fast);
    }

    .search-clear-btn:hover {
      color: var(--text-primary);
      background-color: var(--surface-elevated);
    }

    .search-clear-btn svg {
      width: 15px;
      height: 15px;
    }

    .select-group {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .filter-select-control {
      min-width: 175px;
    }

    .clear-link {
      background: none;
      border: 0;
      padding: 0.4rem 0.6rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text-secondary);
      cursor: pointer;
      transition: color var(--transition-fast);
    }

    .clear-link:hover {
      color: var(--accent-primary);
    }

    .active-tag-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: 0.84rem;
    }

    .active-tag-label {
      color: var(--text-secondary);
    }

    .active-tag-value {
      font-family: var(--font-heading);
      color: var(--accent-primary);
    }

    @media (max-width: 720px) {
      .select-group {
        width: 100%;
      }

      .filter-select-control {
        flex: 1 1 160px;
        min-width: 0;
      }
    }
  `]
})
export class SermonFilterBarComponent {
  readonly searchTerm = input('');
  readonly selectedSpeaker = input('');
  readonly selectedBibleBook = input('');
  readonly selectedTag = input<string | null>(null);
  readonly speakers = input.required<readonly string[]>();
  readonly bibleBooks = input.required<readonly string[]>();
  readonly hasActiveFilters = input(false);

  readonly searchTermChange = output<string>();
  readonly searchCleared = output<void>();
  readonly speakerChange = output<string>();
  readonly bibleBookChange = output<string>();
  readonly submitted = output<void>();
  readonly cleared = output<void>();
  readonly tagCleared = output<void>();

  protected readonly speakerOptions = computed(() =>
    toSelectOptions(this.speakers(), 'Todos los predicadores')
  );

  protected readonly bibleBookOptions = computed(() =>
    toSelectOptions(this.bibleBooks(), 'Todos los libros')
  );
}
