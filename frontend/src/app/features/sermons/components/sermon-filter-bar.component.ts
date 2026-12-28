import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-sermon-filter-bar',
  standalone: true,
  imports: [FormsModule],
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
            type="search"
            name="search"
            placeholder="Buscar por título, pasaje o tema..."
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTermChange.emit($event)" />
        </div>

        <div class="select-group">
          <div class="select-wrap">
            <label for="sermon-speaker" class="sr-only">Predicador</label>
            <select
              id="sermon-speaker"
              class="filter-select"
              name="speaker"
              [ngModel]="selectedSpeaker()"
              (ngModelChange)="speakerChange.emit($event)">
              <option value="">Todos los predicadores</option>
              @for (sp of speakers(); track sp) {
                <option [value]="sp">{{ sp }}</option>
              }
            </select>
          </div>

          <div class="select-wrap">
            <label for="sermon-book" class="sr-only">Libro bíblico</label>
            <select
              id="sermon-book"
              class="filter-select"
              name="bibleBook"
              [ngModel]="selectedBibleBook()"
              (ngModelChange)="bibleBookChange.emit($event)">
              <option value="">Todos los libros</option>
              @for (book of bibleBooks(); track book) {
                <option [value]="book">{{ book }}</option>
              }
            </select>
          </div>

          <button type="submit" class="btn btn-primary btn-sm search-btn">Buscar</button>

          @if (hasActiveFilters()) {
            <button type="button" class="clear-link font-heading" (click)="cleared.emit()">
              Limpiar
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
      padding: var(--space-3);
      border-radius: var(--radius-xl);
      background-color: var(--surface-canvas);
      border: 1px solid var(--border-subtle);
    }

    .filter-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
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
      padding: 0.6rem 1rem 0.6rem 2.75rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 0.9rem;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }

    .search-input::placeholder {
      color: var(--text-secondary);
    }

    .search-input:focus {
      outline: none;
      border-color: var(--accent-primary);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-primary) 12%, transparent);
    }

    .select-group {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .select-wrap {
      flex: 0 1 auto;
    }

    .filter-select {
      min-height: 44px;
      padding: 0.55rem 2.2rem 0.55rem 1rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-subtle);
      background-color: var(--surface-card);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 0.86rem;
      cursor: pointer;
      transition: border-color var(--transition-fast);
    }

    .filter-select:focus {
      outline: none;
      border-color: var(--accent-primary);
    }

    .search-btn {
      min-height: 44px;
      padding-inline: 1.35rem;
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
      padding: var(--space-2) var(--space-3) 0;
      border-top: 1px solid var(--border-subtle);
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
      .filter-bar {
        border-radius: var(--radius-lg);
      }

      .select-group {
        width: 100%;
      }

      .select-wrap {
        flex: 1 1 160px;
      }

      .filter-select {
        width: 100%;
      }

      .search-btn {
        flex: 1 1 auto;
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
  readonly speakerChange = output<string>();
  readonly bibleBookChange = output<string>();
  readonly submitted = output<void>();
  readonly cleared = output<void>();
  readonly tagCleared = output<void>();
}
